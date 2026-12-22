// The shape of data/companies.json. scripts/check-data.mjs runs this before every build.
import { z } from "zod";
import { SOURCE_TYPES } from "./sources.mjs";

export const SECTORS = ["AI", "Developer tools", "Robotics", "Aerospace", "Hardware", "Health", "Climate", "Fintech",
  "HR and workforce", "Security", "Enterprise software", "Consumer", "Marketplace", "Other"];
export const FUNDING_STATUSES = ["Venture-backed", "Bootstrapped", "Public", "Subsidiary", "Acquired", "Grant-funded", "Undisclosed"];
export const COVERAGE = ["full", "partial", "none", "unknown"];
export const CONFIDENCE = ["confirmed", "likely", "unsure", "unidentified"];

const web = z.string().regex(/^https?:\/\//);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const partialDate = z.string().regex(/^\d{4}(-\d{2}){0,2}$/);

export const manualJobSchema = z.object({
  title: z.string().min(2), team: z.string().nullable(), location: z.string().nullable(), remote: z.boolean(),
  type: z.enum(["Full-time", "Part-time", "Internship", "Contract"]).nullable(),
  postedAt: day.nullable(), postedNote: z.string(), experience: z.string().nullable(),
  url: web, salary: z.string().nullable(), firstSeenAt: day,
}).strict();

export const companySchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), name: z.string().min(1), website: web.nullable(),
  hq: z.string().nullable(), founded: z.number().int().min(1800).nullable(), teamSize: z.string().nullable(),
  oneLiner: z.string().min(5).max(110), description: z.string(), sector: z.enum(SECTORS), tags: z.array(z.string()),
  yc: z.object({ member: z.boolean().nullable(), batch: z.string().nullable(), url: web.nullable() }).strict(),
  funding: z.object({
    status: z.enum(FUNDING_STATUSES), stage: z.string(),
    lastRound: z.object({ name: z.string(), amountUsd: z.number().positive().nullable(), date: partialDate.nullable(), investors: z.array(z.string()) }).strict().nullable(),
    totalRaisedUsd: z.number().positive().nullable(), summary: z.string(),
  }).strict(),
  identity: z.object({ confidence: z.enum(CONFIDENCE), note: z.string() }).strict(),
  careersUrl: web.nullable(),
  jobSource: z.object({ type: z.enum(SOURCE_TYPES), board: z.string().nullable(), coverage: z.enum(COVERAGE), note: z.string() }).strict()
    .refine((s) => ["manual", "amazon"].includes(s.type) || s.board, "a live job source needs a board"),
  manualJobs: z.array(manualJobSchema), sources: z.array(z.object({ url: web, what: z.string() })), checkedAt: day,
}).strict()
  .refine((c) => c.identity.confidence === "unidentified" || c.description.split(/\s+/).length >= 60, "description needs at least 60 words")
  .refine((c) => c.identity.confidence === "confirmed" || c.identity.note, "explain the match in identity.note");

export const companiesSchema = z.array(companySchema)
  .refine((list) => new Set(list.map((c) => c.id)).size === list.length, "company ids must be unique");
