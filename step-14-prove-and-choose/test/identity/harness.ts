// Step 10's test world: the reference day through the real port, with its real meter, outbound log and vault keys, and a
// scripted API in place of the provider (no key, no network). It keeps every byte the API was sent, so a test can look for
// a key in it.
import { byClass } from "../../src/models/class-policy.ts";
import { createAssistantMessageEventStream } from "@earendil-works/pi-ai/utils/event-stream";
import { z } from "zod";
import { portProposer } from "../../src/duties/bills.ts";
import { INTRODUCTION, type Introduction } from "../../src/identity/introduction.ts";
import type { EmailBinding } from "../../src/records/dsor/email-out.ts";
import { Key, providerSecret, vault } from "../../src/identity/keys.ts";
import { samplePrincipals, savePrincipal, type Principal } from "../../src/identity/principals.ts";
import { createNeonMeter, SpendingStop } from "../../src/identity/spending.ts";
import { portClassifier } from "../../src/inbox/interrupt/classify.ts";
import { createNeonOutboundLog } from "../../src/models/outbound-log.ts";
import { createPort, type ModelRef, type PortOptions } from "../../src/models/port.ts";
import type { Provider } from "../../src/models/catalog.ts";
import { createNeonRecords } from "../../src/records/ssor/business.ts";
import { checkpoint } from "../../src/switch/checkpoint.ts";
import { providerKeys } from "../../src/switch/key-refs.ts";
import { policyOf } from "../../src/switch/policy.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import type { ManagedApi } from "../runtime/managed-api.ts";
import type { DayModel } from "../replay/run.ts";
import { standIn } from "../replay/stand-in.ts";

export const SB = "sunrise-bakery";
export const CS = "crescent-sweets";
export const DOMAIN = "ledgerdesk.example";
export type Db = Awaited<ReturnType<typeof pgliteTenantDb>>;

/** The founder's own call. */
export const TEST_INTRODUCTION: Introduction = INTRODUCTION;

/** Made-up key values, built here. A leak test looks for them everywhere. */
export const CANARY = (tenant: string, service: string) => ["canary", tenant, service, "x".repeat(12)].join("-");
export function vaultEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const p of samplePrincipals(DOMAIN)) for (const [service, ref] of Object.entries(p.keyRefs)) env[ref] = CANARY(p.orgId, service);
  return env;
}

export type Answer = (system: string, user: string) => Promise<{ text?: string; error?: string }>;
const REF: Record<Provider, ModelRef> = { "groq-gateway": { provider: "groq-gateway", modelId: "openai/gpt-oss-120b" }, "workers-ai": { provider: "workers-ai", modelId: "@cf/openai/gpt-oss-120b" }, anthropic: { provider: "anthropic", modelId: "claude-opus-5-6" } };

/** The port over a scripted API. `usage` is what the "provider" says each call used. */
export function identityPort(db: Db, clock: { t: number }, answer: Answer, o: { provider?: Provider; usage?: { input: number; output: number }; routes?: PortOptions["routes"]; qualified?: PortOptions["isQualified"]; checked?: readonly string[]; env?: Record<string, unknown>; /** Step 12: each class of data goes only where the company's model policy lets it. */ classes?: boolean; /** The duties run on Claude Managed Agents: what is asked inside a run goes there. Test only: both companies allow it here, and each has a key of its own. */ claude?: ManagedApi } = {}) {
  const sent: string[] = [];
  /** Step 15: where each request that left went. */
  const to: Provider[] = [];
  const headers: string[] = [];
  const usage = o.usage ?? { input: 700, output: 150 };
  const stream = (model: any, ctx: any, options: any = {}) => {
    const out = createAssistantMessageEventStream();
    sent.push(JSON.stringify(ctx));
    to.push(model.provider);
    headers.push(JSON.stringify(options.headers ?? {}));
    const content = ctx.messages.at(-1).content;
    const plain = (c: any) => (typeof c === "string" ? c : c.map((x: any) => x.text ?? "").join(""));
    const user = plain(content);
    // Pi folds the system prompt into a leading system message.
    const first = ctx.messages.find((x: any) => x.role === "system");
    // In a run of Pi Durable (step 12) the instructions are a section of that message, inside a tag.
    const system = ctx.systemPrompt || plain(first?.content ?? "") || String(first?.sections?.instructions ?? "").replace(/^<instructions>\n?|\n?<\/instructions>$/g, "");
    void answer(system, user).then((a) => {
      const msg: any = { role: "assistant", api: model.api, provider: model.provider, model: model.id, timestamp: 0, usage: { ...usage, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } }, content: a.text === undefined ? [] : [{ type: "text", text: a.text }], stopReason: a.error ? "error" : "stop", ...(a.error ? { errorMessage: a.error } : {}) };
      out.push(a.error ? { type: "error", reason: "error", error: msg } : { type: "done", reason: "stop", message: msg });
      out.end(msg);
    });
    return out;
  };
  const meter = createNeonMeter(db, { now: () => clock.t, checked: o.checked });
  const log = createNeonOutboundLog(db);
  const env = o.env ?? vaultEnv();
  const keys = vault(env);
  const principals = new Map(samplePrincipals(DOMAIN).map((p) => [p.orgId, p]));
  const ref = REF[o.provider ?? "groq-gateway"];
  const api = { stream, streamSimple: stream } as any;
  const claude = o.claude, own = providerKeys(db, providerSecret(env)), allows = o.classes ? byClass((t) => policyOf(db, t)) : (t: string) => policyOf(db, t);
  if (claude) claude.at.brain = async (x) => { const a = await answer(x.system, x.input); return a.text === undefined ? { error: a.error ?? "no answer" } : { text: a.text }; };
  const port = createPort({
    config: (tenant) => ({ accountId: "acct", gatewayId: "gw", workersAiToken: keys.key(principals.get(tenant)!, "workers-ai"), gatewayToken: keys.key(principals.get(tenant)!, "ai-gateway") }),
    log, meter, routes: o.routes ?? { "watch-bills": claude ? REF.anthropic : ref, "classify-events": claude ? REF.anthropic : ref, "morning-brief": ref }, isQualified: o.qualified ?? (() => true),
    // Step 15: as in the deployed worker (src/switch/wire.ts): policy and keys from the record, a checkpoint on a change.
    policy: claude ? async (t, duty) => [...((await allows(t, duty)) ?? []), "anthropic"] : allows,
    keyFor: async (t, p) => (claude && p === "anthropic" ? { ok: true, ref: `KEY_${t}__ANTHROPIC`, token: new Key(`KEY_${t}__ANTHROPIC`, CANARY(t, "anthropic")) } : own(t, p)),
    beforeModel: (tag, ref) => checkpoint({ db, records: createNeonRecords(db), now: () => new Date(clock.t).toISOString() }, tag, ref),
    api: { "groq-gateway": api, "workers-ai": api },
  });
  return { port, meter, log, sent, to, headers };
}

/** The scripted stand-in's answers, as text a provider would send. */
export function standInAnswers(over: Partial<DayModel> = {}): Answer {
  const m = standIn(over);
  return async (system, user) => {
    if (system.startsWith("You sort")) {
      const r = await m.classify(system, user);
      return { text: JSON.stringify(r.ok ? r.value : {}) };
    }
    if (system.startsWith("You help")) {
      const r = await m.propose(system, user);
      return { text: JSON.stringify(r.ok ? r.value : {}) };
    }
    return { text: JSON.stringify((await m.ask("", { model_requests_per_run: 1, usd_per_day: 0 }))) };
  };
}

/** The day's model, every call through the port and its meter. */
export function portDay(port: ReturnType<typeof identityPort>["port"], tenant = SB): DayModel {
  return {
    classify: portClassifier(port, tenant),
    propose: portProposer(port, tenant),
    ask: async (asOf, _budget, about) => {
      const r = await port.structured({ companyId: tenant, duty: "morning-brief", ...(about ?? {}) }, z.object({ text: z.string() }), "Write the brief.", `As of ${asOf}`);
      if (!r.ok && r.refusal.kind === "limit") throw new SpendingStop(r.refusal.stop);
      if (!r.ok) throw new Error(r.refusal.detail);
      return r.value;
    },
  };
}

/** Changes a principal the way Ledger Desk does it: as the database owner, never as the worker. */
export async function setPrincipal(db: Db, orgId: string, over: Partial<Principal>) {
  const p = samplePrincipals(DOMAIN).find((x) => x.orgId === orgId)!;
  await savePrincipal((t, v) => db.raw.query(t, v as any[]) as any, { ...p, ...over, limits: { ...p.limits, ...(over.limits ?? {}) } });
}

/** Keeps what would have left by email. `fail` makes a send throw with that code, or after sending ("lost-answer"). */
export function mailbox(fail?: () => string | undefined) {
  const sent: Parameters<EmailBinding["send"]>[0][] = [];
  const binding: EmailBinding = {
    async send(m) {
      const f = fail?.();
      if (f && f !== "lost-answer") throw Object.assign(new Error(f), { code: f });
      sent.push(m);
      if (f) throw new Error("connection lost");
      return { messageId: `mail-${sent.length}` };
    },
  };
  return { sent, binding };
}
