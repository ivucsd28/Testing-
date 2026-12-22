import type { Company } from "./types";

const TZ = "America/Los_Angeles";
export function money(n: number | null | undefined): string | null {
  if (!n) return null;
  const f = (v: number) => String(Number(v.toFixed(v < 10 ? 2 : 1)));
  if (n >= 1e9) return `$${f(n / 1e9)}B`;
  if (n >= 1e6) return `$${f(n / 1e6)}M`;
  return `$${Math.round(n / 1e3)}K`;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-07-23" -> "Jul 23, 2026"; "2026-07" -> "Jul 2026". */
export function day(date: string | null | undefined): string | null {
  if (!date) return null;
  const [y, m, d] = date.slice(0, 10).split("-");
  if (!m) return y;
  return d ? `${MONTHS[+m - 1]} ${+d}, ${y}` : `${MONTHS[+m - 1]} ${y}`;
}
export const stamp = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : null;
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });
export const daysSince = (date: string) => Math.max(0, Math.round((Date.parse(today()) - Date.parse(date.slice(0, 10))) / 864e5));
export function roundLine(f: Company["funding"]): string | null {
  const r = f.lastRound;
  return r ? [money(r.amountUsd), r.name, day(r.date)].filter(Boolean).join(", ") : null;
}
export const ycLabel = (yc: Company["yc"]) => (yc.member === null ? "YC unknown" : yc.member ? `YC ${yc.batch ?? ""}`.trim() : "Not YC");
