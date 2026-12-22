"use client";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { day, money, roundLine } from "@/lib/format";
import type { CompanyCard } from "@/lib/types";
import { FollowButton, rolesText, YcTag } from "./bits";

type Sort = "roles" | "recent" | "raised" | "name";

export function CompanyDirectory({ companies }: { companies: CompanyCard[] }) {
  const [q, setQ] = useState("");
  const [sector, setSector] = useState("");
  const [stage, setStage] = useState("");
  const [yc, setYc] = useState("");
  const [sort, setSort] = useState<Sort>("roles");
  const query = useDeferredValue(q).toLowerCase().trim();
  const uniq = (pick: (c: CompanyCard) => string) => [...new Set(companies.map(pick))].sort();
  const list = companies.filter((c) =>
    (!sector || c.sector === sector) && (!stage || c.funding.stage === stage) && (!yc || String(Boolean(c.yc.member)) === yc) &&
    (!query || `${c.name} ${c.oneLiner} ${c.sector} ${c.hq} ${c.funding.stage}`.toLowerCase().includes(query)));
  const by: Record<Sort, (a: CompanyCard, b: CompanyCard) => number> = {
    roles: (a, b) => b.openRoles - a.openRoles,
    recent: (a, b) => (b.funding.lastRound?.date ?? "").localeCompare(a.funding.lastRound?.date ?? ""),
    raised: (a, b) => (b.funding.lastRound?.amountUsd ?? 0) - (a.funding.lastRound?.amountUsd ?? 0),
    name: (a, b) => a.name.localeCompare(b.name),
  };
  list.sort((a, b) => by[sort](a, b) || a.name.localeCompare(b.name));
  return (
    <section aria-labelledby="dir">
      <h2 id="dir">All companies</h2>
      <div className="filters dir-filters">
        <label className="field search"><span>Search companies</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, sector or city" /></label>
        <label className="field"><span>Sector</span><select value={sector} onChange={(e) => setSector(e.target.value)}><option value="">Any</option>{uniq((c) => c.sector).map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="field"><span>Stage</span><select value={stage} onChange={(e) => setStage(e.target.value)}><option value="">Any</option>{uniq((c) => c.funding.stage).map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="field"><span>Y Combinator</span><select value={yc} onChange={(e) => setYc(e.target.value)}><option value="">Either</option><option value="true">YC companies</option><option value="false">Not YC</option></select></label>
        <label className="field"><span>Sort</span><select value={sort} onChange={(e) => setSort(e.target.value as Sort)}><option value="roles">Most open roles</option><option value="recent">Latest funding</option><option value="raised">Largest last round</option><option value="name">Name</option></select></label>
      </div>
      <p className="count-line" aria-live="polite"><b>{list.length}</b> {list.length === 1 ? "company" : "companies"}</p>
      {list.length === 0 ? <div className="empty"><h3>No companies match</h3><p>Clear a filter or try another name.</p></div> : (
        <div className="table" role="table" aria-label="Companies">
          <div className="tr th" role="row"><span role="columnheader">Company</span><span role="columnheader">Funding</span><span role="columnheader">Open roles</span><span role="columnheader"><span className="sr-only">Follow</span></span></div>
          {list.map((c) => (
            <div className="tr" role="row" key={c.id}>
              <div role="cell">
                <Link className="co-name" href={`/companies/${c.id}`}>{c.name}</Link>
                <span className="tags"><YcTag yc={c.yc} /><span className="tag">{c.sector}</span>{c.confidence !== "confirmed" && <span className="tag check">{c.confidence === "unidentified" ? "Profile pending" : "Unconfirmed match"}</span>}</span>
                <p>{c.oneLiner}</p>
              </div>
              <div role="cell" data-label="Funding"><b>{c.funding.stage}</b>{(roundLine(c.funding) ?? (c.funding.status !== c.funding.stage && c.funding.status)) && <p>{roundLine(c.funding) ?? c.funding.status}</p>}{c.funding.totalRaisedUsd && <p>{money(c.funding.totalRaisedUsd)} raised in total</p>}</div>
              <div role="cell" data-label="Open roles"><b>{rolesText(c)}</b>{c.newestPost && <p>Newest posted {day(c.newestPost)}</p>}</div>
              <div role="cell"><FollowButton id={c.id} name={c.name} /></div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
