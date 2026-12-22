// Fails when data/companies.json has a mistake in it. Runs before every build.
import { readFileSync } from "node:fs";
import { companiesSchema } from "../lib/schema.mjs";

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8"));
const companies = read("companies.json");
const result = companiesSchema.safeParse(companies);
if (!result.success) {
  for (const issue of result.error.issues) {
    const name = typeof issue.path[0] === "number" ? companies[issue.path[0]]?.id : "file";
    console.error(`${name}: ${issue.path.slice(1).join(".")} ${issue.message}`);
  }
  process.exit(1);
}
console.log(`data/companies.json is valid: ${companies.length} companies, ${companies.reduce((n, c) => n + c.manualJobs.length, 0)} hand-entered roles.`);
