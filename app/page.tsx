import Link from "next/link";
import type { CSSProperties } from "react";
import { Frame } from "@/components/bits";
import { Bulb } from "@/components/Bulb";
import { banner } from "@/lib/banner";
import { getBoard } from "@/lib/board";

export const revalidate = 21600;

function Art({ lines, className }: { lines: string[]; className: string }) {
  const { cols, rows } = banner(lines);
  return <pre className={className} style={{ "--cols": cols } as CSSProperties}>{rows.map((r, i) => <span key={i}>{r.map((run, j) => <span key={j} className={run.cls || undefined}>{run.text}</span>)}{"\n"}</span>)}</pre>;
}

export default async function Home() {
  const { jobs } = await getBoard();
  const hiring = new Set(jobs.map((j) => j.companyId)).size;
  return (
    <div className="home">
      <Bulb />
      <h1 className="sr-only">Talent: work at a startup</h1>
      <div className="banner" aria-hidden="true">
        <Art className="wide-b" lines={["/TALENT", "WORK AT A STARTUP_"]} />
        <Art className="narrow" lines={["/TALENT", "WORK AT A", "STARTUP_"]} />
      </div>
      <p className="lede"><b>{jobs.length.toLocaleString("en-US")}</b> open roles at <b>{hiring}</b> startups</p>
      <ul className="doors">
        <li><Link className="btn main" href="/operators"><Frame shadow />Browse jobs</Link><p>For operators: fill a cart, apply, track each one.</p></li>
        <li><Link className="btn main plain" href="/founders"><Frame shadow />See companies</Link><p>For founders: who raised, who&apos;s hiring, who to follow.</p></li>
      </ul>
    </div>
  );
}
