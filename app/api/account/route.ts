import { NextResponse } from "next/server";
import { accountPath, currentAccount, endSession } from "@/lib/auth";
import { fail, sameSite } from "@/lib/http";
import { deleteDoc } from "@/lib/store";

export async function DELETE(req: Request) {
  if (!sameSite(req)) return fail(403, "This request came from another site.");
  const doc = await currentAccount();
  if (!doc) return fail(401, "Sign in first.");
  await deleteDoc(accountPath(doc.value.username));
  await endSession();
  return NextResponse.json({ ok: true });
}
