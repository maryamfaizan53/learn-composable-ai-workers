// The first worker on the OpenAI Agents SDK (step 16, foundation B). Same tool, same rules as the Pi version.
// The SDK keeps the run in memory: there is no store to resume from after a crash (see the kill test).
import { textOf } from "../../results/parse.ts";
import { Agent, Runner, setTracingDisabled, tool, type Model } from "./model.ts";
import type { Entry } from "../../count-entries-today.ts";
import type { Run } from "../../role/gate.ts";
import { inProcess, type LocalTool } from "../../tools/in-process.ts";
import { parametersOf } from "../../tools/parameters.ts";
import { INSTRUCTIONS } from "../../channels/entry-count.ts";

setTracingDisabled(true); // no traces leave the machine

/** The SDK's shape for one tool of our list. Its strict mode wants every field required, which our schemas don't promise. */
const agentsTool = (t: LocalTool) => tool({
  name: t.name, description: t.description, strict: false,
  // Groq rejects `required: []` beside empty properties (live run, 12 Dec 2026). The schema has no `required` when nothing is.
  parameters: parametersOf(t) as any,
  execute: async (args: unknown) => (await t.execute(args)).text,
});

export function openAgentsWorker(opts: {
  model: Model | string;
  run: Run;
  readEntries: () => Promise<readonly Entry[]>;
  now?: () => Date;
}) {
  const e = opts.run.envelope;
  const tools = inProcess({ ctx: { companyId: e.orgId, userId: e.userId ?? e.service! }, run: opts.run, entries: { read: opts.readEntries, now: opts.now ?? (() => new Date()) } });
  const agent = new Agent({ name: "ledger-desk", instructions: INSTRUCTIONS, model: opts.model, tools: tools.map(agentsTool) });
  const runner = new Runner();
  let last: unknown = null;
  return {
    lastUsage: () => last,
    async ask(question: string, signal?: AbortSignal): Promise<string> {
      const result = await runner.run(agent, question, { maxTurns: 3, signal });
      const u = result.state.usage;
      last = { requests: u.requests, input: u.inputTokens, output: u.outputTokens, total: u.totalTokens };
      return textOf(result.finalOutput);
    },
  };
}
