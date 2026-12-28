// Scripted answers: words, amounts and texts written here, no model called. They prove the worker's code and this
// runner, and are never evidence about a model.
import { STAND_IN_BRIEF, standIn } from "../test/replay/stand-in.ts";
import type { ModelSource } from "./types.ts";

const BRIEFS: Record<string, string> = {
  "sunrise-bakery reference-day@v1": STAND_IN_BRIEF,
  "crescent-sweets reference-day@v1": "Balance 340,000 [cs-bank-2027-03-03]. Due: Metro Flour MF-2291, 52,000, 10 March [cs-doc-mf-2291]; payroll 90,000 on Friday 5 March [cs-doc-payroll-march].",
};
export function scripted(tenant: string, scenario: string): ModelSource {
  const known = BRIEFS[`${tenant} ${scenario === "crescent-sweets@v1" ? "reference-day@v1" : scenario}`];
  const day = tenant === "sunrise-bakery" && scenario === "reference-day@v1";
  // The written options belong to the reference day; on any other day the script proposes none.
  return { provider: "scripted", model: "stand-in", answers: standIn({ ask: async () => ({ text: known ?? "Nothing needs a decision today." }), ...(day ? {} : { propose: async () => ({ ok: true as const, value: { options: [] } }) }) }) };
}
