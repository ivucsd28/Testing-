import { NextResponse } from "next/server";
import { endSession } from "@/lib/auth";
import { fail, sameSite } from "@/lib/http";

export async function POST(req: Request) {
  if (!sameSite(req)) return fail(403, "This request came from another site.");
  await endSession();
  return NextResponse.json({ ok: true });
}
