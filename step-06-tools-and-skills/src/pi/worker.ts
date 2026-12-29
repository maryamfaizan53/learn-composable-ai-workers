// The first worker on Pi Durable (step 16, foundation A). Read-only: one tool, count_entries_today.
// The company comes from the signed-in session the host passes in, never from the question or the model.
import { textOf } from "../results/parse.ts";
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { AssistantEntry, createRegistry, defineExtension, Harness } from "@earendil-works/pi-durable";
import type { Entry } from "../count-entries-today.ts";
import type { Run } from "../role/gate.ts";
import { inProcess } from "../tools/in-process.ts";
import { piTool } from "./tools.ts";

export type ModelChoice = { provider: string; modelId: string };

export const INSTRUCTIONS =
  "You answer one question for a kiryana shop owner: how many entries were recorded today. " +
  "Always call count_entries_today, then reply with exactly this sentence and nothing else: " +
  "'Aaj N entries hui.' where N is the number the tool returned. " +
  "Never guess a number, never answer about another shop, and never change anything.";

export async function openWorker(opts: {
  storage: Parameters<typeof Harness.open>[0];
  models: Parameters<typeof Harness.open>[1]["models"];
  model: ModelChoice;
  /** Who asks, and for which company. */
  run: Run;
  readEntries: () => Promise<readonly Entry[]>;
  now?: () => Date;
}) {
  const context = BACKGROUND_CONTEXT;
  const registry = createRegistry();
  const e = opts.run.envelope;
  const tools = inProcess({ ctx: { companyId: e.orgId, userId: e.userId ?? e.service! }, run: opts.run, entries: { read: opts.readEntries, now: opts.now ?? (() => new Date()) } });
  registry.install(defineExtension({ name: "ledger-desk", tools: tools.map((t) => piTool(t)) }));
  const harness = await Harness.open(opts.storage, { models: opts.models, registry }, context);
  const root = await harness.root(context, { agent: { model: opts.model, instructions: INSTRUCTIONS, maxTurns: 3 } });

  return {
    harness,
    /** Ask the one question. The requestId makes a retried ask the same submission, never a second one. */
    async ask(question: string, requestId: string): Promise<string> {
      const submission = await root.submit({ type: "input", content: question, requestId }, context);
      return answerOf(await submission.wait(context));
    },
    /** Wait for a submission started before a restart. */
    async waitFor(requestId: string): Promise<string> {
      const submission = await root.submit({ type: "input", content: "", requestId }, context);
      return answerOf(await submission.wait(context));
    },
    resume: () => harness.resume(),
    usage: () => harness.usage(context),
    close: () => harness.close(context),
  };

  async function answerOf(settled: any): Promise<string> {
    if (settled.status !== "done" || settled.type !== "input") return `UNANSWERED: ${settled.reason ?? settled.status}`;
    const entry = await root.commit((tx: any) => tx.entry(AssistantEntry, settled.answer), context);
    const message = (entry?.model ?? [])[0] as { content?: { type: string; text?: string }[] } | undefined;
    return textOf(message?.content);
  }
}
