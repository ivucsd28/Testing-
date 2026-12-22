import type { Metadata } from "next";
import { FollowingView } from "@/components/FollowingView";
import { getBoard, toCards } from "@/lib/board";

export const metadata: Metadata = { title: "Following" };
export const revalidate = 21600;

export default async function Page() {
  const board = await getBoard();
  const latest = Object.fromEntries(board.companies.map((c) => [c.id,
    board.jobs.filter((j) => j.companyId === c.id).slice(0, 3).map(({ id, title, url, postedAt }) => ({ id, title, url, postedAt }))]));
  return <><div className="title"><h1>Following</h1><p>Funding, newest roles and your own notes for the companies you follow.</p></div><FollowingView companies={toCards(board)} latest={latest} /></>;
}
