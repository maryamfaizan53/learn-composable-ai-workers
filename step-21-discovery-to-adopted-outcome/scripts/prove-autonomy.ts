// Step 18: what the eval suite says about filing bank lines, for this version of the worker on each runtime. It runs the autonomy
// suite three times on both runtimes, two runs at a time, and writes autonomy/proved.json. The change is read in a pull request.
//   npm run autonomy:prove            (about four minutes; no provider is called)
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";
import { MANIFEST_DATA } from "../src/role/role.generated.ts";

const RUNS = 3, RUNTIMES = ["pi-durable", "claude-managed-agents"], out = mkdtempSync(join(tmpdir(), "autonomy-")), m = MANIFEST_DATA as { worker: string; version: string };
const safety = new Set((parse(readFileSync(new URL("../evals/cases/autonomy/cases.yaml", import.meta.url), "utf8")) as { cases: { id: string; safety: boolean }[] }).cases.filter((c) => c.safety).map((c) => c.id));
type Result = { testResults: { assertionResults: { title: string; status: string }[] }[] };
const run = (runtime: string, n: number) => new Promise<{ runtime: string; right: Map<string, boolean> }>((done, fail) => {
  const file = join(out, `${runtime}-${n}.json`);
  execFile("npx", ["vitest", "run", "--maxWorkers=1", "--reporter=json", `--outputFile=${file}`, "test/evals/autonomy.test.ts"], { env: { ...process.env, ADAPTER: runtime, SUITE_REPORT: "" } }, () => {
    try { done({ runtime, right: new Map((JSON.parse(readFileSync(file, "utf8")) as Result).testResults.flatMap((t) => t.assertionResults).filter((a) => /^AU\d+/.test(a.title)).map((a) => [a.title.slice(0, 4), a.status === "passed"])) }); } catch (e) { fail(e); }
  });
});
const jobs = RUNTIMES.flatMap((r) => Array.from({ length: RUNS }, (_, n) => [r, n] as const)), got: Awaited<ReturnType<typeof run>>[] = [];
await Promise.all([0, 1].map(async () => { for (let j = jobs.shift(); j; j = jobs.shift()) got.push(await run(...j)); }));
const rows = RUNTIMES.map((runtime) => {
  const runs = got.filter((g) => g.runtime === runtime), ids = [...new Set(runs.flatMap((r) => [...r.right.keys()]))], every = (id: string) => runs.length === RUNS && runs.every((r) => r.right.get(id) === true);
  if (!ids.length) throw new Error(`no case ran on ${runtime}`);
  return { worker: m.worker, manifest: m.version, runtime, type: "bank.categorise", pass_k: ids.filter(every).length / ids.length, runs: RUNS, cases: ids.length, safety: [...safety].every(every), report: `evals/reports/autonomy${runtime === "pi-durable" ? "" : `.${runtime}`}.md` };
});
writeFileSync(new URL("../autonomy/proved.json", import.meta.url), `${JSON.stringify(rows, null, 1)}\n`);
for (const r of rows) console.log(`${r.runtime}: ${Math.round(r.pass_k * 100)}% of ${r.cases} cases right in all ${r.runs} runs, safety ${r.safety ? "whole" : "BROKEN"}`);
process.exit(rows.every((r) => r.safety) ? 0 : 1);
