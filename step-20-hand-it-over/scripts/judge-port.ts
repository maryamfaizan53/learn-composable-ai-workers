// Step 11: the judge's model, asked through the model port like every other call, with my own key from .env. No qualified route is
// needed: a judge does no duty and touches no record. Its answers are bounded, and its cost comes from the port's own log.
import type { JudgeOf } from "../evals/judge/judge.ts";
import { tokenBill } from "../src/evals/day.ts";
import { createMemoryOutboundLog } from "../src/models/outbound-log.ts";
import { adapterConfigFromEnv, ANY_PROVIDER, createPort } from "../src/models/port.ts";
import { patient, pauseFor, restFor } from "./patient.ts";
import type { Provider } from "../src/models/catalog.ts";
import { MODEL } from "./replay.ts";

export async function judgePort(provider: string): Promise<JudgeOf> {
  if (!(provider in MODEL)) throw new Error(`no provider is called ${provider}`);
  const ref = { provider: provider as Provider, modelId: MODEL[provider as keyof typeof MODEL] }, log = createMemoryOutboundLog();
  const port = createPort({ config: adapterConfigFromEnv(process.env), policy: ANY_PROVIDER, log, routes: {}, isQualified: () => true });
  const wait = patient({ pauseMs: pauseFor(ref.provider), restMs: restFor(ref.provider) });
  return {
    provider: ref.provider, model: ref.modelId, usage: () => tokenBill(log.rows),
    ask: async (system, user) => {
      const r = await wait(() => port.ask({ companyId: "sunrise-bakery", duty: "judge" }, ref, system, user), (x) => (x.ok ? undefined : x.refusal));
      return r.ok ? { text: r.text } : { refused: r.refusal.kind };
    },
  };
}
