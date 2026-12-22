"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { day, roundLine } from "@/lib/format";
import type { CompanyCard, Job } from "@/lib/types";
import { FollowButton, Frame, rolesText, YcTag } from "./bits";
import { useStore } from "./Store";

function Note({ id }: { id: string }) {
  const { state, setFollow } = useStore();
  const saved = state.follows[id]?.note ?? "";
  const [text, setText] = useState(saved);
  useEffect(() => setText(saved), [saved]);
  useEffect(() => {
    if (text === saved) return;
    const t = setTimeout(() => setFollow(id, true, text), 700);
    return () => clearTimeout(t);
  }, [text, saved, id, setFollow]);
  return <label className="field"><span>Your notes</span><textarea rows={2} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} onBlur={() => text !== saved && setFollow(id, true, text)} /></label>;
}

export function FollowingView({ companies, latest }: { companies: CompanyCard[]; latest: Record<string, Pick<Job, "id" | "title" | "url" | "postedAt">[]> }) {
  const { ready, state, account } = useStore();
  if (!ready) return <p className="muted">Loading the companies you follow.</p>;
  const list = companies.filter((c) => state.follows[c.id]?.on);
  if (!list.length) {
    return <div className="empty"><Frame /><h2>You&apos;re not following any companies</h2><p>Follow a company to keep its funding, newest roles and your own notes together here.</p><Link className="btn main" href="/founders"><Frame shadow />See companies</Link></div>;
  }
  return (
    <>
      <ul className="follow-list">
        {list.map((c) => (
          <li key={c.id}><Frame />
            <div className="follow-top"><div><h2><Link href={`/companies/${c.id}`}>{c.name}</Link></h2><span className="tags"><YcTag yc={c.yc} /><span className="tag">{c.funding.stage}</span></span></div><FollowButton id={c.id} name={c.name} /></div>
            <dl className="facts"><div><dt>Last round</dt><dd>{roundLine(c.funding) ?? c.funding.status}</dd></div><div><dt>Open roles</dt><dd>{rolesText(c)}</dd></div></dl>
            {latest[c.id]?.length > 0 && <ul className="mini">{latest[c.id].map((j) => <li key={j.id}><a href={j.url} target="_blank" rel="noopener noreferrer">{j.title}</a> <span>{day(j.postedAt) ?? "date not shown"}</span></li>)}</ul>}
            <Note id={c.id} />
          </li>
        ))}
      </ul>
      {!account && <p className="muted">Saved in this browser only. <Link href="/account">Log in</Link> to keep this list on every device.</p>}
    </>
  );
}
