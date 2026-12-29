// Step 11: the judge reads every labelled output, once my labels are in.   npm run judge:run -- --live groq-gateway --budget 0.05
// It calls a model only through the model port, stops before the call that would start at the budget, and keeps what it has.
import { Label, Output, Verdict } from "../../src/contracts/judge.ts";
import { createTracer } from "../../src/observability/tracer.ts";
import { TRACE_NAME } from "../../src/role/job.ts";
import { loadFloors } from "../gate.ts";
import { append, readLines } from "../label.ts";
import { FILES, judgeOne, loadRubric, type JudgeOf } from "./judge.ts";

/** What has to be true before the judge may see one output. */
export function mayRun(labels: Label[], outputs: Output[], min: number): string | undefined {
  const rubric = loadRubric(), done = outputs.filter((o) => rubric.criteria.filter((c) => c.of === o.of).every((c) => labels.some((l) => l.output === o.id && l.criterion === c.id)));
  return done.length < min ? `${done.length} outputs are fully labelled, and I need ${min} before the judge runs (npm run judge:label)` : undefined;
}

export async function judgeAll(j: JudgeOf, outputs: Output[], had: Verdict[], o: { budgetUsd: number; run: number; keep: (v: Verdict) => void; onTrace?: (t: unknown) => void }): Promise<"done" | "stopped"> {
  const rubric = loadRubric(), may = new Set(loadFloors().judge.may_grade), trace = createTracer({ version: "judge", manifest: TRACE_NAME, kind: "eval", now: () => Date.now(), onEnd: (t) => o.onTrace?.(t) });
  for (const x of outputs) for (const c of rubric.criteria.filter((c) => c.of === x.of && may.has(c.id))) {
    if (had.some((v) => v.output === x.id && v.criterion === c.id && v.run === o.run && v.rubric === rubric.version && v.model === `${j.provider}:${j.model}`)) continue;
    if ((j.usage?.().costUsd ?? 0) >= o.budgetUsd) return "stopped";
    await trace.run({ org: "evals", wake: "request", userId: "judge" }, async () => o.keep(await judgeOne(j, rubric, x, c, o.run, trace)));
  }
  return "done";
}

if (process.argv[1]?.endsWith("judge/run.ts")) {
  const arg = (f: string) => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : undefined);
  const provider = arg("--live"), budget = Number(arg("--budget"));
  const outputs = readLines(FILES.outputs, (x) => Output.parse(x)), labels = readLines(FILES.labels, (x) => Label.parse(x)), not = mayRun(labels, outputs, loadFloors().judge.labels_min);
  if (not) throw new Error(not);
  if (!provider || !(budget > 0)) throw new Error("a judge's run needs --live <provider> and --budget in dollars, which I approved");
  const { judgePort } = await import("../../scripts/judge-port.ts");
  const j = await judgePort(provider), end = await judgeAll(j, outputs, readLines(FILES.verdicts, (x) => Verdict.parse(x)), { budgetUsd: budget, run: Number(arg("--run") ?? 1), keep: (v) => append(FILES.verdicts, v) });
  console.log(`${end}: $${(j.usage?.().costUsd ?? 0).toFixed(4)} spent. Next: npm run judge:calibrate`);
}
