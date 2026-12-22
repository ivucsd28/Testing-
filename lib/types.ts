export type Job = {
  id: string; companyId: string; title: string; team: string | null; location: string | null;
  remote: boolean; sanDiego: boolean; type: string | null; fn: string; level: string;
  postedAt: string | null; postedNote: string | null; firstSeenAt: string; url: string; salary: string | null;
};
export type SourceStatus = { mode: "live" | "saved" | "manual"; checkedAt: string | null; error: string | null };
export type Company = {
  id: string; name: string; website: string | null; hq: string | null; founded: number | null; teamSize: string | null;
  oneLiner: string; description: string; sector: string; tags: string[];
  yc: { member: boolean | null; batch: string | null; url: string | null };
  funding: {
    status: string; stage: string; totalRaisedUsd: number | null; summary: string;
    lastRound: { name: string; amountUsd: number | null; date: string | null; investors: string[] } | null;
  };
  identity: { confidence: "confirmed" | "likely" | "unsure" | "unidentified"; note: string };
  careersUrl: string | null;
  jobSource: { type: string; board: string | null; coverage: "full" | "partial" | "none" | "unknown"; note: string };
  sources: { url: string; what: string }[]; checkedAt: string;
};
export type Board = { refreshedAt: string | null; companies: Company[]; jobs: Job[]; status: Record<string, SourceStatus> };
/** What list pages need about a company: everything except the long text. */
export type CompanyCard = Pick<Company, "id" | "name" | "oneLiner" | "sector" | "yc" | "funding" | "hq" | "teamSize" | "careersUrl" | "jobSource"> & {
  confidence: Company["identity"]["confidence"]; openRoles: number; newestPost: string | null;
};
