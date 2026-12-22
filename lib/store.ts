// Accounts live in one private JSON file each: Vercel Blob when deployed, a local folder in development.
import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { BlobPreconditionFailedError, del, get, put } from "@vercel/blob";

export type Stored<T> = { value: T; etag: string };
export class ConflictError extends Error {}

const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
if (!useBlob && process.env.VERCEL && process.env.NEXT_PHASE !== "phase-production-build") {
  console.error("No Blob store is connected, so accounts cannot be saved.");
}
const local = (path: string) => join(process.cwd(), ".local-store", path);
const hash = (s: string) => createHash("sha256").update(s).digest("hex");

export async function readDoc<T>(path: string): Promise<Stored<T> | null> {
  if (useBlob) {
    // Compressed answers carry a weak version tag (W/"...") that never matches on save, so ask for a plain one.
    const res = await get(path, { access: "private", useCache: false, headers: { "accept-encoding": "identity" } });
    if (!res || res.statusCode !== 200) return null;
    return { value: (await new Response(res.stream).json()) as T, etag: res.blob.etag.replace(/^W\//, "") };
  }
  try {
    const text = await readFile(local(path), "utf8");
    return { value: JSON.parse(text) as T, etag: hash(text) };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

/** Saves only if nobody else changed the document. `etag: null` means it must not exist yet. */
export async function writeDoc(path: string, value: unknown, etag: string | null): Promise<void> {
  const text = JSON.stringify(value);
  if (useBlob) {
    try {
      await put(path, text, {
        access: "private", contentType: "application/json", addRandomSuffix: false,
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      });
    } catch (err) {
      if (err instanceof BlobPreconditionFailedError || /already exists/i.test(String(err))) throw new ConflictError();
      throw err;
    }
    return;
  }
  if (process.env.VERCEL) throw new Error("No Blob store is connected.");
  const current = await readFile(local(path), "utf8").catch(() => null);
  if (etag ? current === null || hash(current) !== etag : current !== null) throw new ConflictError();
  await mkdir(dirname(local(path)), { recursive: true });
  await writeFile(local(path), text);
}

export async function deleteDoc(path: string): Promise<void> {
  if (useBlob) await del(path);
  else await rm(local(path), { force: true });
}
