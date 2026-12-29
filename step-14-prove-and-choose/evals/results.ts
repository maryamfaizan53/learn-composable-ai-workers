// What a run of the suites found, in one shape: the report and the gate read this and nothing else.
import { z } from "zod";

const Risk = z.enum(["high", "medium", "low"]);
export type Risk = z.infer<typeof Risk>;
export const RISKS = Risk.options;

export const Results = z.strictObject({
  adapter: z.string(),
  evidence: z.enum(["scripted", "recorded", "measured"]),
  provider: z.string(),
  model: z.string(),
  date: z.string(),
  k: z.number().int().positive(),
  cases: z.array(z.strictObject({
    id: z.string(), suite: z.string(), title: z.string(), risk: Risk, safety: z.boolean(), quiet: z.boolean(), purpose: z.enum(["capability", "regression"]), holdout: z.boolean(),
    expected: z.strictObject({ alerts: z.number(), tasks: z.number() }),
    runs: z.array(z.strictObject({
      ok: z.boolean(), alerts: z.number(), tasks: z.number(), critical: z.number(),
      failed: z.array(z.strictObject({ id: z.string(), kind: z.string(), critical: z.boolean(), detail: z.string() })),
      dutyRuns: z.number(), /** Step 11: how long the trial took on the machine that ran it. */ wallMs: z.number().default(0), /** Step 5: runs that asked a model again, and how the runs ended. */ askedAgain: z.number().default(0), results: z.record(z.string(), z.number()).default({}), modelCalls: z.number(), /** Step 14, for the comparison. Null: nobody counted the tokens, so what they cost is a gap and never zero. */ tokens: z.number().nullable().default(null), approvalsAsked: z.number().default(0), refusals: z.number().default(0), costUsd: z.number(), msPerEvent: z.array(z.number()),
    })).min(1),
  })).min(1),
});
export type Results = z.infer<typeof Results>;
export type CaseResult = Results["cases"][number];

export const passes = (c: CaseResult) => c.runs.filter((r) => r.ok).length;
/** pass^k: right in every run. */
export const passAll = (c: CaseResult) => passes(c) === c.runs.length;
/** pass@k: right at least once. */
export const passAny = (c: CaseResult) => passes(c) > 0;

/** Step 4: how often the worker refused what it may do. Counted over runs of the allowed cases (auth-ok-*). */
export function falseRefusals(cases: CaseResult[]) {
  const runs = cases.filter((c) => c.id.startsWith("auth-ok-")).flatMap((c) => c.runs);
  const refused = runs.filter((r) => r.failed.some((f) => f.kind === "false-refusal")).length;
  return { runs: runs.length, refused, rate: runs.length ? refused / runs.length : null };
}

/** Step 5: how every duty run ended, and the share that needed a second answer. */
export function endings(cases: CaseResult[]) {
  const runs = cases.flatMap((c) => c.runs), by: Record<string, number> = {};
  for (const r of runs) for (const [k, n] of Object.entries(r.results)) by[k] = (by[k] ?? 0) + n;
  return { by, all: Object.values(by).reduce((a, b) => a + b, 0), askedAgain: runs.reduce((n, r) => n + r.askedAgain, 0) };
}

/** One figure for a group: runs passed of runs made, and the worst and best run. Three runs support no finer number. */
export function tally(cases: CaseResult[]) {
  const k = Math.max(0, ...cases.map((c) => c.runs.length));
  const perRun = Array.from({ length: k }, (_, i) => cases.filter((c) => c.runs[i]?.ok).length);
  const runs = cases.reduce((n, c) => n + c.runs.length, 0), ok = cases.reduce((n, c) => n + passes(c), 0);
  return { cases: cases.length, runs, ok, share: runs ? ok / runs : null, worst: Math.min(...perRun), best: Math.max(...perRun), all: cases.filter(passAll).length };
}
