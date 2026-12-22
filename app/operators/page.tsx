import type { Metadata } from "next";
import { JobsBrowser } from "@/components/JobsBrowser";
import { getBoard, toCards } from "@/lib/board";
import { FUNCTION_NAMES, LEVEL_NAMES } from "@/lib/classify.mjs";
import { stamp } from "@/lib/format";

export const metadata: Metadata = { title: "Jobs" };
export const revalidate = 21600;

export default async function OperatorsPage() {
  const board = await getBoard();
  const used = new Set(board.jobs.map((j) => j.fn));
  return (
    <>
      <div className="title"><h1>Jobs</h1><p>{board.jobs.length.toLocaleString("en-US")} open roles, read from each company&apos;s own job board {stamp(board.refreshedAt)}.</p></div>
      <JobsBrowser jobs={board.jobs} companies={toCards(board).sort((a, b) => a.name.localeCompare(b.name))} functions={FUNCTION_NAMES.filter((x) => used.has(x))} levels={LEVEL_NAMES} />
    </>
  );
}
