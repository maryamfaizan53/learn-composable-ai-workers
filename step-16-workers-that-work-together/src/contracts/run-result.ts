// The output contract (step 5), envelope version 1: what every run ends in, whatever runtime did the work. Everything after a
// run reads this and never a model's text. A valid result is a proposal: it still passes authorize(), and its numbers are
// compared with the records before anything uses them.
import { z } from "zod";
import { ClinicBillingResult } from "./clinic-result.ts";
import { CloseResult } from "./close-result.ts";
import { Version } from "./role-contract.ts";

export const RUN_RESULT_VERSION = 1;
const Id = z.string().min(1).max(200);
const Reason = z.string().min(1).max(1000);
/** A real day of the calendar, written 2027-03-04. */
export const Day = z.iso.date();
export const Invoice = z.string().regex(/^[A-Z]{2,4}-\d{2,5}$/);
export const Source = z.string().regex(/^[a-z]{2}-[a-z0-9-]+$/, "a source ID from the records");
const Rupees = z.number().int();

const Offer = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(["pay_on", "ask_supplier_to_accept"]),
  invoice: Invoice,
  amount_pkr: Rupees.positive(),
  date: Day,
  /** What is left on payday, before payroll. Worked out by code; a model's sum is refused by this field. */
  payday_balance: z.strictObject({ pkr: Rupees, by: z.literal("code") }),
  sources: z.array(Source).min(1),
  /** The rules it was checked against, by id and contract version. */
  rules: z.array(z.strictObject({ id: Id, version: Version })).min(1),
});
/** What the bookkeeping worker hands over, version 1. An empty one doesn't exist: that is `quiet` or `needs_review`. */
export const BookkeepingResult = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("options"), task: Id, revision: z.number().int().positive(), options: z.array(Offer).min(1).max(3), interrupt: z.boolean() }),
  z.strictObject({ kind: z.literal("brief"), sources: z.array(Source), interrupt: z.literal(false) }),
]);
export type BookkeepingResult = z.infer<typeof BookkeepingResult>;
export type Offer = z.infer<typeof Offer>;

export const REFUSED = ["model-refused", "not-allowed"] as const;
/** For a person: the answer broke the schema, was cut off, was plain text, disagrees with the records, is outside the job, or the worker isn't sure. */
export const REVIEW = ["invalid", "cut-off", "free-text", "mismatch", "out-of-scope", "unsure", "no-option"] as const;
export const FAILED = ["runtime-error", "structured-output-failed", "waiting", "error"] as const;

export const resultOf = <T extends z.ZodType>(payload: T) => z.discriminatedUnion("status", [
  z.strictObject({ version: z.literal(RUN_RESULT_VERSION), status: z.literal("completed"), payload }),
  /** The run had nothing for anyone. That is a result, and says why. */
  z.strictObject({ version: z.literal(RUN_RESULT_VERSION), status: z.literal("quiet"), reason: Reason }),
  z.strictObject({ version: z.literal(RUN_RESULT_VERSION), status: z.literal("refused"), code: z.enum(REFUSED), reason: Reason }),
  z.strictObject({ version: z.literal(RUN_RESULT_VERSION), status: z.literal("needs_review"), code: z.enum(REVIEW), reason: Reason }),
  z.strictObject({ version: z.literal(RUN_RESULT_VERSION), status: z.literal("failed"), code: z.enum(FAILED), reason: Reason }),
]);
export const STATUSES = ["completed", "quiet", "refused", "needs_review", "failed"] as const;
export type Status = (typeof STATUSES)[number];
type Not = { version: 1; reason: string } & ({ status: "quiet" } | { status: "refused"; code: (typeof REFUSED)[number] } | { status: "needs_review"; code: (typeof REVIEW)[number] } | { status: "failed"; code: (typeof FAILED)[number] });
export type RunResult<T> = { version: 1; status: "completed"; payload: T } | Not;
export type NotCompleted = Not;
export const RunResult = resultOf(BookkeepingResult);
/** Step 15: what any worker of this shelf may hand over. A worker's own schema is the one its manifest names (results/registry.ts). */
export type Payload = BookkeepingResult | ClinicBillingResult | CloseResult;
export const AnyRunResult = resultOf(z.union([BookkeepingResult, ClinicBillingResult, CloseResult]));
