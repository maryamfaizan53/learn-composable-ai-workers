// The observability contract (step 3), version 1: what a trace may show, which traces are kept and how long, who reads
// them, and when somebody is alerted. It is data (src/observability/policy.ts) that the code reads.
import { z } from "zod";
import { Attributes, Trace } from "./trace.ts";

export const OBSERVABILITY_VERSION = 1;
/** Masked before anything is stored or sent. */
export const DATA_CLASSES = ["secret", "card", "email", "phone", "private-word"] as const;
export type DataClass = (typeof DATA_CLASSES)[number];
/** The runs a sampling rate never touches. */
export const ALWAYS_KEPT = ["error", "refusal", "safety", "eval", "interruption", "acted"] as const;
export type AlwaysKept = (typeof ALWAYS_KEPT)[number];
export const RUN_CLASSES = ["ordinary", "error", "acted"] as const;
export type RunClass = (typeof RUN_CLASSES)[number];

const names = Object.keys(Attributes.shape) as [string, ...string[]];
const days = z.number().positive();

export const Slo = z.discriminatedUnion("kind", [
  z.strictObject({ id: z.string().min(1), kind: z.literal("duty-on-time"), duty: z.string().min(1), within_minutes: z.number().int().positive(), target: z.number().gt(0).max(1) }),
  z.strictObject({ id: z.string().min(1), kind: z.literal("trace-present"), within_minutes: z.number().int().positive(), target: z.number().gt(0).max(1) }),
]);
export type Slo = z.infer<typeof Slo>;

export const Policy = z.strictObject({
  version: z.literal(OBSERVABILITY_VERSION),
  store: z.strictObject({
    name: z.enum(["cloudflare-workers-logs"]),
    /** How long the store itself keeps a line. A fact about the store, not a wish. */
    keeps_days: days,
    /** Can it delete one company's lines, or keep one kind for a shorter time? */
    deletes_by_company: z.boolean(),
    keeps_by_class: z.boolean(),
  }),
  /** Prompt and answer text. Off: no attribute may carry it, and an attribute that isn't in the trace contract is refused. */
  content: z.strictObject({ capture: z.literal(false) }),
  /** The attributes a value may be written into by something outside this repo, so each is searched. */
  searched: z.array(z.enum(names)).min(1),
  masked: z.array(z.enum(DATA_CLASSES)),
  sampling: z.strictObject({ ordinary: z.number().min(0).max(1), always: z.array(z.enum(ALWAYS_KEPT)) }),
  /** The longest a reader may look back, for each kind of run. */
  retention_days: z.strictObject({ ordinary: days, error: days, acted: days }),
  readers: z.strictObject({ company_roles: z.array(z.enum(["owner"])).min(1), operators: z.array(z.string().min(1)) }),
  slos: z.array(Slo).min(2),
}).superRefine((p, ctx) => {
  const bad = (path: string[], message: string) => ctx.addIssue({ code: "custom", path, message });
  for (const c of DATA_CLASSES) if (!p.masked.includes(c)) bad(["masked"], `${c} must be masked`);
  for (const k of ALWAYS_KEPT) if (!p.sampling.always.includes(k)) bad(["sampling", "always"], `${k} must always be kept`);
  if (new Set(p.slos.map((s) => s.id)).size !== p.slos.length) bad(["slos"], "two SLOs have the same id");
});
export type Policy = z.infer<typeof Policy>;

/** One stored line: one whole trace, so a trace is never there in half. The flat fields are what the store searches. */
export const TraceLine = z.strictObject({
  at: z.literal("trace"),
  v: z.literal(OBSERVABILITY_VERSION),
  org: z.string().min(1),
  trace_id: z.string().min(1),
  started: z.iso.datetime({ offset: true }),
  duty: z.string().nullable(),
  event: z.string().nullable(),
  case_id: z.string().nullable(),
  run_class: z.enum(RUN_CLASSES),
  kept_for: z.enum([...ALWAYS_KEPT, "sample"]),
  trace: Trace,
}).superRefine((l, ctx) => {
  if (l.trace.spans.some((s) => s.attributes["bricks.org_id"] !== l.org)) ctx.addIssue({ code: "custom", path: ["org"], message: "a line holds only its own company's spans" });
});
export type TraceLine = z.infer<typeof TraceLine>;
