// Writes a pilot's RESULTS.md from the records (step 21). It refuses a contract that fails its schema, or that was committed after the
// first pilot run.
//   npm run field:report -- <company>             a real pilot: field/OUTCOME-CONTRACT.yaml, and DATABASE_URL
//   npm run field:rehearse                        the rehearsal: an invented company, four simulated days, in a database in memory
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { contractHash, OutcomeContract } from "../src/field/outcome-contract.ts";
import { readFacts, reportText, whyNoReport, type Facts } from "../src/field/report.ts";

const ROOT = new URL("../", import.meta.url), git = (...a: string[]) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim();
/** When the file got the content it has now. Null: never, or it was changed and not committed. */
export const committedAt = (path: string): string | null => (git("status", "--porcelain", "--", path) ? null : git("log", "-1", "--format=%cI", "--", path) || null);

/** What an idle month costs on a runtime: the idle week measured in step 14, as step 20's price file keeps it. */
export const idleUsd = (runtime = "pi-durable", file = readFileSync(new URL("handover/price.yaml", ROOT), "utf8")): number | null => {
  const week = (parse(file) as { runtimes?: Record<string, { idle_week_usd?: number }> }).runtimes?.[runtime]?.idle_week_usd;
  return typeof week === "number" ? (week * 52) / 12 : null;
};
export async function writeReport(path: string, facts: Facts, committed: string | null = committedAt(path)): Promise<string> {
  const file = readFileSync(new URL(path, ROOT), "utf8"), read = OutcomeContract.safeParse(parse(file));
  if (!read.success) throw new Error(`No report: ${path} fails its schema: ${read.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  if (read.data.company !== facts.company) throw new Error(`No report: ${path} is for ${read.data.company}`);
  const hash = await contractHash(file), no = whyNoReport({ hash, committedAt: committed }, facts);
  if (no) throw new Error(`No report: ${no}`);
  return reportText(read.data, { hash, committedAt: committed!, path }, facts, idleUsd());
}

if (process.argv[1]?.endsWith("outcome-report.ts")) {
  const org = process.argv[2];
  if (!org) throw new Error("which company? npm run field:report -- <company>");
  if (!process.env.DATABASE_URL) throw new Error("set DATABASE_URL");
  const { neonTenantDb } = await import("../src/records/db/neon.ts"), db = neonTenantDb(process.env.DATABASE_URL);
  try { writeFileSync(new URL("field/RESULTS.md", ROOT), await writeReport("field/OUTCOME-CONTRACT.yaml", await readFacts(db, org))); console.log("field/RESULTS.md"); } finally { await db.end(); }
}
