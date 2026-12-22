"use client";
import Link from "next/link";
import { useState } from "react";
import { day } from "@/lib/format";
import { Frame } from "./bits";
import { useStore } from "./Store";

export function CartView({ openIds, sureIds }: { openIds: string[]; sureIds: string[] }) {
  const { cart, ready, setStage, account } = useStore();
  const [off, setOff] = useState<Set<string>>(new Set());
  if (!ready) return <p className="muted">Loading your cart.</p>;
  if (!cart.length) {
    return (
      <div className="empty"><Frame /><h2>Your cart is empty</h2>
        <p>Add jobs while you browse, then apply to them from here in one sitting.</p>
        <Link className="btn main" href="/operators"><Frame shadow />Browse jobs</Link>
      </div>
    );
  }
  const live = new Set(openIds);
  const sure = new Set(sureIds);
  const picked = cart.filter(([id]) => !off.has(id));
  const toggle = (id: string) => setOff((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  return (
    <div className="cart">
      <ul className="jobs">
        {cart.map(([id, it]) => (
          <li className="job cart-item" key={id}>
            <label className="tick"><input type="checkbox" checked={!off.has(id)} onChange={() => toggle(id)} aria-label={`Select ${it.title}`} /><span /></label>
            <div className="job-main">
              <h3><a href={it.url} target="_blank" rel="noopener noreferrer">{it.title}</a></h3>
              <p className="job-co"><Link href={`/companies/${it.companyId}`}>{it.company}</Link></p>
              <p className="job-meta">{it.location && <span>{it.location}</span>}{it.postedAt && <span>Posted {day(it.postedAt)}</span>}</p>
              {!live.has(id) && sure.has(it.companyId) && <p className="warn">This listing is no longer on the company&apos;s job board.</p>}
            </div>
            <div className="job-acts">
              <a className="btn" aria-label={`Open the application for ${it.title}`} href={it.url} target="_blank" rel="noopener noreferrer">Open</a>
              <button type="button" className="link" onClick={() => setStage([id], null)}>Remove</button>
            </div>
          </li>
        ))}
      </ul>
      <aside className="checkout"><Frame />
        <h2>{picked.length} of {cart.length} selected</h2>
        <p>Apply on each company&apos;s own site, then mark the jobs as applied to follow them in Applications.</p>
        <button type="button" className="btn main" disabled={!picked.length} onClick={() => { setStage(picked.map(([id]) => id), "applied"); setOff(new Set()); }}>
          <Frame shadow />Mark {picked.length} as applied
        </button>
        {!account && <p className="muted">Saved in this browser only. <Link href="/account">Log in</Link> to keep your cart on every device.</p>}
      </aside>
    </div>
  );
}
