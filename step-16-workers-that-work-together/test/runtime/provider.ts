// Stand-in providers behind the real port: each writes down what it received before it answers.
import { z } from "zod";
import { Key } from "../../src/identity/keys.ts";
import { createMemoryOutboundLog } from "../../src/models/outbound-log.ts";
import { ANY_PROVIDER, createPort, type PolicyOf, type Provider } from "../../src/models/port.ts";
import { saying } from "../../evals/through-port.ts";

export const GROQ = { provider: "groq-gateway" as const, modelId: "openai/gpt-oss-120b" }, CF = { provider: "workers-ai" as const, modelId: "@cf/openai/gpt-oss-120b" }, CLAUDE = { provider: "anthropic" as const, modelId: "claude-opus-5-6" };
export const Answer = z.strictObject({ ok: z.literal(true) });
type Given = Parameters<typeof createPort>[0];
type Said = { text: string } | { error: string };

export function provided(o: { routes: Given["routes"]; policy?: PolicyOf; say?: Partial<Record<Provider, () => Said | Promise<Said>>>; usage?: { input: number; output: number; usd: number }; isQualified?: Given["isQualified"]; /** Step 13: Claude is reached through the runtime, not through a stand-in here. */ lent?: boolean }) {
  const received: Record<Provider, string[]> = { "workers-ai": [], "groq-gateway": [], anthropic: [] }, log = createMemoryOutboundLog();
  const api = (p: keyof typeof received) => {
    const inner = saying(o.say?.[p] ?? (() => ({ text: '{"ok":true}' })), o.usage ?? { input: 100, output: 20, usd: 0 });
    const f = (model: any, said: any, options: any) => { received[p].push(JSON.stringify([said.systemPrompt, said.messages])); return inner.stream(model, said, options); };
    return { stream: f, streamSimple: f } as any;
  };
  const port = createPort({ ...(o.lent ? { keyFor: async () => ({ ok: true as const, ref: "KEY_TEST", token: new Key("KEY_TEST", "sk-test") }) } : {}), config: { accountId: "a", workersAiToken: "t", gatewayId: "g", gatewayToken: "t" }, policy: o.policy ?? ANY_PROVIDER, log, routes: o.routes, isQualified: o.isQualified ?? (() => true), api: { "groq-gateway": api("groq-gateway"), "workers-ai": api("workers-ai"), ...(o.lent ? {} : { anthropic: api("anthropic") }) } });
  return { port, received, log, ask: (duty: string, org = "sunrise-bakery") => port.structured({ companyId: org, duty }, Answer, "system", "user") };
}
