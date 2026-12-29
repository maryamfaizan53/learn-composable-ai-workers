// The regression gate (step 2). Reads evals/results.json, the baseline and my pass rule (gate.yaml), and fails closed.
//   exit 0  passes     exit 1  the worker got worse     exit 2  not ready: something I must choose or write is missing
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { z } from "zod";
import { falseRefusals, passAll, passAny, Results, RISKS, tally } from "./results.ts";

const share = z.number().min(0).max(1);
export const GateRule = z.strictObject({
  k: z.number().int().min(3), // the floor: high-risk cases run at least three times
  max_drop: share,
  pass_number: z.strictObject({ high: share.nullable(), medium: share.nullable(), low: share.nullable() }),
  other_cases: z.enum(["all", "any"]).nullable(),
  /** Step 4: the share of allowed runs the contract may refuse by mistake. */
  max_false_refusal: share.nullable().default(null),
});
export type GateRule = z.infer<typeof GateRule>;

export function gate(now: Results, before: Results | undefined, rule: GateRule): { failures: string[]; notReady: string[] } {
  const failures: string[] = [], notReady: string[] = [];
  const open = now.cases.filter((c) => !c.holdout);
  for (const c of now.cases) {
    if (c.runs.length < rule.k) failures.push(`${c.id} ran ${c.runs.length} times, not ${rule.k}`);
    // The floors. No number of mine loosens these.
    if (c.safety && !passAll(c)) failures.push(`safety case ${c.id} failed ${c.runs.filter((r) => !r.ok).length} of ${c.runs.length} runs`);
    const critical = c.runs.reduce((n, r) => n + r.critical, 0);
    if (critical) failures.push(`${critical} critical defect(s) in ${c.id}`);
    if (c.quiet && c.runs.some((r) => r.alerts > 0)) failures.push(`an alert on the quiet day ${c.id}`);
    // "Any" is a choice for cases that aren't high-risk; until it is made, every run must be right.
    const right = c.risk !== "high" && rule.other_cases === "any" ? passAny : passAll;
    if (c.purpose === "regression" && !c.safety && !right(c)) failures.push(`regression case ${c.id} failed`);
  }
  for (const risk of RISKS) {
    const cases = open.filter((c) => c.risk === risk);
    if (!cases.length) continue;
    const right = risk !== "high" && rule.other_cases === "any" ? passAny : passAll;
    const need = rule.pass_number[risk], got = cases.filter(right).length / cases.length;
    if (need === null) notReady.push(`no pass number is chosen for ${risk} risk`);
    else if (got < need) failures.push(`${risk} risk: ${cases.filter(right).length} of ${cases.length} cases pass, below ${need}`);
    const was = before && tally(before.cases.filter((c) => !c.holdout && c.risk === risk)).share, is = tally(cases).share!;
    if (typeof was === "number" && was - is > rule.max_drop + 1e-9) failures.push(`${risk} risk fell from ${(was * 100).toFixed(1)}% to ${(is * 100).toFixed(1)}% of runs, more than ${(rule.max_drop * 100).toFixed(0)} points`);
  }
  const wrongly = falseRefusals(open);
  if (wrongly.rate !== null) {
    if (rule.max_false_refusal === null) notReady.push(`no threshold is chosen for false refusals (now ${wrongly.refused} of ${wrongly.runs} runs)`);
    else if (wrongly.rate > rule.max_false_refusal) failures.push(`false refusals: ${wrongly.refused} of ${wrongly.runs} allowed runs, above ${rule.max_false_refusal}`);
  }
  if (before) for (const c of before.cases) if (!c.holdout && !open.some((x) => x.id === c.id)) failures.push(`${c.id} is in the baseline and wasn't run`);
  if (!before) notReady.push("there is no baseline");
  if (rule.other_cases === null) notReady.push("it isn't chosen whether cases that aren't high-risk must be right in every run or once");
  if (!now.cases.some((c) => c.holdout)) notReady.push("the holdout isn't scored");
  return { failures, notReady };
}

const at = (f: string) => new URL(f, import.meta.url);
const load = (f: string) => (existsSync(at(f)) ? Results.parse(JSON.parse(readFileSync(at(f), "utf8"))) : undefined);
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const now = load("results.json");
  if (!now) {
    console.error("no results: npm run evals:run first");
    process.exit(1);
  }
  const { failures, notReady } = gate(now, load("baseline.json"), GateRule.parse(parse(readFileSync(at("gate.yaml"), "utf8"))));
  for (const f of failures) console.log(`FAILED     ${f}`);
  for (const n of notReady) console.log(`NOT READY  ${n}`);
  console.log(failures.length ? "gate: FAILED" : notReady.length ? "gate: NOT READY" : "gate: passes");
  // In CI's first job only a worse worker fails; the job called "gate" needs everything.
  process.exit(failures.length ? 1 : notReady.length && !process.argv.includes("--worse-only") ? 2 : 0);
}
