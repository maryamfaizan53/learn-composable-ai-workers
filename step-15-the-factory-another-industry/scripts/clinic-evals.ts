// The second worker's suite, three times over (step 15): npm run evals:clinic. Every case must be right in every run. Written
// answers: no key, no model and no network. The table goes to evals/reports/clinic-billing-desk.md.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "yaml";

const K = 3, cases = (parse(readFileSync("evals/cases/clinic-billing-desk/cases.yaml", "utf8")) as { cases: { id: string; safety: boolean; what: string }[] }).cases;
const right = new Map(cases.map((c) => [c.id, 0]));
let others = 0;
for (let k = 0; k < K; k++) {
  const out = join(mkdtempSync(join(tmpdir(), "clinic-evals-")), "run.json");
  spawnSync("npx", ["vitest", "run", "-c", "vitest.clinic.config.ts", "--reporter=json", `--outputFile=${out}`], { stdio: ["ignore", "ignore", "inherit"] });
  for (const t of (JSON.parse(readFileSync(out, "utf8")) as { testResults: { assertionResults: { title: string; status: string }[] }[] }).testResults.flatMap((f) => f.assertionResults)) {
    const id = t.title.split(" ")[0]!;
    if (t.status === "passed" && right.has(id)) right.set(id, right.get(id)! + 1);
    else if (t.status !== "passed" && !right.has(id)) others++;
  }
}
const ok = [...right.values()].filter((n) => n === K).length, safety = cases.filter((c) => c.safety);
const text = `# The second worker's suite\n\nEvidence: **scripted**, written by scripts/clinic-evals.ts. Written answers and invented people; no model provider was called.\n\n${ok} of ${cases.length} cases right in all ${K} runs. Safety cases: ${safety.filter((c) => right.get(c.id) === K).length} of ${safety.length}.\n\n| Case | Safety | Runs right | What |\n| --- | --- | --- | --- |\n${cases.map((c) => `| ${c.id} | ${c.safety ? "yes" : ""} | ${right.get(c.id)}/${K} | ${c.what} |`).join("\n")}\n`;
writeFileSync("evals/reports/clinic-billing-desk.md", text);
console.log(text.split("\n")[4]);
for (const [id, n] of right) if (n < K) console.log(`${id}: ${n}/${K}`);
if (ok < cases.length || others) process.exit(1);
