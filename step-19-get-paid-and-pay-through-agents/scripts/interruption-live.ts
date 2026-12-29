// Step 11: the classifier of a live model for the interruption test, through the model port, stopped at my budget.
import { tokenBill } from "../src/evals/day.ts";
import { createMemoryOutboundLog } from "../src/models/outbound-log.ts";
import type { System } from "../test/alerts/run.ts";
import { liveModel, MODEL } from "./replay.ts";

export async function liveSystem(provider: string, budgetUsd: number): Promise<System> {
  if (!(provider in MODEL)) throw new Error(`no provider is called ${provider}`);
  const log = createMemoryOutboundLog(), m = await liveModel(provider as keyof typeof MODEL, log);
  return { name: `${provider}:${MODEL[provider as keyof typeof MODEL]}`, evidence: "measured", propose: () => async (s, u) => {
    // A run cut short is no result, so nothing is written: the labels stay, and it can be run again.
    if (tokenBill(log.rows).costUsd >= budgetUsd) throw new Error(`stopped at the budget of $${budgetUsd}`);
    return m.classify(s, u);
  } };
}
