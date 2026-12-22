import type { Metadata } from "next";
import { TrackerView } from "@/components/TrackerView";
import { getBoard } from "@/lib/board";
import { listing } from "@/lib/listing";

export const metadata: Metadata = { title: "Applications" };
export const revalidate = 21600;

export default async function Page() {
  return <><div className="title"><h1>Applications</h1><p>Every job you&apos;ve applied to, from applied to work trial to success.</p></div><TrackerView {...listing(await getBoard())} /></>;
}
