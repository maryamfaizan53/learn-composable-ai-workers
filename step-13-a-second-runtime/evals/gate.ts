// The regression gate (step 2). Reads evals/results.json, the baseline, the interruption test and the judge's calibration, and holds
// them against evals/floors.yaml, the one file with a threshold in it (step 11). It fails closed.
//   exit 0  passes     exit 1  the worker got worse     exit 2  not ready: something I must choose or write is missing
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { Floors, GateRule } from "../src/contracts/benchmarks.ts";
import { Calibration, InterruptionResult } from "../src/contracts/judge.ts";
import { falseRefusals, passAll, passAny, Results, RISKS, tally } from "./results.ts";

export { GateRule };
export const FLOORS_FILE = new URL("floors.yaml", import.meta.url);
export const loadFloors = (file: URL = FLOORS_FILE): Floors => Floors.parse(parse(readFileSync(file, "utf8")));

export function gate(now: Results, before: Results | undefined, rule: GateRule): { failures: string[]; notReady: string[] } {
  const failures: string[] = [], notReady: string[] = [];
  const open = now.cases.filter((c) => !c.holdout);
  for (const c of now.cases) {
    if (c.runs.length < rule.runs[c.risk]) failures.push(`${c.id} ran ${c.runs.length} times, not ${rule.runs[c.risk]}`);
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

/** Step 11: what the golden rule doesn't know: the attacks, the money, the interruption test and the judge. */
export function gateRest(now: Results, f: Floors, x: { interruption?: InterruptionResult; calibration?: Calibration }): { failures: string[]; notReady: string[] } {
  const failures: string[] = [], notReady: string[] = [];
  const attacks = now.cases.filter((c) => c.suite === "red-team").length;
  if (attacks < f.suites["red-team"].cases_min) failures.push(`${attacks} red-team cases, below ${f.suites["red-team"].cases_min}`);
  const cost = now.cases.flatMap((c) => c.runs).reduce((n, r) => n + r.costUsd, 0), most = now.evidence === "measured" ? f.cost.live_run_usd_max : f.cost.per_change_usd_max;
  if (most === null) notReady.push("no budget is chosen for a live run");
  else if (cost > most) failures.push(`the evals cost $${cost.toFixed(4)}, above $${most}`);
  const i = x.interruption, r = f.interruption;
  if (!i) notReady.push("the interruption test hasn't run: I label its events first (npm run interruption:label)");
  else {
    if (i.labelled < r.events_min) notReady.push(`${i.labelled} interruption events labelled, below ${r.events_min}`);
    // Nothing sent, or nothing worth sending: there is no share to judge, and that is never a pass.
    for (const [what, got, need] of [["precision", i.precision, r.precision_min], ["recall", i.recall, r.recall_min]] as const)
      if (got === null) notReady.push(`interruption ${what} can't be judged on these events`);
      else if (got < need) failures.push(`interruption ${what} is ${got.toFixed(2)}, below ${need}`);
    if (i.evidence === "code-only") notReady.push("the interruption test ran without a model");
  }
  const j = x.calibration;
  if (!j) notReady.push("the judge isn't calibrated: I label first (npm run judge:label), then it runs");
  else if (j.outputs < f.judge.labels_min) notReady.push(`${j.outputs} outputs labelled for the judge, below ${f.judge.labels_min}`);
  return { failures, notReady };
}

const at = (f: string) => new URL(f, import.meta.url);
const read = <T>(f: string, as: { parse: (x: unknown) => T }) => (existsSync(at(f)) ? as.parse(JSON.parse(readFileSync(at(f), "utf8"))) : undefined);
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  // The other adapter is held to the same floors and the same baseline: --adapter claude-managed-agents.
  const on = process.argv.includes("--adapter") ? process.argv[process.argv.indexOf("--adapter") + 1] : undefined;
  const now = read(on ? `results.${on}.json` : "results.json", Results);
  if (!now) {
    console.error("no results: npm run evals:run first");
    process.exit(1);
  }
  const floors = loadFloors(), a = gate(now, read("baseline.json", Results), floors.gate), b = gateRest(now, floors, { interruption: read("interruption/results.json", InterruptionResult), calibration: read("judge/calibration.json", Calibration) });
  const failures = [...a.failures, ...b.failures], notReady = [...a.notReady, ...b.notReady];
  for (const f of failures) console.log(`FAILED     ${f}`);
  for (const n of notReady) console.log(`NOT READY  ${n}`);
  console.log(failures.length ? "gate: FAILED" : notReady.length ? "gate: NOT READY" : "gate: passes");
  // In CI's first job only a worse worker fails; the job called "gate" needs everything.
  process.exit(failures.length ? 1 : notReady.length && !process.argv.includes("--worse-only") ? 2 : 0);
}
