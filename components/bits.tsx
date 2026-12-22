"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { day, daysSince, ycLabel } from "@/lib/format";
import type { Company, CompanyCard, Job } from "@/lib/types";
import { STAGE_LABEL } from "@/lib/state";
import { useStore } from "./Store";

const never = () => () => {};
/** False while the page is being hydrated. "4 days ago" depends on the clock, so it waits for this. */
export const useMounted = () => useSyncExternalStore(never, () => true, () => false);

/** A box drawn in characters. Put it first inside a positioned element; `shadow` adds the : edge. */
export function Frame({ shadow }: { shadow?: boolean }) {
  return <span className="frame" aria-hidden="true"><i /><i /><i /><i />{shadow && <><i /><i /></>}</span>;
}

export function Search({ label, placeholder, value, onChange }: { label: string; placeholder: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="ask search"><Frame /><span className="sr-only">{label}</span><b aria-hidden="true">&gt;</b>
      <input type="search" value={value} placeholder={placeholder} autoComplete="off" onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function YcTag({ yc }: { yc: Company["yc"] }) {
  return <span className={yc.member ? "tag yc" : "tag"}>{ycLabel(yc)}</span>;
}

export function Posted({ job }: { job: Pick<Job, "postedAt" | "postedNote" | "firstSeenAt"> }) {
  const mounted = useMounted();
  if (!job.postedAt) {
    const hint = job.postedNote?.startsWith("Around") ? `Posted ${job.postedNote.toLowerCase()}`.replace(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/, (m) => m[0].toUpperCase() + m.slice(1)) : "Posting date not shown";
    return <span className="posted">{hint}, first seen {day(job.firstSeenAt)}</span>;
  }
  const n = mounted ? daysSince(job.postedAt) : null;
  const ago = n === null ? "" : n === 0 ? " (today)" : n === 1 ? " (yesterday)" : ` (${n} days ago)`;
  return <span className="posted">Posted {job.postedNote?.startsWith("Approx") ? "about " : ""}{day(job.postedAt)}{ago}</span>;
}

export function CartButton({ job, company }: { job: Job; company: string }) {
  const { state, addToCart, setStage, ready } = useStore();
  const stage = state.items[job.id]?.stage;
  if (stage && stage !== "cart") return <Link className="btn quiet" href="/operators/tracker">{STAGE_LABEL[stage]}</Link>;
  if (stage === "cart") {
    return <button type="button" className="btn in" onClick={() => setStage([job.id], null)} aria-label={`Remove ${job.title} from cart`}>In cart</button>;
  }
  return <button type="button" className="btn" disabled={!ready} onClick={() => addToCart(job, company)} aria-label={`Add ${job.title} at ${company} to cart`}>Add to cart</button>;
}

export function JobRow({ job, company, showCompany = true }: { job: Job; company: Pick<CompanyCard, "id" | "name" | "yc" | "funding">; showCompany?: boolean }) {
  return (
    <li className="job">
      <div className="job-main">
        <h3><a href={job.url} target="_blank" rel="noopener noreferrer">{job.title}</a></h3>
        {showCompany && (
          <p className="job-co">
            <Link href={`/companies/${company.id}`}>{company.name}</Link>
            <YcTag yc={company.yc} /><span className="tag">{company.funding.stage}</span>
          </p>
        )}
        <p className="job-meta">
          {[job.location ?? "Location not stated", job.remote && !/remote/i.test(job.location ?? "") ? "Remote" : null, job.type, job.team, job.salary].filter(Boolean).map((x) => <span key={String(x)}>{x}</span>)}
        </p>
        <Posted job={job} />
      </div>
      <CartButton job={job} company={company.name} />
    </li>
  );
}

export function FollowButton({ id, name }: { id: string; name: string }) {
  const { state, setFollow, ready } = useStore();
  const on = Boolean(state.follows[id]?.on);
  return (
    <button type="button" className={on ? "btn in" : "btn"} disabled={!ready} aria-pressed={on} aria-label={`Follow ${name}`} onClick={() => setFollow(id, !on)}>
      {on ? "Following" : "Follow"}
    </button>
  );
}

const COVERAGE_TEXT = { full: "", partial: "Partial list", none: "No open roles posted", unknown: "Roles not readable" };
/** Open role count, never claiming "0 roles" when the list simply couldn't be read. */
export function rolesText(c: Pick<CompanyCard, "openRoles" | "jobSource">) {
  if (c.openRoles) return `${c.openRoles}${c.jobSource.coverage === "partial" ? "+" : ""}`;
  return COVERAGE_TEXT[c.jobSource.coverage] || "No open roles posted";
}
