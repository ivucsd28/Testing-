import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { CompanyDirectory } from "@/components/FounderOverview";
import { getBoard, toCards } from "@/lib/board";
import { day, money, stamp } from "@/lib/format";

export const metadata: Metadata = { title: "Companies" };
export const revalidate = 21600;

export default async function FoundersPage() {
  const board = await getBoard();
  const cards = toCards(board);
  const known = cards.filter((c) => c.confidence !== "unidentified");
  const raises = known.filter((c) => c.funding.lastRound?.date && c.funding.lastRound.amountUsd)
    .sort((a, b) => b.funding.lastRound!.date!.localeCompare(a.funding.lastRound!.date!)).slice(0, 6);
  const counts = new Map<string, number>();
  for (const j of board.jobs) counts.set(j.fn, (counts.get(j.fn) ?? 0) + 1);
  const work = [...counts].filter(([n]) => n !== "Other").sort((a, b) => b[1] - a[1]);
  const top = work[0]?.[1] ?? 1;
  const stats = [
    [cards.length, "companies"], [cards.filter((c) => c.openRoles).length, "with open roles"],
    [board.jobs.length, "open roles"], [known.filter((c) => c.yc.member).length, "from Y Combinator"],
  ] as const;
  return (
    <>
      <div className="title"><h1>Companies</h1><p>What each startup builds, how it&apos;s funded and who it&apos;s hiring. Checked {stamp(board.refreshedAt)}.</p></div>
      <ul className="stats">{stats.map(([n, t]) => <li key={t}><b>{n.toLocaleString("en-US")}</b> {t}</li>)}</ul>
      <div className="two">
        <section aria-labelledby="raises"><h2 id="raises" className="sec">Latest raises</h2>
          <ol className="raises">{raises.map((c) => (
            <li key={c.id}><Link href={`/companies/${c.id}`}>{c.name}</Link><span>{c.funding.lastRound!.name}</span><b>{money(c.funding.lastRound!.amountUsd)}</b><time>{day(c.funding.lastRound!.date)}</time></li>
          ))}</ol>
        </section>
        <section aria-labelledby="work"><h2 id="work" className="sec">What they&apos;re hiring for</h2>
          <ul className="bars">{work.map(([name, n]) => (
            <li key={name}><Link href={`/operators?fn=${encodeURIComponent(name)}`} title={`${n} open roles in ${name.toLowerCase()}`}>
              <span>{name}</span><i aria-hidden="true"><i style={{ "--w": `${(n / top) * 100}%` } as CSSProperties} /></i><b>{n}</b></Link></li>
          ))}</ul>
        </section>
      </div>
      <CompanyDirectory companies={cards} />
    </>
  );
}
