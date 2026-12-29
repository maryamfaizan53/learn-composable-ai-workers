// One model loop on Pi Durable: Pi's harness runs the turns and the tools, and every request leaves through the model port's
// registry. Pi's own retries are off, because the port decides which model is asked next.
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { AssistantEntry, createRegistry, defineExtension, Harness, MemoryStorage } from "@earendil-works/pi-durable";
import type { Answered, Models } from "../../models/turn.ts";
import type { AgentEnd, AgentRun } from "../step.ts";
import type { Limits } from "../limits.ts";
import { piTool } from "./tools.ts";

export type Storage = Parameters<typeof Harness.open>[0];
export type Wake = ReturnType<Harness["wake"]>;
export type Session = { storage: Storage; onWake?(w: Wake): void };
export type Asked = { provider: string; model: string; tokensIn: number; tokensOut: number; costUsd: number; error?: string };
const context = BACKGROUND_CONTEXT;
const say = (x: unknown): string => (x instanceof Error ? x.message : typeof x === "string" ? x : JSON.stringify(x) ?? String(x));

/** The port's registry with our hand on it: room is asked for before each call, and what it used is counted after. */
export function watched(models: Models, limits: () => Limits, options: () => Record<string, unknown>, told: (a: Asked, last: Answered) => void): Models {
  const stream = (model: any, said: any, given: any = {}) => {
    limits().before();
    const s = (models as any).streamSimple(model, said, { ...given, ...options() });
    void s.result().then((m: Answered) => {
      const u = { tokensIn: m.usage?.input ?? 0, tokensOut: m.usage?.output ?? 0, costUsd: m.usage?.cost?.total ?? 0 };
      limits().after(u);
      told({ provider: model.provider, model: model.id, ...u, ...(m.errorMessage ? { error: "model-error" } : {}) }, m);
    }, () => {});
    return s;
  };
  return new Proxy(models, { get: (t, k) => (k === "streamSimple" ? stream : typeof (t as any)[k] === "function" ? (t as any)[k].bind(t) : (t as any)[k]) });
}

export type Open = { harness: Harness; root: Awaited<ReturnType<Harness["root"]>>; limits: Limits; options: Record<string, unknown>; told: (a: Asked, last: Answered) => void; last?: Answered };
/** A harness for one question, or for a conversation that goes on. */
export async function open(a: Pick<AgentRun, "instructions" | "tools" | "models" | "model">, o: { limits: Limits; maxTurns?: number; options?: Record<string, unknown>; told: Open["told"]; session?: Session }): Promise<Open> {
  const registry = createRegistry(), at = { limits: o.limits, options: o.options ?? {}, told: o.told } as Open;
  registry.install(defineExtension({ name: "ledger-desk", tools: a.tools.map((t) => piTool(t)) }));
  const models = watched(a.models, () => at.limits, () => at.options, (x, m) => { at.last = m; at.told(x, m); });
  at.harness = await Harness.open(o.session?.storage ?? new MemoryStorage(), { models: models as never, registry, settings: { retry: { maxRetries: 0 } }, ...(o.session?.onWake ? { onWake: o.session.onWake } : {}) }, context);
  at.root = await at.harness.root(context, { agent: { model: a.model, instructions: a.instructions, ...(o.maxTurns ? { maxTurns: o.maxTurns } : {}) } });
  return at;
}

/** Asks, and waits for the answer or for the end of the run's time. */
export async function ask(at: Open, input: string, requestId: string): Promise<Omit<AgentEnd, "used">> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const submission = await at.root.submit({ type: "input", content: input, requestId }, context);
    const over = new Promise<"over">((r) => { timer = setTimeout(() => r("over"), Math.max(0, at.limits.left().ms)); });
    const settled: any = await Promise.race([submission.wait(context), over]);
    if (settled === "over") return { stoppedBy: "seconds", content: undefined };
    if (settled.status !== "done" || settled.type !== "input") {
      const error = [settled.reason, settled.detail].filter(Boolean).map(say).join(": ") || say(settled);
      return { stoppedBy: /turn/i.test(error) || /used its \d+ model calls/.test(error) ? "turns" : "error", content: undefined, error };
    }
    const entry = await at.root.commit((tx: any) => tx.entry(AssistantEntry, settled.answer), context);
    return { stoppedBy: "answered", content: ((entry?.model ?? [])[0] as { content?: unknown } | undefined)?.content };
  } catch (e) {
    return { stoppedBy: "error", content: undefined, error: say(e) };
  } finally {
    clearTimeout(timer);
  }
}
export const close = (at: Open) => at.harness.close(context).catch(() => {});
