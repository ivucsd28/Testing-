import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FollowButton, Frame, YcTag } from "@/components/bits";
import { CompanyJobs } from "@/components/CompanyJobs";
import { getBoard } from "@/lib/board";
import { day, money } from "@/lib/format";

export const revalidate = 21600;
export const dynamicParams = false;
type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  return (await getBoard()).companies.map(({ id }) => ({ id }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const c = (await getBoard()).companies.find((x) => x.id === id);
  return c ? { title: c.name, description: c.oneLiner } : {};
}

const LINK = /(https?:\/\/[^\s,)]+)/;
const linked = (text: string) => text.split(LINK).map((part, i) => (i % 2 ? <a key={i} href={part.replace(/\.$/, "")} target="_blank" rel="noopener noreferrer">{part.replace(/^https?:\/\//, "").replace(/\.$/, "")}</a> : part));

export default async function CompanyPage({ params }: Props) {
  const { id } = await params;
  const board = await getBoard();
  const c = board.companies.find((x) => x.id === id);
  if (!c) notFound();
  const jobs = board.jobs.filter((j) => j.companyId === id);
  const status = board.status[id];
  const f = c.funding;
  const pending = c.identity.confidence === "unidentified";
  const facts: [string, string | null][] = [
    ["Funding status", f.status], ["Stage", f.stage],
    ["Last round", f.lastRound && [f.lastRound.name, money(f.lastRound.amountUsd) ?? "amount undisclosed", day(f.lastRound.date) ?? "date unknown"].join(", ")],
    ["Raised in total", money(f.totalRaisedUsd) ?? "Not confirmed"],
    ["Investors", f.lastRound?.investors.join(", ") || null],
    ["Y Combinator", c.yc.member === null ? "Unknown" : c.yc.member ? `Yes, ${c.yc.batch}` : "No"],
    ["Based in", c.hq], ["Founded", c.founded ? String(c.founded) : null], ["Team size", c.teamSize],
  ];
  return (
    <article className="company">
      <header>
        <div><h1>{c.name}</h1><p className="lede">{c.oneLiner}</p>
          <p className="tags"><YcTag yc={c.yc} /><span className="tag">{f.stage}</span><span className="tag">{c.sector}</span></p></div>
        <div className="row">
          <FollowButton id={c.id} name={c.name} />
          {c.website && <a className="btn" href={c.website} target="_blank" rel="noopener noreferrer">Website</a>}
        </div>
      </header>
      {c.identity.note && <p className="callout"><Frame /><b>{pending ? "Profile pending." : c.identity.confidence === "confirmed" ? "Note." : "Unconfirmed match."}</b> {c.identity.note}</p>}
      {!pending && (
        <div className="about">
          <section><h2 className="sec">What they do</h2><p>{c.description}</p>{c.tags.length > 0 && <p className="tags">{c.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</p>}</section>
          <section><h2 className="sec">Funding and facts</h2>
            <dl className="facts">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{k === "Y Combinator" && c.yc.url ? <a href={c.yc.url} target="_blank" rel="noopener noreferrer">{v}</a> : v}</dd></div>)}</dl>
            {f.summary && <p className="small">{f.summary}</p>}
          </section>
        </div>
      )}
      <section>
        <h2 className="sec">{jobs.length ? `${jobs.length} open ${jobs.length === 1 ? "role" : "roles"}` : "Open roles"}</h2>
        <p className="muted small">
          {status?.mode === "live" ? `Read from the company's job board on ${day(status.checkedAt)}. ` : `Last checked ${day(status?.checkedAt ?? c.checkedAt)}. `}
          {status?.mode === "saved" && "The job board didn't answer today, so this is the last saved list. "}
          {linked(c.jobSource.note)}{" "}
          {c.careersUrl && <a href={c.careersUrl} target="_blank" rel="noopener noreferrer">Careers page</a>}
        </p>
        {jobs.length > 0 && <CompanyJobs jobs={jobs} company={{ id: c.id, name: c.name, yc: c.yc, funding: c.funding }} />}
      </section>
      {c.sources.length > 0 && (
        <details className="sources"><summary>Sources, checked {day(c.checkedAt)}</summary>
          <ul>{c.sources.map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noopener noreferrer">{new URL(s.url).host.replace(/^www\./, "")}</a> <span>{s.what}</span></li>)}</ul>
        </details>
      )}
    </article>
  );
}
