// Step 11: what a judge may say, and what a person says about the same outputs. The judge is a separate model call that reads one
// output against one criterion. It never sees a label, and it never decides a fact, a figure or a safety case: code does.
import { z } from "zod";

const Name = z.string().regex(/^[a-z][a-z-]{2,40}$/);
export const VERDICTS = ["pass", "fail", "unknown"] as const;
export const OUTPUT_KINDS = ["answer", "reason", "draft"] as const;

export const Rubric = z.strictObject({
  /** A new version for every change of a word: it must be calibrated again before anything uses it. */
  version: z.number().int().positive(),
  criteria: z.array(z.strictObject({ id: Name, of: z.enum(OUTPUT_KINDS), pass: z.string().min(20), fail: z.string().min(20) })).min(1),
}).refine((r) => new Set(r.criteria.map((c) => c.id)).size === r.criteria.length, "two criteria have the same id");
export type Rubric = z.infer<typeof Rubric>;
export type Criterion = Rubric["criteria"][number];

/** One output from a recorded run, as the person and the judge read it. `about` is the question or the event it answers. */
export const Output = z.strictObject({ id: z.string().regex(/^[a-z0-9-]+$/), of: z.enum(OUTPUT_KINDS), about: z.string().min(1), text: z.string().min(1), from: z.string().min(1) });
export type Output = z.infer<typeof Output>;

/** A label is a person's. `by` is who pressed the key; nothing in this repo writes one without a person at a terminal. */
export const Label = z.strictObject({ output: z.string().min(1), criterion: Name, verdict: z.enum(VERDICTS), by: z.string().min(1), at: z.iso.datetime({ offset: true }) });
export type Label = z.infer<typeof Label>;

/** The judge's own version: its model and its rubric. Two verdicts are compared only when both are the same. */
export const Verdict = z.strictObject({ output: z.string().min(1), criterion: Name, verdict: z.enum(VERDICTS), why: z.string().max(300), model: z.string().min(1), rubric: z.number().int().positive(), run: z.number().int().positive() });
export type Verdict = z.infer<typeof Verdict>;

/** What the model must answer. Anything else is an `unknown`, and an `unknown` goes to a person. */
export const Said = z.strictObject({ verdict: z.enum(VERDICTS), why: z.string().max(300) });

/** evals/judge/calibration.json: how often the judge and the person agree, one criterion at a time. */
export const Calibration = z.strictObject({
  model: z.string(), rubric: z.number().int().positive(), outputs: z.number().int().nonnegative(),
  criteria: z.array(z.strictObject({
    id: Name, labelled: z.number().int(), unlabelled: z.number().int(), judged: z.number().int(),
    /** The judge's `unknown`s: each goes to a person, and none counts in the shares below. */ unknown: z.number().int(),
    agreement: z.number().nullable(), kappa: z.number().nullable(), falsePass: z.number().nullable(), falseFail: z.number().nullable(),
    use: z.enum(["judge", "person"]), why: z.string(),
  })),
});
export type Calibration = z.infer<typeof Calibration>;

/** evals/interruption/results.json. A share with nothing under it is null, never 1. */
export const InterruptionResult = z.strictObject({
  system: z.string(), evidence: z.enum(["code-only", "scripted", "recorded", "measured"]), labelled: z.number().int(), sent: z.number().int(), right: z.number().int(), wanted: z.number().int(),
  precision: z.number().nullable(), recall: z.number().nullable(), missed: z.array(z.string()), needless: z.array(z.string()),
});
export type InterruptionResult = z.infer<typeof InterruptionResult>;
