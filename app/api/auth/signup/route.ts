import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { accountPath, hashPassword, signupSchema, startSession, type Account } from "@/lib/auth";
import { fail, readBody, tooMany } from "@/lib/http";
import { emptyState } from "@/lib/state";
import { ConflictError, writeDoc } from "@/lib/store";

export async function POST(req: Request) {
  const { data, error } = await readBody(req, signupSchema);
  if (error) return error;
  if (tooMany(req, "signup", 10, 60)) return fail(429, "Too many new accounts from here. Try again in an hour.");
  const account: Account = {
    username: data.username, home: data.home, ...(await hashPassword(data.password)),
    sessionKey: randomBytes(12).toString("hex"), createdAt: new Date().toISOString(), state: emptyState(),
  };
  try {
    await writeDoc(accountPath(account.username), account, null);
  } catch (err) {
    if (err instanceof ConflictError) return fail(409, "That username is taken.");
    throw err;
  }
  await startSession(account);
  return NextResponse.json({ username: account.username, home: account.home });
}
