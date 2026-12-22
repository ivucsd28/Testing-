import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";

export const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Writes must come from this site's own pages. */
export const sameSite = (req: Request) => {
  const origin = req.headers.get("origin");
  return origin !== null && new URL(origin).host === req.headers.get("host");
};

export async function readBody<T extends z.ZodType>(req: Request, schema: T, maxBytes = 5_000) {
  if (!sameSite(req)) return { error: fail(403, "This request came from another site.") };
  const text = await req.text();
  if (text.length > maxBytes) return { error: fail(413, "That is too much data to save.") };
  let json: unknown;
  try { json = JSON.parse(text); } catch { return { error: fail(400, "The request could not be read.") }; }
  const parsed = schema.safeParse(json);
  return parsed.success ? { data: parsed.data as z.infer<T> } : { error: fail(400, parsed.error.issues[0].message) };
}

// Slows down password guessing. Kept per server instance, on top of the slow password hash.
const attempts = new Map<string, { n: number; until: number }>();
export function tooMany(req: Request, action: string, limit: number, minutes = 15): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const id = `${action}:${ip}`;
  const now = Date.now();
  if (attempts.size > 5000) for (const [k, v] of attempts) if (v.until < now) attempts.delete(k);
  const row = attempts.get(id);
  if (!row || row.until < now) { attempts.set(id, { n: 1, until: now + minutes * 60_000 }); return false; }
  return ++row.n > limit;
}
