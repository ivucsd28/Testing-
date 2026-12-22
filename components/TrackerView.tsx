"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { day, today } from "@/lib/format";
import { ACTIVE, STAGE_LABEL, STAGES, TRACKED, type Item, type Stage } from "@/lib/state";
import { Frame } from "./bits";
import { useStore } from "./Store";

const localDay = (iso: string) => day(new Date(iso).toLocaleDateString("en-CA"));

/** Text that saves when you pause or leave the field, not on every key. */
function SavedText({ label, value, onSave, long, max }: { label: string; value: string; onSave: (v: string) => void; long?: boolean; max: number }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (text === value) return;
    const t = setTimeout(() => onSave(text), 700);
    return () => clearTimeout(t);
  });
  const props = { value: text, maxLength: max, onChange: (e: { target: { value: string } }) => setText(e.target.value), onBlur: () => { if (text !== value) onSave(text); } };
  return <label className="field"><span>{label}</span>{long ? <textarea rows={3} {...props} /> : <input {...props} />}</label>;
}

function Row({ id, item, closed }: { id: string; item: Item; closed: boolean }) {
  const { setStage, patchItem } = useStore();
  const late = item.nextDate && item.nextDate < today() && ACTIVE.includes(item.stage!);
  return (
    <li className="track">
      <div className="track-top">
        <div className="job-main">
          <h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a></h3>
          <p className="job-co"><Link href={`/companies/${item.companyId}`}>{item.company}</Link></p>
          <p className="job-meta">
            {item.location && <span>{item.location}</span>}
            <span>{STAGE_LABEL[item.stage!]} since {localDay(item.history.at(-1)!.at)}</span>
          </p>
          {(item.nextStep || item.nextDate) && <p className={late ? "next late" : "next"}>{late ? "Overdue: " : "Next: "}{[item.nextStep, day(item.nextDate)].filter(Boolean).join(", ")}</p>}
          {closed && <p className="warn">This listing is no longer on the company&apos;s job board.</p>}
        </div>
        <label className="field stage"><span>Status</span>
          <select value={item.stage!} data-stage={item.stage} onChange={(e) => setStage([id], e.target.value as Stage)}>
            {STAGES.map((s) => <option key={s} value={s}>{s === "cart" ? "Back to cart" : STAGE_LABEL[s]}</option>)}
          </select>
        </label>
      </div>
      <details>
        <summary>Notes and next step</summary>
        <div className="track-edit">
          <SavedText label="Next step" max={200} value={item.nextStep} onSave={(nextStep) => patchItem(id, { nextStep })} />
          <label className="field"><span>Due</span><input type="date" value={item.nextDate} onChange={(e) => patchItem(id, { nextDate: e.target.value })} /></label>
          <div className="full"><SavedText long label="Notes" max={2000} value={item.note} onSave={(note) => patchItem(id, { note })} /></div>
          <ol className="timeline full">{item.history.map((h, i) => <li key={i}><span>{localDay(h.at)}</span> {h.stage === "cart" ? "Added to cart" : STAGE_LABEL[h.stage]}</li>)}</ol>
          <button type="button" className="link full" onClick={() => setStage([id], null)}>Remove from applications</button>
        </div>
      </details>
    </li>
  );
}

export function TrackerView({ openIds, sureIds }: { openIds: string[]; sureIds: string[] }) {
  const { tracked, ready, cart } = useStore();
  const [only, setOnly] = useState<Stage | null>(null);
  if (!ready) return <p className="muted">Loading your applications.</p>;
  if (!tracked.length) {
    return (
      <div className="empty"><Frame /><h2>No applications yet</h2>
        <p>{cart.length ? "Once you apply to a job in your cart, mark it as applied and it moves here." : "Add jobs to your cart, apply, and follow each one here from applied to work trial to success."}</p>
        <Link className="btn main" href={cart.length ? "/operators/cart" : "/operators"}><Frame shadow />{cart.length ? "Go to your cart" : "Browse jobs"}</Link>
      </div>
    );
  }
  const live = new Set(openIds);
  const sure = new Set(sureIds);
  const groups = TRACKED.map((s) => [s, tracked.filter(([, it]) => it.stage === s)] as const);
  const current = only && groups.some(([s, g]) => s === only && g.length) ? only : null;
  return (
    <>
      <div className="pipeline" role="group" aria-label="Filter by status">
        {groups.map(([s, g]) => (
          <button type="button" key={s} data-stage={s} aria-pressed={current === s} disabled={!g.length} onClick={() => setOnly(current === s ? null : s)}>
            <b>{g.length}</b><span>{STAGE_LABEL[s]}</span>
          </button>
        ))}
      </div>
      {groups.filter(([s, g]) => g.length && (!current || current === s)).map(([s, g]) => (
        <section key={s} className="group" aria-labelledby={`g-${s}`}>
          <h2 className="sec" id={`g-${s}`} data-stage={s}>{STAGE_LABEL[s]}</h2>
          <ul>{g.map(([id, it]) => <Row key={id} id={id} item={it} closed={!live.has(id) && sure.has(it.companyId)} />)}</ul>
        </section>
      ))}
    </>
  );
}
