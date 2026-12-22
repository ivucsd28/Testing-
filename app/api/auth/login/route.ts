import { NextResponse } from "next/server";
import { accountPath, credentialsSchema, hashPassword, passwordMatches, startSession, type Account } from "@/lib/auth";
import { fail, readBody, tooMany } from "@/lib/http";
import { readDoc } from "@/lib/store";

export async function POST(req: Request) {
  const { data, error } = await readBody(req, credentialsSchema);
  const wrong = () => fail(401, "That username and password don't match.");
  if (error) return error.status === 400 ? wrong() : error;
  if (tooMany(req, "login", 20)) return fail(429, "Too many tries. Wait 15 minutes and try again.");
  const doc = await readDoc<Account>(accountPath(data.username));
  if (!doc) {
    await hashPassword(data.password); // same work either way, so timing doesn't reveal which usernames exist
    return wrong();
  }
  if (!(await passwordMatches(data.password, doc.value))) return wrong();
  await startSession(doc.value);
  return NextResponse.json({ username: doc.value.username, home: doc.value.home });
}
