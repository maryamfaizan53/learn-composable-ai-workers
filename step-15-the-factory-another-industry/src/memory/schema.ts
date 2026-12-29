// Step 9: what a confirmed correction may be. The list is closed, and every kind can only REMOVE an option or a draft:
// there is no kind that allows, approves, pays, reorders payroll or loosens a check. So no correction, however it is
// worded, can override the payroll rule or a policy; words that need more are refused as "can't hold that".
// Step 10 of Part III: the rule and the scope are part of the memory contract now (src/contracts/memory.ts).
import type { Change, CorrectionRule, Scope } from "../contracts/memory.ts";
export { CorrectionRule, Scope } from "../contracts/memory.ts";

/** The kinds the design call allows or refuses (src/memory/rules.ts). */
export type Category = "suppliers" | "wording";
/** Paying a supplier late and asking a supplier for terms are both payment preferences about suppliers. */
export const CATEGORY: Record<CorrectionRule["kind"], Category> = { "no-late-payment": "suppliers", "no-asking-supplier": "suppliers", "no-phrase": "wording" };

/** Where it came from: the person's own words, on a surface they sign in to. There is no value for an email or a document. */
export type Provenance = { userId: string; words: string; via: "inbox" | "chat"; messageId: string; saidAt: string; taskId: string | null };

export type Replay = { cases: number; unchanged: number; removed: { taskId: string; revision: number; option: string; why: string }[]; leftWithNothing: { taskId: string; revision: number }[] };

export type Correction = {
  id: string;
  rule: CorrectionRule;
  status: "pending" | "active";
  scope: Scope | null;
  about: { invoice: string | null; supplier: string | null };
  provenance: Provenance;
  confirmedAt: string | null;
  expiresAt: string | null;
  replay: Replay | null;
  /** Step 10 of Part III: 1 until she confirms it a second time, and every yes and every end, in order. */
  version: number;
  history: Change[];
};
/** One the worker may apply: confirmed, scoped, dated. */
export type ActiveCorrection = Correction & { status: "active"; scope: Scope; confirmedAt: string; expiresAt: string };
