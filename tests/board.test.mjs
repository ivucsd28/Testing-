import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { jobFunction, jobLevel } from "../lib/classify.mjs";
import { isoDate, PARSERS, readAll, readCompany } from "../lib/sources.mjs";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const answer = (body, status = 200) => { globalThis.fetch = async () => new Response(JSON.stringify(body), { status }); };

const company = (over = {}) => ({
  id: "acme", checkedAt: "2026-12-01", jobSource: { type: "ashby", board: "acme", coverage: "full", note: "" },
  manualJobs: [{ title: "Hand entered role", url: "https://acme.test/a", location: "Remote", postedAt: null, firstSeenAt: "2026-12-01" }], ...over,
});
const ashby = { jobs: [
  { title: "Software Engineer Intern", department: "R&D", employmentType: "Intern", location: "San Diego", secondaryLocations: [{ location: "Remote" }], publishedAt: "2026-08-11T00:18:10.574+00:00", isListed: true, isRemote: false, jobUrl: "https://jobs.test/1", compensation: { compensationTierSummary: "$40/hr" } },
  { title: "Hidden role", isListed: false, jobUrl: "https://jobs.test/2" },
] };

test("reads an Ashby board into the shared job shape", async () => {
  answer(ashby);
  const { jobs, status } = await readCompany(company(), [], new Date("2026-12-22T12:00:00Z"));
  assert.equal(status.mode, "live");
  assert.equal(jobs.length, 1);
  const { id, ...job } = jobs[0];
  assert.match(id, /^acme-[0-9a-f]{10}$/);
  assert.deepEqual(job, {
    companyId: "acme", title: "Software Engineer Intern", team: "R&D", location: "San Diego / Remote", remote: true, sanDiego: true,
    type: "Internship", fn: "Software engineering", level: "Internship", postedAt: "2026-08-10", postedNote: null,
    firstSeenAt: "2026-12-22", url: "https://jobs.test/1", salary: "$40/hr",
  });
});

test("keeps the first-seen date and id when a job is read again", async () => {
  answer(ashby);
  const first = (await readCompany(company(), [], new Date("2026-12-01T12:00:00Z"))).jobs;
  const again = (await readCompany(company(), first, new Date("2026-12-22T12:00:00Z"))).jobs;
  assert.equal(again[0].id, first[0].id);
  assert.equal(again[0].firstSeenAt, "2026-12-01");
});

test("a board that fails keeps the saved list, or the hand-entered roles when nothing was saved", async () => {
  answer(ashby);
  const saved = (await readCompany(company())).jobs;
  answer({}, 500);
  const kept = await readCompany(company(), saved);
  assert.deepEqual(kept.jobs, saved);
  assert.equal(kept.status.mode, "saved");
  assert.match(kept.status.error, /500/);
  assert.equal((await readCompany(company())).jobs[0].title, "Hand entered role");
});

test("one failing company does not affect the others", async () => {
  globalThis.fetch = async (url) => (String(url).includes("bad") ? new Response("", { status: 404 }) : new Response(JSON.stringify(ashby)));
  const bad = company({ id: "bad", manualJobs: [], jobSource: { type: "ashby", board: "bad", coverage: "full", note: "" } });
  const board = await readAll([company(), bad], { jobs: [], status: {} });
  assert.equal(board.jobs.length, 1);
  assert.deepEqual([board.status.acme.mode, board.status.bad.mode], ["live", "saved"]);
});

test("drops links that are not web addresses", async () => {
  answer({ jobs: [{ title: "Bad", isListed: true, jobUrl: "javascript:alert(1)" }] });
  assert.equal((await readCompany(company())).jobs.length, 0);
});

test("reads Greenhouse, Workable, Gem, Teamtailor and Amazon", () => {
  const gh = PARSERS.greenhouse({ jobs: [{ id: 7, title: "SDR", location: { name: "Austin" }, first_published: "2026-11-02T10:00:00-05:00", absolute_url: "https://g.test/7" }] }, { departments: [{ name: "Sales", jobs: [{ id: 7 }] }] });
  assert.deepEqual([gh[0].team, gh[0].postedAt], ["Sales", "2026-11-02"]);
  const wk = PARSERS.workable({ jobs: [{ title: "Aero", city: "San Diego", state: "California", country: "United States", employment_type: "Full-time", published_on: "2026-08-20", url: "https://w.test/1" }] });
  assert.deepEqual([wk[0].location, wk[0].type, wk[0].postedAt], ["San Diego, California, United States", "Full-time", "2026-08-20"]);
  const gem = PARSERS.gem([{ title: "EE", location: { name: "Torrance" }, employment_type: "full_time", first_published_at: "2025-09-18T14:47:12.543Z", absolute_url: "https://gem.test/1", departments: [{ name: "Engineering" }] }]);
  assert.deepEqual([gem[0].type, gem[0].postedAt], ["Full-time", "2025-09-18"]);
  const tt = PARSERS.teamtailor("<rss><item><title>API &amp; Integrations</title><description><![CDATA[x]]></description><pubDate>Thu, 17 Dec 2026 10:50:17 +0000</pubDate><link>https://t.test/1</link><tt:locations><tt:location><tt:city>Manchester</tt:city><tt:country>United Kingdom</tt:country></tt:location></tt:locations><tt:department>Development</tt:department></item></rss>");
  assert.deepEqual([tt[0].title, tt[0].postedAt, tt[0].location, tt[0].team], ["API & Integrations", "2026-12-17", "Manchester, United Kingdom", "Development"]);
  const aws = PARSERS.amazon({ jobs: [{ title: "SDE", company_name: "Amazon Web Services, Inc.", normalized_location: "San Diego, California, USA", posted_date: "December 18, 2026", job_path: "/en/jobs/1/sde" }, { title: "Chef", company_name: "Amazon.com Services LLC", job_path: "/en/jobs/2" }] });
  assert.equal(aws.length, 1);
  assert.deepEqual([aws[0].postedAt, aws[0].url], ["2026-12-18", "https://www.amazon.jobs/en/jobs/1/sde"]);
  assert.equal(isoDate("not a date"), null);
  assert.equal(isoDate("2026-12-22T02:00:00Z"), "2026-12-21", "evening in San Diego is still the day before");
});

test("sorts titles into kinds of work and levels", () => {
  const cases = [
    ["Senior Software Engineer", "Software engineering", "Senior and lead"], ["Account Executive", "Sales", "Mid level or open"],
    ["Technical Recruiter", "People and talent", "Mid level or open"], ["Machine Learning Engineer", "Data and AI", "Mid level or open"],
    ["Electrical Engineer Intern, Summer 2027", "Hardware and robotics", "Internship"], ["Internal Tools Engineer", "Software engineering", "Mid level or open"],
    ["Product Designer", "Design", "Mid level or open"], ["Product Manager", "Product", "Senior and lead"],
    ["Corporate Counsel", "Finance and legal", "Senior and lead"], ["Growth Marketer", "Marketing", "Mid level or open"],
  ];
  for (const [title, fn, level] of cases) assert.deepEqual([jobFunction(title), jobLevel(title)], [fn, level], title);
});

test("sorts the less common titles too", () => {
  for (const [title, fn] of [["Technical Sourcer", "People and talent"], ["Head of People", "People and talent"], ["Director of Product, Payments", "Product"],
    ["Member of Technical Staff", "Software engineering"], ["Head of Solutions Architecture, EMEA", "Sales"], ["Open Application", "Other"]]) {
    assert.equal(jobFunction(title), fn, title);
  }
});
