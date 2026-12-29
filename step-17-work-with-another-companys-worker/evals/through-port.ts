// Written answers, given by a stand-in provider to the real model port inside a real run (step 12). So every case of every suite
// goes the whole way: the port's policy and qualification, the runtime's own loop, and the one parser. No network.
import { createAssistantMessageEventStream } from "@earendil-works/pi-ai/utils/event-stream";
import { portProposer } from "../src/duties/bills.ts";
import { portClassifier, type Proposer } from "../src/inbox/interrupt/classify.ts";
import { createMemoryOutboundLog, type OutboundLog } from "../src/models/outbound-log.ts";
import { ANY_PROVIDER, createPort } from "../src/models/port.ts";
import { Key } from "../src/identity/keys.ts";
import type { ManagedApi } from "../test/runtime/managed-api.ts";
import type { DayModel } from "../test/replay/run.ts";

type Said = { text: string; stop?: "length" } | { error: string };
/** Step 13: on Claude's runtime the answer comes back through a session, so its stand-in service says it, not the provider's. */
export const CLAUDE = { provider: "anthropic" as const, modelId: "claude-opus-5-6" };
const MODEL = { provider: "groq-gateway" as const, modelId: "openai/gpt-oss-120b" };

/** A provider's stream that says what it is told to, once it knows it. */
export const saying = (say: () => Said | Promise<Said>, usage = { input: 0, output: 0, usd: 0 }) => {
  const stream = (model: any) => {
    const out = createAssistantMessageEventStream(), used = { input: usage.input, output: usage.output, cacheRead: 0, cacheWrite: 0, totalTokens: usage.input + usage.output, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: usage.usd } };
    const base: any = { role: "assistant", api: model.api, provider: model.provider, model: model.id, usage: used, timestamp: 0 };
    void Promise.resolve().then(say).catch((e): Said => ({ error: e instanceof Error ? e.message : String(e) })).then((said) => {
      const msg = "error" in said ? { ...base, content: [], stopReason: "error", errorMessage: said.error } : { ...base, content: [{ type: "text", text: said.text }], stopReason: said.stop ?? "stop" };
      out.push("error" in said ? { type: "error", reason: "error", error: msg } : { type: "done", reason: msg.stopReason, message: msg });
      out.end(msg);
    });
    return out;
  };
  return { stream, streamSimple: stream } as any;
};

export const evalKey = async () => ({ ok: true as const, ref: "KEY_TEST", token: new Key("KEY_TEST", "sk-test") });
/** The port that lets this runtime ask Claude, for an eval: every rule is the real one, and the key is a made-up one. */
export const claudePort = (duty: string, log: OutboundLog) => createPort({ config: {}, policy: ANY_PROVIDER, log, routes: { [duty]: CLAUDE }, isQualified: () => true, keyFor: evalKey });

/** The day's two judgements, asked of the port. An answer that is itself a refusal stays what it was. */
export function throughPort(answers: Pick<DayModel, "classify" | "propose">, tenant: string, log: OutboundLog = createMemoryOutboundLog(), api?: ManagedApi): Pick<DayModel, "classify" | "propose"> {
  const written = new Map<string, string>();
  // Two questions can be open at once, so an answer is found by its question.
  if (api) api.at.brain = (x) => (written.has(x.input) ? { text: written.get(x.input)! } : { error: "no answer was written for this question" });
  const via = (duty: "watch-bills" | "classify-events", ask: Proposer, make: (port: ReturnType<typeof createPort>) => Proposer): Proposer => async (system, user, about) => {
    const known = await ask(system, user, about);
    if (!known.ok) return known;
    if (api) {
      written.set(user, JSON.stringify(known.value));
      return make(claudePort(duty, log))(system, user, about);
    }
    const port = createPort({ config: { accountId: "a", gatewayId: "g", gatewayToken: "t" }, policy: ANY_PROVIDER, log, routes: { [duty]: MODEL }, isQualified: () => true, api: { "groq-gateway": saying(() => ({ text: JSON.stringify(known.value) })) } });
    return make(port)(system, user, about);
  };
  return {
    classify: via("classify-events", answers.classify, (p) => portClassifier(p, tenant)),
    propose: via("watch-bills", answers.propose as Proposer, (p) => portProposer(p, tenant) as Proposer) as DayModel["propose"],
  };
}
