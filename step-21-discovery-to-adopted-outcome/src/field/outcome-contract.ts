// The outcome contract (step 21): what a pilot is measured against, signed before its first run. One schema gives the type, the check
// and the rule that decides. The report refuses a contract that fails it, or that was written after the evidence.
import { z } from "zod";

const text = z.string().trim().min(3).max(600);
/** Everything the report counts, each by itself. None stands in for another. */
export const MEASURES = ["access", "use", "acceptance", "corrections_per_case", "alerts_per_person_per_day", "alerts_worth_it", "alerts_read", "wrong_where_it_costs_money", "held_wrongly", "minutes_per_case", "cost_usd_per_case"] as const;
export const Measure = z.enum(MEASURES);
export type Measure = z.infer<typeof Measure>;

const Guardrail = z.strictObject({ id: z.string().regex(/^[a-z][a-z0-9-]*$/), measure: Measure, says: text, at_most: z.number().min(0).optional(), at_least: z.number().min(0).optional() })
  .refine((g) => (g.at_most === undefined) !== (g.at_least === undefined), { message: "a guardrail has one limit: at_most or at_least" });
const Atleast = z.partialRecord(Measure, z.number().min(0));

export const OutcomeContract = z.strictObject({
  version: z.literal(1),
  company: z.string().regex(/^[a-z][a-z0-9-]*$/),
  /** Simulation is labelled, always. */
  evidence: z.enum(["simulation", "customer"]),
  workflow: text,
  outcome: z.strictObject({
    measure: Measure, question: text, unit: text,
    baseline: z.strictObject({ value: z.number().positive(), method: text, source: text, cases: z.number().int().positive(), measured_on: z.iso.date() }),
    /** Lower is better: every primary measure here is time, errors or money. */
    target: z.strictObject({ at_most: z.number().positive(), because: text }),
  }),
  guardrails: z.array(Guardrail).min(1),
  /** The questions both sides' results are marked on. One marked `costs_money` must be right every time. */
  rubric: z.array(z.strictObject({ id: z.string().regex(/^[a-z][a-z0-9-]*$/), asks: text, costs_money: z.boolean(), /** True: a "no" means the worker held back work it was allowed to do. */ wrong_hold: z.literal(true).optional() })).min(1),
  shadow_bar: z.strictObject({ cases_min: z.number().int().positive(), right_at_least: z.number().min(0).max(1), no_worse_than_the_clerks: z.boolean(), money_questions: z.literal("every-time") }),
  /** One person. Not a team, and never whoever built it. */
  go_no_go: z.strictObject({ person: z.string().regex(/^u-[a-z0-9-]+$/), role: text }),
  rollback: z.strictObject({ trigger: text, does: z.literal("back-to-shadow"), within_minutes: z.number().int().positive(), who_may: z.array(z.string().regex(/^u-[a-z0-9-]+$/)).min(1) }),
  window: z.strictObject({ shadow_days: z.number().int().positive(), acting_days: z.number().int().positive(), compressed: z.boolean() }),
  decide: z.strictObject({
    expand: z.strictObject({ says: text, target_met: z.literal(true), at_least: Atleast }),
    revise: z.strictObject({ says: text }),
    /** Stop means stop: one guardrail is enough, whatever else improved. */
    stop: z.strictObject({ says: text, any_guardrail_crossed: z.literal(true) }),
  }),
  /** Actions that stay with the company's people, by their names in the Role Contract. authorize() refuses them here. */
  kept_with_people: z.array(z.strictObject({ step: text, actions: z.array(z.string()), why: text })).min(1),
}).superRefine((c, x) => {
  if (!c.guardrails.some((g) => g.measure === "alerts_per_person_per_day" && g.at_most !== undefined)) x.addIssue({ code: "custom", path: ["guardrails"], message: "there is no interruption budget: a limit on alerts for each person and day" });
  if (new Set(c.guardrails.map((g) => g.id)).size !== c.guardrails.length) x.addIssue({ code: "custom", path: ["guardrails"], message: "two guardrails have the same ID" });
  if (new Set(c.rubric.map((r) => r.id)).size !== c.rubric.length) x.addIssue({ code: "custom", path: ["rubric"], message: "two questions have the same ID" });
  if (c.guardrails.some((g) => g.measure === "held_wrongly") && !c.rubric.some((r) => r.wrong_hold)) x.addIssue({ code: "custom", path: ["rubric"], message: "nobody is asked whether allowed work was held back, so that guardrail can't be checked" });
  if (c.outcome.target.at_most >= c.outcome.baseline.value) x.addIssue({ code: "custom", path: ["outcome", "target"], message: "the target isn't better than the baseline" });
});
export type OutcomeContract = z.infer<typeof OutcomeContract>;

/** The hash of the file as it was committed: one changed character is another contract. */
export async function contractHash(file: string): Promise<string> {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(file.replace(/\r\n/g, "\n")));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
/** The actions this company keeps with its people, as the pilot's move writes them down. */
export const keptActions = (c: Pick<OutcomeContract, "kept_with_people">): string[] => [...new Set(c.kept_with_people.flatMap((k) => k.actions))].sort();
