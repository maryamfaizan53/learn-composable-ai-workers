// What a comparison of two runtimes is made of (step 14): the differences somebody labelled, the drills, and an idle week.
import { z } from "zod";

export const LABELS = ["model", "integration", "unknown"] as const;
/** One difference between the runtimes, with who said why. A label by Claude is a proposal: mine replaces it. */
export const Difference = z.strictObject({
  case: z.string().min(1), what: z.enum(["passes", "alerts", "tasks", "approvals", "refusals", "endings", "calls"]),
  label: z.enum(LABELS), by: z.string().min(1), /** One sentence, from both traces. */ why: z.string().min(20),
  /** For an integration difference: fixed in the adapter, or a limit I live with. */ then: z.enum(["fixed", "limit", "open"]),
});
export type Difference = z.infer<typeof Difference>;
export const Differences = z.strictObject({ differences: z.array(Difference) });

export const Drills = z.strictObject({ evidence: z.string(), rows: z.array(z.strictObject({ drill: z.string(), kind: z.enum(["safety", "capability"]), adapter: z.string(), held: z.boolean(), seen: z.string() })) });
export type Drills = z.infer<typeof Drills>;

/** A week in which nothing needs her, counted on one runtime. Characters, because no model counted tokens. */
export const IdleWeek = z.strictObject({
  adapter: z.string(), evidence: z.enum(["scripted", "measured"]), days: z.number().int(), dutyRuns: z.number().int(), modelCalls: z.number().int(), alerts: z.number().int(), promptChars: z.number().int(),
  /** Sessions opened at Anthropic, and any still open when the week ended. */ sessions: z.number().int(), leftOpen: z.number().int(),
});
export type IdleWeek = z.infer<typeof IdleWeek>;
