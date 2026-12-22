"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FILTERS_CHANGED, runCommand } from "@/lib/commands";
import { Frame } from "./bits";

const HINTS = ["/jobs", "/cart", "/applications", "/companies", "/help"];
type Line = { you: boolean; text: string };

/** The SIC website's command prompt: type a command or any words to search the jobs. */
export function Prompt({ companies }: { companies: [string, string][] }) {
  const path = usePathname();
  const router = useRouter();
  const [log, setLog] = useState<Line[]>([]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setLog([]), [path]);

  const run = (raw: string) => {
    if (!raw.trim()) return;
    const { say, go, clear } = runCommand(raw, companies);
    setLog((old) => clear ? [] : [...old, { you: true, text: raw.trim() }, ...say.map((text) => ({ you: false, text }))].slice(-24));
    if (!go) return;
    if (!go.startsWith("/")) { location.href = go; return; }
    input.current?.blur();
    if (path === "/operators" && /^\/operators(\?|$)/.test(go)) {
      history.replaceState(null, "", go);
      dispatchEvent(new Event(FILTERS_CHANGED));
      scrollTo({ top: 0 });
    } else if (go === path) setLog((old) => [...old.slice(0, -1), { you: false, text: "you're already here." }]);
    else router.push(go);
  };

  return (
    <section className="wrap term" aria-label="Command prompt">
      <div className="log" role="log">{log.map((l, i) => <div key={i} className={l.you ? "turn" : "sys"}>{l.text}</div>)}</div>
      <form className="ask" onSubmit={(e) => { e.preventDefault(); const el = input.current!; run(el.value); el.value = ""; }}>
        <Frame /><b aria-hidden="true">&gt;</b>
        <input ref={input} name="command" aria-label="Type a command or search the jobs" placeholder="type a command, or search" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" maxLength={120} />
      </form>
      <div className="hints">{HINTS.map((h) => <button type="button" key={h} onClick={() => run(h)}>[{h}]</button>)}</div>
    </section>
  );
}
