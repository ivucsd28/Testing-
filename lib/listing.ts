import type { Board } from "./types";
/** Job ids that are open now, and the companies whose full list was read live, so a missing job really is gone. */
export function listing(board: Board) {
  return {
    openIds: board.jobs.map((j) => j.id),
    sureIds: board.companies.filter((c) => board.status[c.id]?.mode === "live" && c.jobSource.coverage === "full").map((c) => c.id),
  };
}
