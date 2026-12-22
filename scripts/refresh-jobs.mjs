// Reads every company's job board and saves the result in data/jobs.json.
import { readFileSync, writeFileSync } from "node:fs";
import { readAll } from "../lib/sources.mjs";

const path = (f) => new URL(`../data/${f}`, import.meta.url);
const read = (f) => JSON.parse(readFileSync(path(f), "utf8"));
const companies = read("companies.json");
const board = await readAll(companies, read("jobs.json"));

for (const c of companies) {
  const s = board.status[c.id];
  console.log(`${c.id.padEnd(24)} ${s.mode.padEnd(7)} ${String(board.jobs.filter((j) => j.companyId === c.id).length).padStart(4)} ${s.error ?? ""}`);
}
const live = companies.filter((c) => c.jobSource.type !== "manual");
if (live.length && live.every((c) => board.status[c.id].mode === "saved")) {
  console.error("No job board could be reached, so data/jobs.json was left alone. Check network access.");
  process.exit(1);
}
writeFileSync(path("jobs.json"), JSON.stringify(board, null, 1) + "\n");
console.log(`Saved ${board.jobs.length} open roles.`);
