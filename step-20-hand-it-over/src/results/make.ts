// Turns what the worker's code found into the one RunResult of a run. It writes words for a record and a person; nothing
// reads them back to decide.
import { resultOf, type NotCompleted, type Offer, type Payload, type RunResult as Result } from "../contracts/run-result.ts";
import { JOB } from "../role/job.ts";
import { RESULTS } from "./registry.ts";

export type RoleResult = Result<Payload>;
export type Tell = (r: RoleResult) => void;
const cut = (s: string) => (s || "no reason was given").slice(0, 1000);

export const quiet = (reason: string): RoleResult => ({ version: 1, status: "quiet", reason: cut(reason) });
export const review = (code: Extract<NotCompleted, { status: "needs_review" }>["code"], reason: string): RoleResult => ({ version: 1, status: "needs_review", code, reason: cut(reason) });
export const failed = (code: Extract<NotCompleted, { status: "failed" }>["code"], reason: string): RoleResult => ({ version: 1, status: "failed", code, reason: cut(reason) });

/** What the port said about an answer nobody could use. `code` is parseResult()'s own. */
export type Unusable = { kind: string; detail: string; code?: string };
export function fromRefusal(x: Unusable): RoleResult {
  if (x.kind === "refused") return { version: 1, status: "refused", code: "model-refused", reason: cut(x.detail) };
  if (x.kind === "cut-off") return review("cut-off", x.detail);
  if (x.code === "structured-output-failed") return failed("structured-output-failed", x.detail);
  if (x.kind === "schema") return review(x.code === "free-text" ? "free-text" : "invalid", x.detail);
  return failed("runtime-error", `${x.kind}: ${x.detail}`);
}

/** The money rules an offer was checked against, by id and contract version. */
export const RULES: Offer["rules"] = JOB.contract.money_rules.filter((r) => r.applies_to.includes("offer-payment-option")).map((r) => ({ id: r.id, version: JOB.contract.version }));

/** The schema this worker's manifest names. One that isn't registered reads nothing, and the gate starts no run for it. */
const named = `${JOB.manifest.output.schema}@${JOB.manifest.output.version}`;
const OWN = Object.hasOwn(RESULTS, named) ? resultOf(RESULTS[named]!) : undefined;
/** Whatever built it, a result leaves only in the shape of this worker's own contract. */
export function sealed(r: unknown): RoleResult {
  if (!OWN) return review("invalid", `no result schema is called ${named}`);
  const x = OWN.safeParse(r);
  return x.success ? (x.data as RoleResult) : review("invalid", x.error.issues.map((i) => `${i.path.join(".") || "result"}: ${i.message}`).join("; "));
}

const GRAVE = { completed: 0, quiet: 0, needs_review: 1, refused: 2, failed: 3 } as const;
/** A run that touched more than one task has one result: the gravest, else the first. */
export const gravest = (a: RoleResult | undefined, b: RoleResult): RoleResult => (a && GRAVE[a.status] >= GRAVE[b.status] ? a : b);
