// The first worker of all, read-only: how many entries were recorded today. It runs on any adapter of the runtime port.
// The company comes from the signed-in session the host passes in, never from the question or the model.
import type { Entry } from "../count-entries-today.ts";
import type { RuntimePort } from "../contracts/runtime-port.ts";
import type { Models } from "../models/turn.ts";
import { textOf } from "../results/parse.ts";
import type { Run } from "../role/gate.ts";
import { requestOf } from "../runtime/request.ts";
import type { Step } from "../runtime/step.ts";
import { inProcess } from "../tools/in-process.ts";

export const INSTRUCTIONS =
  "You answer one question for a kiryana shop owner: how many entries were recorded today. " +
  "Always call count_entries_today, then reply with exactly this sentence and nothing else: " +
  "'Aaj N entries hui.' where N is the number the tool returned. " +
  "Never guess a number, never answer about another shop, and never change anything.";

export function entryCount(o: { runtime: Pick<RuntimePort<Step>, "start" | "name">; models: Models; model: { provider: string; modelId: string }; run: Run; readEntries: () => Promise<readonly Entry[]>; now?: () => Date }) {
  const e = o.run.envelope;
  const agent = {
    instructions: INSTRUCTIONS, models: o.models, model: o.model, session: `count:${e.orgId}:${e.userId ?? e.service}`,
    tools: inProcess({ ctx: { companyId: e.orgId, userId: e.userId ?? e.service! }, run: o.run, entries: { read: o.readEntries, now: o.now ?? (() => new Date()) } }),
  };
  return {
    agent,
    /** The same ID asked again is the same question, so an answer cut off by a crash is waited for and not asked twice. */
    async ask(question: string, requestId: string): Promise<string> {
      const r = await o.runtime.start(requestOf({ envelope: e, event: { kind: "request", id: requestId, at: new Date().toISOString() }, limits: { turns: 3 }, adapter: o.runtime.name }), async (step) => ({ value: await step.agent({ ...agent, input: question, requestId }) }));
      return r.value.stoppedBy === "answered" ? textOf(r.value.content) : `UNANSWERED: ${r.value.error ?? r.value.stoppedBy}`;
    },
  };
}
