import { NextResponse } from "next/server";
import { accountPath, currentAccount } from "@/lib/auth";
import { fail, readBody } from "@/lib/http";
import { mergeState, stateSchema } from "@/lib/state";
import { ConflictError, writeDoc } from "@/lib/store";

export async function GET() {
  const doc = await currentAccount();
  if (!doc) return NextResponse.json({ account: null });
  const { username, home, state } = doc.value;
  return NextResponse.json({ account: { username, home }, state });
}

export async function PUT(req: Request) {
  const { data, error } = await readBody(req, stateSchema, 2_000_000);
  if (error) return error;
  for (let attempt = 0; attempt < 4; attempt++) {
    const doc = await currentAccount();
    if (!doc) return fail(401, "Sign in again to save your changes.");
    const merged = stateSchema.safeParse(mergeState(doc.value.state, data));
    if (!merged.success) return fail(413, "This account has reached its limit of saved jobs.");
    try {
      await writeDoc(accountPath(doc.value.username), { ...doc.value, state: merged.data }, doc.etag);
      return NextResponse.json({ state: merged.data });
    } catch (err) {
      if (!(err instanceof ConflictError)) throw err; // another device saved first: read again and merge
    }
  }
  return fail(409, "Your changes are still saving from another device. They will be sent again.");
}
