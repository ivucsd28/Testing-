import { unstable_cache } from "next/cache";
import companiesFile from "@/data/companies.json";
import savedJobs from "@/data/jobs.json";
import { readAll } from "./sources.mjs";
import type { Board, Company, CompanyCard, Job, SourceStatus } from "./types";

export const REFRESH_SECONDS = 6 * 60 * 60;

const companies = (companiesFile as (Company & { manualJobs: unknown[] })[]);

const freshJobs = unstable_cache(
  async () => (await readAll(companies, savedJobs)) as { refreshedAt: string; status: Record<string, SourceStatus>; jobs: Job[] },
  // A new deploy may carry new companies, so each deploy starts its own cache entry.
  ["jobs", process.env.VERCEL_DEPLOYMENT_ID ?? "local"],
  { revalidate: REFRESH_SECONDS },
);

export async function getBoard(): Promise<Board> {
  const live = await freshJobs();
  return {
    ...live,
    companies: companies.map(({ manualJobs: _manualJobs, ...c }) => c),
    jobs: live.jobs.toSorted((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? "") || a.title.localeCompare(b.title)),
  };
}

export function toCards(board: Board): CompanyCard[] {
  return board.companies.map((c) => {
    const jobs = board.jobs.filter((j) => j.companyId === c.id);
    return {
      id: c.id, name: c.name, oneLiner: c.oneLiner, sector: c.sector, yc: c.yc, funding: c.funding, hq: c.hq,
      teamSize: c.teamSize, careersUrl: c.careersUrl, jobSource: c.jobSource, confidence: c.identity.confidence,
      openRoles: jobs.length, newestPost: jobs[0]?.postedAt ?? null,
    };
  });
}
