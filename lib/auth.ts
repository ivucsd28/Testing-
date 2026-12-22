import "server-only";
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { z } from "zod";
import { ConflictError, readDoc, writeDoc } from "./store";
import type { SavedState } from "./state";

const COOKIE = "sic_jobs_session";
const SESSION_DAYS = 60;
const derive = promisify(scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>;

export type Account = {
  username: string; home: "operators" | "founders"; salt: string; hash: string;
  /** Part of every session, so a new account with an old name never inherits a session. */
  sessionKey: string; createdAt: string; state: SavedState;
};

export const credentialsSchema = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,30}$/, "Use 3 to 30 letters, numbers, dots, dashes or underscores."),
  password: z.string().min(10, "Use at least 10 characters.").max(200),
});
export const signupSchema = credentialsSchema.extend({ home: z.enum(["operators", "founders"]) });

export const accountPath = (username: string) => `accounts/${createHash("sha256").update(username).digest("hex")}.json`;

export async function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  return { salt, hash: (await derive(password, salt, 64)).toString("hex") };
}
export async function passwordMatches(password: string, account: Pick<Account, "salt" | "hash">) {
  const { hash } = await hashPassword(password, account.salt);
  return timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(account.hash, "hex"));
}

// The signing key is made on first use and kept in the private store, so nobody has to handle it.
let secret: Promise<string> | null = null;
const SECRET_PATH = "config/session-secret.json";
async function loadSecret(): Promise<string> {
  const found = await readDoc<{ key: string }>(SECRET_PATH);
  if (found) return found.value.key;
  const key = randomBytes(32).toString("hex");
  try {
    await writeDoc(SECRET_PATH, { key }, null);
    return key;
  } catch (err) {
    if (!(err instanceof ConflictError)) throw err;
    return (await readDoc<{ key: string }>(SECRET_PATH))!.value.key;
  }
}
function signingKey() {
  secret ??= loadSecret().catch((err) => { secret = null; throw err; });
  return secret;
}
const sign = async (body: string) => createHmac("sha256", await signingKey()).update(body).digest("base64url");

export async function startSession(account: Account) {
  const maxAge = SESSION_DAYS * 86400;
  const body = Buffer.from(JSON.stringify({ u: account.username, k: account.sessionKey, e: Date.now() + maxAge * 1000 })).toString("base64url");
  (await cookies()).set(COOKIE, `${body}.${await sign(body)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge,
  });
}
export async function endSession() { (await cookies()).delete(COOKIE); }

/** The signed-in account with the version tag needed to save it, or null. */
export async function currentAccount() {
  const [body, mac] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!body || !mac) return null;
  const good = Buffer.from(await sign(body));
  const given = Buffer.from(mac);
  if (good.length !== given.length || !timingSafeEqual(good, given)) return null;
  const { u, k, e } = JSON.parse(Buffer.from(body, "base64url").toString()) as { u: string; k: string; e: number };
  if (e < Date.now()) return null;
  const doc = await readDoc<Account>(accountPath(u));
  return doc && doc.value.sessionKey === k ? doc : null;
}
