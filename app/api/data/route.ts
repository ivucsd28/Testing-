import { NextResponse } from "next/server";
import { getBoard } from "@/lib/board";

/** Every company and open role in one file, for spreadsheets, scripts and AI models. */
export const revalidate = 21600;
export async function GET() {
  return NextResponse.json(await getBoard());
}
