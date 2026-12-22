"use client";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { daysSince } from "@/lib/format";
import { FILTERS_CHANGED } from "@/lib/commands";
import type { CompanyCard, Job } from "@/lib/types";
import { Frame, JobRow, Search, useMounted } from "./bits";

const EMPTY = { q: "", company: "", fn: "", level: "", place: "", yc: "", stage: "", posted: "", sort: "newest" };
type Filters = typeof EMPTY;
const PAGE = 40;
const CALIFORNIA = /\bCA\b|california|san francisco|los angeles|bay area|palo alto|san diego|san mateo|torrance/i;

function Select({ label, value, onChange, options, any }: { label: string; value: string; onChange: (v: string) => void; options: (string | [string, string])[]; any?: string }) {
  return (
    <label className="field"><span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {any && <option value="">{any}</option>}
        {options.map((o) => { const [v, t] = typeof o === "string" ? [o, o] : o; return <option key={v} value={v}>{t}</option>; })}
      </select>
    </label>
  );
}

export function JobsBrowser({ jobs, companies, functions, levels }: { jobs: Job[]; companies: CompanyCard[]; functions: string[]; levels: string[] }) {
  const mounted = useMounted();
  const [f, setF] = useState<Filters>(EMPTY);
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState(false);
  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);
  const q = useDeferredValue(f.q);

  // Filters live in the address, so a filtered list can be shared or bookmarked.
  useEffect(() => {
    const read = () => {
      const params = new URLSearchParams(location.search);
      setF({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).filter((k) => params.has(k)).map((k) => [k, params.get(k)!])) });
      setShown(PAGE);
    };
    read();
    addEventListener(FILTERS_CHANGED, read); // the command prompt, when it's used on this page
    return () => removeEventListener(FILTERS_CHANGED, read);
  }, []);
  const set = (patch: Partial<Filters>) => {
    const next = { ...f, ...patch };
    setF(next); setShown(PAGE);
    const params = new URLSearchParams(Object.entries(next).filter(([k, v]) => v && v !== EMPTY[k as keyof Filters]));
    history.replaceState(null, "", params.size ? `?${params}` : location.pathname);
  };

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = jobs.filter((j) => {
      const c = byId.get(j.companyId)!;
      if (f.company && j.companyId !== f.company) return false;
      if (f.fn && j.fn !== f.fn) return false;
      if (f.level && j.level !== f.level) return false;
      if (f.stage && c.funding.stage !== f.stage) return false;
      if (f.yc && String(Boolean(c.yc.member)) !== f.yc) return false;
      if (f.place === "sd" && !j.sanDiego) return false;
      if (f.place === "ca" && !CALIFORNIA.test(j.location ?? "")) return false;
      if (f.place === "remote" && !j.remote) return false;
      if (f.posted && (!j.postedAt || daysSince(j.postedAt) > Number(f.posted))) return false;
      if (!words.length) return true;
      const text = `${j.title} ${c.name} ${j.location} ${j.team} ${j.fn} ${j.level} ${c.sector}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
    if (f.sort === "oldest") list.sort((a, b) => (a.postedAt ?? "9999").localeCompare(b.postedAt ?? "9999"));
    if (f.sort === "company") list.sort((a, b) => byId.get(a.companyId)!.name.localeCompare(byId.get(b.companyId)!.name));
    return list;
  }, [jobs, byId, q, f]);

  const active = Object.entries(f).filter(([k, v]) => v !== EMPTY[k as keyof Filters] && k !== "q" && k !== "sort").length;
  const stages = [...new Set(companies.filter((c) => c.openRoles).map((c) => c.funding.stage))].sort();
  const hiring = companies.filter((c) => c.openRoles).map((c) => [c.id, `${c.name} (${c.openRoles})`] as [string, string]);

  return (
    <div className="browse">
      <div className="finder">
        <Search label="Search jobs" value={f.q} onChange={(q) => set({ q })} placeholder="title, company, city or skill" />
        <div className="quick" role="group" aria-label="Quick filters">
          <button type="button" className="chip" aria-pressed={f.level === "Internship"} onClick={() => set({ level: f.level === "Internship" ? "" : "Internship" })}>Internships</button>
          <button type="button" className="chip" aria-pressed={f.level === "Early career"} onClick={() => set({ level: f.level === "Early career" ? "" : "Early career" })}>Early career</button>
          <button type="button" className="chip" aria-pressed={f.place === "sd"} onClick={() => set({ place: f.place === "sd" ? "" : "sd" })}>San Diego</button>
          <button type="button" className="chip" aria-pressed={f.place === "remote"} onClick={() => set({ place: f.place === "remote" ? "" : "remote" })}>Remote</button>
          <button type="button" className="chip" aria-pressed={f.yc === "true"} onClick={() => set({ yc: f.yc === "true" ? "" : "true" })}>Y Combinator</button>
          <button type="button" className="chip more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Fewer filters" : `All filters${active ? ` (${active})` : ""}`}</button>
        </div>
        {open && (
          <div className="filters">
            <Select label="Company" any="Every company" value={f.company} onChange={(company) => set({ company })} options={hiring} />
            <Select label="Kind of work" any="Any" value={f.fn} onChange={(fn) => set({ fn })} options={functions} />
            <Select label="Level" any="Any" value={f.level} onChange={(level) => set({ level })} options={levels} />
            <Select label="Place" any="Anywhere" value={f.place} onChange={(place) => set({ place })} options={[["sd", "San Diego area"], ["ca", "California"], ["remote", "Remote"]]} />
            <Select label="Funding stage" any="Any" value={f.stage} onChange={(stage) => set({ stage })} options={stages} />
            <Select label="Y Combinator" any="Either" value={f.yc} onChange={(yc) => set({ yc })} options={[["true", "YC companies"], ["false", "Not YC"]]} />
            <Select label="Posted" any="Any time" value={f.posted} onChange={(posted) => set({ posted })} options={[["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"]]} />
          </div>
        )}
      </div>
      <div className="count">
        <p aria-live="polite"><b>{results.length.toLocaleString("en-US")}</b> {results.length === 1 ? "job" : "jobs"}
          {(active > 0 || f.q) && <button type="button" className="link" onClick={() => set(EMPTY)}>Clear filters</button>}</p>
        <Select label="Sort" value={f.sort} onChange={(sort) => set({ sort })} options={[["newest", "Newest first"], ["oldest", "Oldest first"], ["company", "Company name"]]} />
      </div>
      {results.length === 0 && mounted ? (
        <div className="empty"><Frame /><h2>No jobs match these filters</h2><p>Remove a filter or search for something broader.</p></div>
      ) : (
        <ul className="jobs">{results.slice(0, shown).map((j) => <JobRow key={j.id} job={j} company={byId.get(j.companyId)!} />)}</ul>
      )}
      {results.length > shown && <button type="button" className="btn wide" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, results.length - shown)} more</button>}
    </div>
  );
}
