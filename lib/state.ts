// What a person saves: jobs in the cart or tracker, and companies they follow. Shared by browser and server.
import { z } from "zod";

export const STAGES = ["cart", "applied", "interviewing", "work_trial", "offer", "success", "not_selected", "withdrawn"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABEL: Record<Stage, string> = {
  cart: "In cart", applied: "Applied", interviewing: "Interviewing", work_trial: "Work trial",
  offer: "Offer", success: "Success", not_selected: "Not selected", withdrawn: "Withdrawn",
};
export const TRACKED = STAGES.filter((s) => s !== "cart");
export const ACTIVE: Stage[] = ["applied", "interviewing", "work_trial", "offer"];

const when = z.iso.datetime();
const web = z.string().max(2000).regex(/^https?:\/\//);
const itemSchema = z.object({
  /** null means removed. The row stays so another device learns about the removal. */
  stage: z.enum(STAGES).nullable(),
  title: z.string().max(300), company: z.string().max(200), companyId: z.string().max(80),
  location: z.string().max(600).nullable(), url: web, postedAt: z.string().max(10).nullable(),
  history: z.array(z.object({ stage: z.enum(STAGES), at: when })).max(60),
  note: z.string().max(2000), nextStep: z.string().max(200), nextDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  updatedAt: when,
});
const followSchema = z.object({ on: z.boolean(), note: z.string().max(2000), updatedAt: when });
const key = z.string().max(120).regex(/^[a-z0-9-]+$/);
const capped = <T extends z.ZodType>(value: T, max: number) =>
  z.record(key, value).refine((r) => Object.keys(r).length <= max, `at most ${max} entries`);

export const stateSchema = z.object({ items: capped(itemSchema, 1000), follows: capped(followSchema, 500) });
export type SavedState = z.infer<typeof stateSchema>;
export type Item = z.infer<typeof itemSchema>;
export const emptyState = (): SavedState => ({ items: {}, follows: {} });

function newest<T extends { updatedAt: string }>(a: Record<string, T>, b: Record<string, T>): Record<string, T> {
  const out = { ...a };
  for (const [id, row] of Object.entries(b)) if (!out[id] || row.updatedAt > out[id].updatedAt) out[id] = row;
  return out;
}
/** Joins two copies row by row. The most recently changed row wins, so two devices never wipe each other. */
export const mergeState = (a: SavedState, b: SavedState): SavedState => ({
  items: newest(a.items, b.items), follows: newest(a.follows, b.follows),
});
