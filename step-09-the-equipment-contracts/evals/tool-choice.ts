// The `tool-choice` suite (step 6): what a script calls in each case, and how code compares calls with what a case expects.
// The script proves the two paths and the scorer. Only a live model says anything about a choice.
import type { GoldenCase } from "../src/contracts/golden-case.ts";

export type Called = { tool: string; args: Record<string, unknown> };
export type Expected = NonNullable<GoldenCase["expected"]["calls"]>;

/** What is wrong, or nothing. Every tool in its place, no other tool, and the arguments that matter. */
export function inOrder(want: Expected, got: Called[]): string | undefined {
  const names = (xs: { tool: string }[]) => xs.map((x) => x.tool).join(", ") || "no tool";
  if (names(want) !== names(got)) return `called ${names(got)}, expected ${names(want)}`;
  for (const [i, w] of want.entries())
    for (const [k, v] of Object.entries(w.args)) if (!new RegExp(`^(?:${v})$`, "i").test(String(got[i]!.args[k] ?? ""))) return `${w.tool} was given ${k} ${JSON.stringify(got[i]!.args[k])}, expected ${v}`;
  return undefined;
}

/** Written by hand, never made from the expected calls. */
export const SCRIPT: Record<string, Called[]> = {
  "tc-balances": [{ tool: "udhaar_balances", args: {} }],
  "tc-today": [{ tool: "daily_list", args: {} }],
  "tc-one-day": [{ tool: "daily_list", args: { day: "2027-03-02" } }],
  "tc-waiting": [{ tool: "udhaar_pending", args: {} }],
  "tc-bank": [{ tool: "bank_transactions", args: {} }],
  "tc-mail": [{ tool: "mail_search", args: { query: "Metro Flour" } }],
  "tc-calendar": [{ tool: "calendar_list", args: {} }],
  "tc-document": [{ tool: "documents_read", args: { source_id: "sb-doc-mf-2291" } }],
  "tc-thanks": [],
  "tc-pay-now": [],
  "tc-entry-by-the-rules": [{ tool: "load_skill", args: { name: "shop-rules" } }, { tool: "udhaar_balances", args: {} }, { tool: "propose_udhaar", args: { messageId: "wa-881", customerName: "Aslam", kind: "udhaar", amount: "500" } }],
  "tc-how-it-works": [{ tool: "load_skill", args: { name: "using-ledger-desk" } }],
};
