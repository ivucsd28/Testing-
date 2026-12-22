// Reads open roles from each company's public job board. Used by the app and by scripts/refresh-jobs.mjs.
// To support another board type: write a reader that returns raw jobs, then add it to READERS.
import { createHash } from "node:crypto";
import { isRemote, isSanDiego, jobFunction, jobLevel } from "./classify.mjs";

const TIMEOUT_MS = 20_000;
const enc = encodeURIComponent;

async function request(url, as = "json") {
  const res = await fetch(url, {
    headers: { accept: as === "json" ? "application/json" : "*/*", "user-agent": "startup-jobs-board/1.0" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return as === "json" ? res.json() : res.text();
}

const TYPES = {
  fulltime: "Full-time", parttime: "Part-time", intern: "Internship", internship: "Internship",
  contract: "Contract", contractor: "Contract", temporary: "Contract",
};
const jobType = (raw) => (raw ? TYPES[String(raw).toLowerCase().replace(/[^a-z]/g, "")] ?? null : null);

/** A calendar day. Exact times become the San Diego day; plain dates ("December 18, 2026") stay as written. */
export function isoDate(value) {
  if (!value) return null;
  const hasTime = /\d:\d/.test(String(value)) || value instanceof Date;
  const d = new Date(hasTime ? value : `${value} UTC`);
  const day = Number.isNaN(d.getTime()) && !hasTime ? new Date(value) : d;
  if (Number.isNaN(day.getTime())) return null;
  return day.toLocaleDateString("en-CA", { timeZone: hasTime ? "America/Los_Angeles" : "UTC" });
}

const decodeXml = (s) => s
  .replace(/^<!\[CDATA\[|\]\]>$/g, "")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&amp;/g, "&").trim();
const xmlTag = (xml, tag) => {
  const m = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`));
  return m ? decodeXml(m[1].trim()) : null;
};

export const PARSERS = {
  ashby: (data) => (data.jobs ?? []).filter((j) => j.isListed !== false).map((j) => ({
    title: j.title, team: j.department || j.team,
    location: [j.location, ...(j.secondaryLocations ?? []).map((l) => l.location)].filter(Boolean).join(" / "),
    remote: j.isRemote === true, type: jobType(j.employmentType), postedAt: isoDate(j.publishedAt), url: j.jobUrl,
    salary: j.shouldDisplayCompensationOnJobPostings === false ? null : j.compensation?.compensationTierSummary,
  })),
  greenhouse: (data, departments) => {
    const teams = new Map();
    for (const d of departments?.departments ?? []) for (const j of d.jobs ?? []) teams.set(j.id, d.name);
    return (data.jobs ?? []).map((j) => ({
      title: j.title, team: teams.get(j.id), location: j.location?.name, type: null,
      postedAt: isoDate(j.first_published), url: j.absolute_url,
    }));
  },
  workable: (data) => (data.jobs ?? []).map((j) => ({
    title: j.title, team: j.department, location: [j.city, j.state, j.country].filter(Boolean).join(", "),
    remote: j.telecommuting === true, type: jobType(j.employment_type),
    postedAt: isoDate(j.published_on || j.created_at), url: j.url || j.shortlink,
  })),
  gem: (data) => (Array.isArray(data) ? data : []).map((j) => ({
    title: j.title, team: j.departments?.[0]?.name, location: j.location?.name,
    remote: j.location_type === "remote", type: jobType(j.employment_type),
    postedAt: isoDate(j.first_published_at || j.created_at), url: j.absolute_url,
  })),
  teamtailor: (xml) => (xml.match(/<item>[\s\S]*?<\/item>/g) ?? []).map((item) => ({
    title: xmlTag(item, "title"), team: xmlTag(item, "tt:department"),
    location: [xmlTag(item, "tt:city"), xmlTag(item, "tt:country")].filter(Boolean).join(", "),
    remote: xmlTag(item, "remoteStatus") === "fully", postedAt: isoDate(xmlTag(item, "pubDate")), url: xmlTag(item, "link"),
  })),
  amazon: (data) => (data.jobs ?? [])
    .filter((j) => /amazon web services|aws|annapurna|data services/i.test(`${j.company_name} ${j.title} ${j.business_category}`))
    .map((j) => ({
      title: j.title, team: j.job_category, location: j.normalized_location || j.location,
      postedAt: isoDate(j.posted_date), url: j.job_path && `https://www.amazon.jobs${j.job_path}`,
    })),
};

const READERS = {
  ashby: async (b) => PARSERS.ashby(await request(`https://api.ashbyhq.com/posting-api/job-board/${enc(b)}?includeCompensation=true`)),
  greenhouse: async (b) => {
    const base = `https://boards-api.greenhouse.io/v1/boards/${enc(b)}`;
    const [jobs, departments] = await Promise.all([request(`${base}/jobs`), request(`${base}/departments`).catch(() => null)]);
    return PARSERS.greenhouse(jobs, departments);
  },
  workable: async (b) => PARSERS.workable(await request(`https://apply.workable.com/api/v1/widget/accounts/${enc(b)}`)),
  gem: async (b) => PARSERS.gem(await request(`https://api.gem.com/job_board/v0/${enc(b)}/job_posts/`)),
  teamtailor: async (host) => PARSERS.teamtailor(await request(`https://${host}/jobs.rss`, "text")),
  // AWS has thousands of roles: San Diego roles, internships and early career only.
  amazon: async () => {
    const base = "https://www.amazon.jobs/en/search.json?result_limit=100&sort=recent&normalized_country_code[]=USA";
    const pages = await Promise.all([
      request(`${base}&business_category[]=amazon-web-services&city=San%20Diego&loc_query=San%20Diego`)
        .then((d) => PARSERS.amazon(d).filter((j) => isSanDiego(j.location))),
      request(`${base}&base_query=AWS+internship+2027`).then((d) => PARSERS.amazon(d).filter((j) => jobLevel(j.title) === "Internship")),
      request(`${base}&base_query=AWS+early+career+2027`).then((d) => PARSERS.amazon(d).filter((j) => /early career|new grad/i.test(j.title))),
    ]);
    return pages.flat();
  },
};

export const SOURCE_TYPES = [...Object.keys(READERS), "manual"];

const isWeb = (url) => typeof url === "string" && /^https?:\/\//.test(url);

/** One shape for every job, whatever board it came from. `known` maps job id to the last saved copy. */
export function normalizeJobs(company, raw, known, seenAt) {
  const jobs = new Map();
  for (const r of raw) {
    if (!r.title || !isWeb(r.url)) continue;
    // Several roles can share one careers page link, so the title is part of the identity.
    const id = `${company.id}-${createHash("sha256").update(`${r.url}|${r.title.trim()}`).digest("hex").slice(0, 10)}`;
    const location = r.location?.trim() || null;
    jobs.set(id, {
      id, companyId: company.id, title: r.title.trim(), team: r.team?.trim() || null, location,
      remote: Boolean(r.remote) || isRemote(location), sanDiego: isSanDiego(location),
      type: r.type ?? null, fn: jobFunction(r.title, r.team), level: jobLevel(r.title, r.type, r.experience),
      postedAt: r.postedAt ?? null, postedNote: r.postedNote || null,
      firstSeenAt: known?.get(id)?.firstSeenAt ?? r.firstSeenAt ?? seenAt, url: r.url, salary: r.salary || null,
    });
  }
  return [...jobs.values()];
}

/**
 * Open roles for one company. A board that fails or comes back empty after having roles never wipes
 * the list: the last saved copy (or the hand-entered roles) is used and the status says so.
 */
export async function readCompany(company, previousJobs = [], now = new Date()) {
  const seenAt = isoDate(now);
  const known = new Map(previousJobs.map((j) => [j.id, j]));
  const manual = () => normalizeJobs(company, company.manualJobs, known, company.checkedAt);
  const { type, board } = company.jobSource;
  if (type === "manual") return { jobs: manual(), status: { mode: "manual", checkedAt: company.checkedAt, error: null } };
  try {
    const jobs = normalizeJobs(company, await READERS[type](board), known, seenAt);
    return { jobs, status: { mode: "live", checkedAt: seenAt, error: null } };
  } catch (err) {
    const jobs = previousJobs.length ? previousJobs : manual();
    return { jobs, status: { mode: "saved", checkedAt: null, error: err instanceof Error ? err.message : String(err) } };
  }
}

export async function readAll(companies, saved, now = new Date()) {
  const byCompany = Map.groupBy ? Map.groupBy(saved.jobs, (j) => j.companyId) : new Map();
  const results = await Promise.all(companies.map(async (c) => [c, await readCompany(c, byCompany.get(c.id) ?? [], now)]));
  const status = {};
  for (const [c, r] of results) {
    status[c.id] = r.status.mode === "saved" ? { ...r.status, checkedAt: saved.status?.[c.id]?.checkedAt ?? c.checkedAt } : r.status;
  }
  return { refreshedAt: now.toISOString(), status, jobs: results.flatMap(([, r]) => r.jobs) };
}
