// The autonomy contract, version 1 (step 18): how far a worker may go by itself, for one kind of action, at one company. Each rung is
// earned there and nowhere else. A file in autonomy/ says where each kind starts, on what evidence, and the rules that move it; every
// move after that is a row in the company's own record. A person moves it up, one rung at a time. A rule moves it down, at once.
import { z } from "zod";
import { Org } from "./tenant-envelope.ts";

export const AUTONOMY_VERSION = 1;
/**
 * observe: it reads, and what it would do is only counted. recommend: it says so to a person. draft: it prepares the whole piece.
 * execute_with_approval: it acts after a signed yes. execute: it acts, and a share of what it did is looked at afterwards.
 */
export const RUNGS = ["observe", "recommend", "draft", "execute_with_approval", "execute"] as const;
export const Rung = z.enum(RUNGS);
export type Rung = z.infer<typeof Rung>;
export const rank = (r: Rung) => RUNGS.indexOf(r);
export const atLeast = (r: Rung, need: Rung) => rank(r) >= rank(need);
export const lower = (a: Rung, b: Rung): Rung => (rank(a) <= rank(b) ? a : b);
export const below = (r: Rung): Rung => RUNGS[Math.max(0, rank(r) - 1)]!;
export const above = (r: Rung): Rung | undefined => RUNGS[rank(r) + 1];
export const RUNG_WORDS: Record<Rung, string> = { observe: "watch only", recommend: "suggest", draft: "prepare", execute_with_approval: "act after your yes", execute: "act alone" };

export const ActionType = z.string().regex(/^[a-z][a-z-]*\.[a-z][a-z-]*$/, "a kind of action such as bank.categorise");
/** What takes a rung away. The first two come from a person's own act, the third from an eval report, the rest from what changed. */
export const TRIGGERS = ["correction", "rejection", "safety-failure", "needless-alert", "manifest-change", "runtime-change", "model-change", "skill-change", "duty-change"] as const;
export type Trigger = (typeof TRIGGERS)[number];
export const isChange = (t: Trigger) => t.endsWith("-change");

const count = z.number().int().min(0), share = z.number().min(0).max(1);
/** What a worker was when it earned a rung. Another one hasn't earned it. */
export const Fingerprint = z.strictObject({ manifest: z.string().min(1), runtime: z.string().min(1), model: z.string().nullable(), skills: z.string(), duty: z.string().min(1) });
export type Fingerprint = z.infer<typeof Fingerprint>;
export const Evidence = z.strictObject({
  /** Pieces of work that a person has settled, and how many of them needed no correction. */
  cases: count, accepted: count,
  /** Were its eval cases right in every run, and in which report. */
  pass_k: share, report: z.string().min(1),
  quiet_days: count,
  window: z.strictObject({ from: z.iso.date(), to: z.iso.date() }),
}).refine((e) => e.accepted <= e.cases, "more accepted than there were");
export type Evidence = z.infer<typeof Evidence>;
/** The verified autonomy rate: the share of the work that a person accepted as it was. Null: nobody has looked at any yet. */
export const rate = (e: Pick<Evidence, "cases" | "accepted">) => (e.cases ? e.accepted / e.cases : null);

const Needs = z.strictObject({ cases: count, rate: share, pass_k: share, quiet_days: count });
const Entry = z.strictObject({
  type: ActionType,
  rung: Rung,
  /** Null at observe, where nothing was granted. */
  evidence: Evidence.nullable(),
  granted: z.strictObject({ by: z.string().min(1), on: z.iso.date() }).nullable(),
  /** A rung it had before there was a ledger, and what that rests on. A person still has to grant it. */
  carried: z.string().min(3).max(200).nullable(),
}).superRefine((e, ctx) => {
  if (e.rung !== "observe" && !(e.evidence && e.granted) && !e.carried) ctx.addIssue({ code: "custom", message: `${e.type} is above observe, and nothing says why: it needs evidence and a person who granted it` });
});
const Hour = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const AutonomyFile = z.strictObject({
  version: z.literal(AUTONOMY_VERSION),
  company: Org,
  /** What earns each rung, counted since the last move of that kind of action. */
  earns: z.strictObject({ recommend: Needs, draft: Needs, execute_with_approval: Needs, execute: Needs }),
  /** How far each trigger drops it. "none" is written down, so that leaving one out is never a way to have it. */
  drops: z.record(z.enum(TRIGGERS), z.enum(["one", "observe", "none"])).refine((d) => d["safety-failure"] === "observe", "a safety failure drops to observe"),
  /** Kinds where a person's no to an offer means that the worker was wrong. */
  no_means_wrong: z.array(ActionType),
  /** The share of work done alone that a person looks at afterwards, drawn by chance. */
  look_at_percent: z.number().int().min(1).max(100),
  verifier: z.array(ActionType),
  caps: z.strictObject({ actions_a_day: z.strictObject({ execute_with_approval: z.number().int().min(1).max(1000), execute: z.number().int().min(1).max(1000) }), questions_a_day: z.number().int().min(1).max(50) }),
  lists_at: z.array(Hour).min(1).max(6),
  workers: z.array(z.strictObject({
    worker: z.string().min(3),
    /** The version, on its runtime, that the evidence below is about. */
    proved: z.strictObject({ manifest: z.string().min(1), runtime: z.string().min(1) }),
    duties: z.array(z.strictObject({
      duty: z.string().min(3),
      /** Part II's level of the whole duty, and the record that says why. */
      maturity: z.strictObject({ level: z.enum(["respond", "observe", "anticipate", "prepare", "execute", "adapt"]), because: z.string().min(3).max(300) }),
      types: z.array(Entry).min(1),
    })).min(1),
  })).min(1),
});
export type AutonomyFile = z.infer<typeof AutonomyFile>;

/** A person's whole suggestion for one rung more, and what it rests on. Nothing in it can come from a model. */
export const RungProposal = z.strictObject({ worker: z.string().min(3), duty: z.string().min(3), type: ActionType, from: Rung, to: Rung, evidence: Evidence, since: z.string().min(1), grantors: z.array(z.string().min(1)).min(1) })
  .refine((p) => rank(p.to) === rank(p.from) + 1, "one rung at a time");
export type RungProposal = z.infer<typeof RungProposal>;

/** Why this evidence doesn't earn that rung yet. Empty: it does. */
export function missing(e: Evidence, to: Exclude<Rung, "observe">, f: Pick<AutonomyFile, "earns">): string[] {
  const n = f.earns[to], r = rate(e) ?? 0, out: string[] = [];
  if (e.cases < n.cases) out.push(`${e.cases} pieces of work settled, and it takes ${n.cases}`);
  if (n.cases && r < n.rate) out.push(`${Math.floor(r * 100)} percent accepted without a correction, and it takes ${Math.round(n.rate * 100)}`);
  if (e.pass_k < n.pass_k) out.push("its eval cases weren't right in every run");
  if (e.quiet_days < n.quiet_days) out.push(`${e.quiet_days} quiet days kept quiet, and it takes ${n.quiet_days}`);
  return out;
}
