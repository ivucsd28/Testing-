"use client";
import { useState } from "react";
import type { Company, Job } from "@/lib/types";
import { JobRow } from "./bits";

export function CompanyJobs({ jobs, company }: { jobs: Job[]; company: Pick<Company, "id" | "name" | "yc" | "funding"> }) {
  const [q, setQ] = useState("");
  const [n, setN] = useState(30);
  const list = jobs.filter((j) => `${j.title} ${j.location} ${j.team} ${j.fn} ${j.level}`.toLowerCase().includes(q.toLowerCase().trim()));
  return (
    <>
      {jobs.length > 12 && <label className="field search"><span>Search these roles</span><input type="search" value={q} onChange={(e) => { setQ(e.target.value); setN(30); }} placeholder="Title, team or city" /></label>}
      {list.length === 0 && <p className="muted">No roles match that search.</p>}
      <ul className="jobs">{list.slice(0, n).map((j) => <JobRow key={j.id} job={j} company={company} showCompany={false} />)}</ul>
      {list.length > n && <button type="button" className="btn wide" onClick={() => setN(n + 60)}>Show {Math.min(60, list.length - n)} more</button>}
    </>
  );
}
