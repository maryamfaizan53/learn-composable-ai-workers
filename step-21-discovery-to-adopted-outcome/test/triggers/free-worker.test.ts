// The free trial (cloudflare.config.ts, --mode free), tried here before it is deployed: the deployed worker's own queue and Cron code and
// the real sources Worker, joined by a stand-in network. The database is Postgres in memory and the model's answers are
// written here, so this proves the wiring, the clock and the stop. It says nothing about a provider or about Cloudflare.
import { TraceLine } from "../../src/contracts/observability.ts";
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { TenantDb } from "../../src/records/db/types.ts";
import type { Envelope } from "../../src/intake/envelope.ts";

let db: TenantDb;
vi.mock("../../src/records/db/neon.ts", () => ({ neonTenantDb: () => ({ withTenant: db.withTenant, end: async () => {}, pool: undefined }) }));

// The stand-in partner's key, as npm run free:partner puts it into the partner file. Both ways of running the worker get it.
const { pinnedFile } = vi.hoisted(() => ({ pinnedFile: { FILES: [] as unknown[] } }));
vi.mock("../../src/partners/files.generated.ts", async (original) => {
  const { FILES } = structuredClone({ FILES: ((await original()) as { FILES: unknown[] }).FILES }) as { FILES: { company: string; partners: { card: { signed_by: unknown[] } }[] }[] };
  const { createECDH, createHmac } = await import("node:crypto"), e = createECDH("prime256v1"), of = (l: string) => createHmac("sha256", "made-up").update(`step-21-free/${l}`).digest("hex");
  e.setPrivateKey(Buffer.from(of("metro-flour-card"), "hex"));
  const k = e.getPublicKey(), t = (b: Buffer) => b.toString("base64url");
  for (const f of FILES) if (f.company === "sunrise-bakery") for (const x of f.partners) x.card.signed_by = [{ kid: `metro-flour-${of("metro-flour-kid").slice(0, 8)}`, jwk: { kty: "EC", crv: "P-256", x: t(k.subarray(1, 33)), y: t(k.subarray(33, 65)) } }];
  pinnedFile.FILES = FILES;
  return { FILES };
});

import sources from "../../sources/src/index.ts";
import { memoryStore, serve } from "../../partner/src/agent.ts";
import { PARTNERS, partnerOf } from "../../src/partners/company-file.ts";
import { memoryStore as providerStore, serve as provide, sign as providerSign, type Provider } from "../../provider/src/engine.ts";
import { COMMERCE } from "../../src/commerce/company-file.ts";
import { providerClient } from "../../src/commerce/provider.ts";
import { compare } from "../../src/commerce/reconcile.ts";
import { eventsTx } from "../../src/commerce/store.ts";
import { createNeonExchanges } from "../../src/records/ssor/partners.ts";
import { derive, modeConfig, signingKey, providerCommands, requestLine, seedTrial, textsOf, trialConfig, trialDatabase, trialSecrets } from "../../scripts/free-worker.ts";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import { switchEveryoneOff } from "../../src/identity/principals.ts";
import { correctionsFor, endedFor } from "../../src/memory/corrections.ts";
import { createNeonCorrectionStore } from "../../src/memory/store.ts";
import { createNeonOutboundLog } from "../../src/models/outbound-log.ts";
import { createNeonRecords } from "../../src/records/ssor/business.ts";
import { setRoute } from "../../src/switch/routes.ts";
import { sampleProviders, saveProviders } from "../../src/switch/seed.ts";
import { clockOf } from "../../src/wake/made-up-day.ts";
import { handoffAnswers as answers, partnerQuestions, queue, tick, type ReadCorrections } from "../../src/wake/worker-entry.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { standIn } from "../replay/stand-in.ts";
import { bundled, bundledWorker } from "./bundled.ts";
import { createNeonHandoffs } from "../../src/records/ssor/handoffs.ts";

const free = await modeConfig("free");
const sourcesConfig = await modeConfig("sources"), closeConfig = await modeConfig("free-close");
const isQueue = (x: unknown) => { const q = x as { type?: string; name?: string }; return q.type?.startsWith("queue") ? [q.name] : []; };
const SHOP = "sunrise-bakery";
const address = (host: string, name: string, password = "made-up") => `postgresql://owner:${password}@${host}.c-5.ap-southeast-1.aws.neon.tech/${name}?sslmode=require`;
const DATABASE = address("ep-new-branch-a1b2c3-pooler", "bricks_step_21");
const KEYS = { accountId: "account", workersAiToken: "ai-token", gateway: { id: "gateway", token: "gateway-token" } };
const secrets = trialSecrets(DATABASE, KEYS, textsOf(free).BETTER_AUTH_URL);
it("the stand-in's key in the partner file is the one its Worker signs with", () => expect(partnerOf(PARTNERS, SHOP, "metro-flour")!.card.signed_by).toEqual([signingKey(DATABASE, "metro-flour").pub]));
const vars = textsOf(free);
const corrections: ReadCorrections = (d, duties, tenant, duty) => correctionsFor(createNeonCorrectionStore(d), duties, tenant, duty);

let asked: string[], held: { body: unknown; attempts: number }[], providerDown: boolean;
type Line = { body: unknown; attempts: number }[];
let toClose: Line, toWorker: Line, questions: Line, partnerStore: ReturnType<typeof memoryStore>, moneyStore: ReturnType<typeof providerStore>, hooked: number[];
const NOW = () => Date.parse("2027-03-03T08:34:00+05:00"); // the provider's clock, as free:check sets it
const handoffQueues = { CLOSE_HANDOFFS: { send: async (body: unknown) => { toClose.push({ body: structuredClone(body), attempts: 1 }); } }, WORKER_HANDOFFS: { send: async (body: unknown) => { toWorker.push({ body: structuredClone(body), attempts: 1 }); } } };
const env = (time: string) => ({ ...vars, ...secrets.worker, ...handoffQueues, PARTNER_EVENTS: { send: async (body: unknown) => { questions.push({ body: structuredClone(body), attempts: 1 }); } }, MADE_UP_CLOCK: JSON.stringify({ real: new Date().toISOString(), shown: `2027-03-03T${time}:00+05:00` }) }) as never;

/** The sources Worker's own code, with a queue that keeps what it is given. */
const sourcesEnv = () => ({ ...secrets.sources, EVENTS: { sendBatch: async (ms: { body: Envelope }[]) => { for (const m of ms) held.push({ body: structuredClone(m.body), attempts: 1 }); } } }) as never;
/** A streamed answer in the provider's own format. */
const answer = (text: string) => new Response([{ choices: [{ index: 0, delta: { role: "assistant", content: text }, finish_reason: null }] }, { choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 700, completion_tokens: 150, total_tokens: 850 } }]
  .map((c) => `data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: "openai/gpt-oss-120b", ...c })}\n\n`).join("") + "data: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } });

type Batch = Parameters<typeof queue>[0];
type Front = { fetch(req: Request, env: unknown, ctx: unknown): Promise<Response> };
let front: Front, tickNow: (env: unknown) => Promise<unknown>;
type Close = { queue(batch: unknown, env: unknown): Promise<void> };
let close: Close, closeDuty: typeof import("../../scripts/free-close.ts");
let run: { queue(batch: Batch, env: never): Promise<unknown>; wake(env: never): Promise<unknown> };
const fromSource: typeof run = {
  queue: (batch, e) => queue(batch, e, corrections),
  wake: (e) => tick(Date.now(), e, corrections, (d, duties, tenant, duty) => endedFor(createNeonCorrectionStore(d), duties, tenant, duty)),
};
const fromBundle = async (): Promise<typeof run> => {
  const w = await bundledWorker(() => db), ctx = { waitUntil() {} };
  return { queue: (batch, e) => w.queue(batch as never, e, ctx), wake: (e) => w.scheduled({ cron: "*/15 * * * *", scheduledTime: Date.now() }, e, ctx) };
};

describe.each([["file by file", async () => fromSource], ["joined into one file, as deployed", fromBundle]] as const)("over the stand-in network, %s", (_name, worker) => {
beforeAll(async () => {
  run = await worker();
  (globalThis as { __partnerFiles?: unknown }).__partnerFiles = pinnedFile.FILES;
  const deployed = (await bundled(() => db, "src/worker/index.ts")) as { default: Front; TickNow: new () => { env: unknown; run(e: unknown, step: unknown): Promise<unknown> } };
  front = deployed.default;
  tickNow = (e) => Object.assign(new deployed.TickNow(), { env: e }).run({}, { do: (_n: string, _o: unknown, f: () => Promise<unknown>) => f() });
  close = ((await bundled(() => db, "src/close/worker.ts", "close-worker")) as { default: Close }).default;
  closeDuty = (await bundled(() => db, "scripts/free-close.ts", "close-worker")) as typeof closeDuty;
});
beforeEach(async () => {
  const pg = await pgliteTenantDb({ empty: true });
  db = pg;
  asked = []; held = []; toClose = []; toWorker = []; questions = []; partnerStore = memoryStore(); moneyStore = providerStore(); hooked = []; providerDown = false;
  const q = (t: string, v?: unknown[]) => pg.raw.query(t, v as unknown[]) as never, at = "2027-03-01T09:00:00+05:00";
  await seedTrial(q, createNeonDutyStore(pg), createNeonRecords(pg));
  await closeDuty.seedCloseDuty(createNeonDutyStore(pg));
  // What scripts/providers.ts does with the commands the helper gives it.
  for (const p of sampleProviders()) await saveProviders(q, p, at);
  for (const c of providerCommands(true).slice(1)) await setRoute(q, c[1], c[3], c[5].split(",").map((x) => ({ provider: x.slice(0, x.indexOf(":")), modelId: x.slice(x.indexOf(":") + 1) })), at);
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const req = new Request(input, init), host = new URL(req.url).host;
    if (host.startsWith("bricks-step-21-sources.")) { req.headers.set("host", host); return sources.fetch(req, sourcesEnv()); } // a real network adds the host
    if (host === new URL(partnerOf(PARTNERS, SHOP, "metro-flour")!.card.url).host) return serve({ url: new URL(req.url).origin, cardKey: JSON.parse(secrets.partner.PARTNER_CARD_KEY), keys: JSON.parse(secrets.partner.CUSTOMER_KEYS), store: partnerStore }, req);
    if (host === new URL(COMMERCE.get(SHOP)!.provider.api).host) {
      const accounts = JSON.parse(secrets.provider.ACCOUNTS) as Provider["accounts"];
      return provide(req, { store: moneyStore, accounts, now: NOW, send: async (a, e) => { const body = JSON.stringify(e), to = accounts[a]!; hooked.push((await front.fetch(new Request(to.url, { method: "POST", headers: { "provider-signature": await providerSign(to.hook, body, NOW()) }, body }), env("08:34"), { waitUntil() {} })).status); } });
    }
    if (host !== "gateway.ai.cloudflare.com" && host !== "api.cloudflare.com") throw new Error(`nothing here may call ${host}`);
    asked.push(host);
    if (providerDown) return new Response("{}", { status: 503 });
    const body = (await req.json()) as { messages: { role: string; content: string | { text?: string }[] }[] };
    const text = (role: string) => body.messages.filter((m) => m.role === role).map((m) => (typeof m.content === "string" ? m.content : m.content.map((c) => c.text ?? "").join(""))).join("\n");
    const system = text("system") + text("developer"), user = text("user"), model = standIn();
    const r = await (/You sort a small business owner's/.test(system) ? model.classify(system, user) : model.propose(system, user));
    return answer(JSON.stringify((r as { value: unknown }).value));
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** What free:check does: the mail of a window goes on the queue through the sources Worker's own door. */
async function send(from: string, to: string) {
  const r = await fetch(`${vars.SOURCES_URL.replace(/\/mcp$/, "/replay")}?${new URLSearchParams({ from: `2027-03-03T${from}:00+05:00`, to: `2027-03-03T${to}:00+05:00` })}`, { method: "POST", headers: { authorization: `Bearer ${derive(DATABASE, "sources-token")}` } });
  return r.status === 200 ? ((await r.json()) as { sent: number }).sent : r.status;
}
/** Cloudflare hands the worker what waits on the queue, once. */
async function deliver(time: string) {
  const back: typeof held = [], batch = held;
  held = [];
  await run.queue({ messages: batch.map((m, i) => ({ id: `m${i}`, body: m.body, attempts: m.attempts, ack() {}, retry() { back.push({ body: m.body, attempts: m.attempts + 1 }); } })) } as Batch, env(time));
  held.push(...back);
}
/** The same for the two handoff queues. The close Worker gets its own config and its one secret, and nothing of the bills worker's. */
async function handoffs(time: string) {
  const batch = (queue: string, line: Line) => ({ queue, messages: line.splice(0).map((m, i) => ({ id: `h${i}`, body: m.body, attempts: 1, ack() {}, retry() { throw new Error(`a message on ${queue} was put back`); } })) });
  await close.queue(batch("bricks-step-21-close-handoffs", toClose), { ...textsOf(closeConfig), ...secrets.close, ...handoffQueues, MADE_UP_CLOCK: (env(time) as { MADE_UP_CLOCK: string }).MADE_UP_CLOCK });
  await answers(batch("bricks-step-21-worker-handoffs", toWorker) as never, env(time), corrections);
}
const wake = (time: string) => run.wake(env(time));

/** The console lines that are traces: what Cloudflare's own logs would keep. */
const traces = () => vi.mocked(console.log).mock.calls.flatMap(([l]) => { try { const x = TraceLine.safeParse(JSON.parse(String(l))); return x.success ? [x.data] : []; } catch { return []; } });

it("every run leaves its trace in the logs, linked to the task, with the model and its cost and none of the words", async () => {
  await send("08:00", "08:01");
  const waiting = held.map((h) => structuredClone(h));
  await deliver("08:00");
  held = waiting;
  await deliver("08:01"); // the same event again
  const [first, copy] = traces();
  expect(first).toMatchObject({ org: SHOP, duty: "watch-bills", event: "sb-mail-metro-flour-terms", kept_for: "interruption" });
  expect(copy).toMatchObject({ case_id: first.case_id });
  expect(first.case_id).toBeTruthy();
  expect(copy.trace.spans).toHaveLength(1);
  const chats = first.trace.spans.filter((s) => s.attributes["gen_ai.operation.name"] === "chat");
  expect(chats.length).toBeGreaterThan(1);
  expect(chats[0].attributes).toMatchObject({ "gen_ai.provider.name": "workers-ai", "bricks.org_id": SHOP });
  expect(first.trace.spans.some((s) => s.name === "execute_tool bank_transactions")).toBe(true);
  expect(JSON.stringify(traces())).not.toMatch(/84,?000|210,?000|Haroon|@(?!cf\/)/i);
});

it("the morning: the bill reaches her inbox, a copy does nothing, the oven repair changes it, and the stop holds", async () => {
  const records = createNeonRecords(db);
  expect(await send("08:00", "08:01")).toBe(1);
  await deliver("08:00");
  const [task] = await records.openTasks(SHOP);
  expect(task.currentRevision).toBe(1);
  expect(task.title).toMatch(/Metro Flour/);
  const first = asked.length;
  expect(first).toBeGreaterThan(0);
  const rows = await createNeonOutboundLog(db).list(SHOP);
  expect(new Set(rows.filter((r) => r.status === "ok").map((r) => r.provider))).toEqual(new Set(["workers-ai"]));

  await send("08:00", "08:01");
  await deliver("08:01");
  expect(asked.length).toBe(first);
  expect((await records.openTasks(SHOP)).length).toBe(1);

  expect(await send("08:30", "08:31")).toBe(1);
  await deliver("08:30");
  expect((await records.openTasks(SHOP))[0].currentRevision).toBe(2);
  expect(held).toEqual([]);
  expect(asked.length).toBe(3); // the bill is sorted and worked out, the bank row only worked out: the free limits need room for this

  // Step 16: what the oven repair changed went to the close worker, a second Worker, and its answer came back.
  expect(toClose).toHaveLength(1);
  await handoffs("08:31");
  const record = createNeonHandoffs(db), task2 = (await records.openTasks(SHOP))[0];
  expect((await record.ofTask(SHOP, task2.id)).map((h) => h.status)).toEqual(["done"]);
  expect(await record.closeItems(SHOP, "2027-02")).toMatchObject([{ taskId: task2.id, revision: 2 }]);
  expect(asked.length).toBe(3); // the close worker asks no model

  // Step 17: the stand-in partner asks about its own bill and about another's, and one tick later the worker asks it for a day.
  const a2a = async (key: string, method: string, params: unknown) => {
    const r = await front.fetch(new Request(`${vars.BETTER_AUTH_URL}/a2a`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}`, "a2a-version": "1.0" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }), env("08:32"), { waitUntil() {} });
    return { status: r.status, body: (await r.json()) as any };
  };
  const question = (invoice: string) => ({ message: { messageId: crypto.randomUUID(), role: "ROLE_USER", parts: [{ data: { skill: "invoice-payment-status", invoice } }] }, configuration: { returnImmediately: true } });
  expect((await a2a(derive(DATABASE, "nobody"), "SendMessage", question("MF-2291"))).status).toBe(401);
  const states = [];
  for (const invoice of ["MF-2291", "GP-0412"]) {
    const id = (await a2a(derive(DATABASE, "partner-in"), "SendMessage", question(invoice))).body.result.task.id;
    await partnerQuestions({ queue: "bricks-step-21-partner-events", messages: questions.splice(0).map((m, i) => ({ id: `q${i}`, body: m.body, attempts: 1, ack() {}, retry() { throw new Error("a question was put back"); } })) } as never, env("08:32"), corrections);
    const t = (await a2a(derive(DATABASE, "partner-in"), "GetTask", { id })).body.result;
    states.push([t.status.state, t.artifacts?.[0]?.parts[0].data?.invoice]);
  }
  expect(states).toEqual([["TASK_STATE_COMPLETED", "MF-2291"], ["TASK_STATE_REJECTED", undefined]]);
  await tickNow(env("08:33"));
  expect((await createNeonExchanges(db).ofTask(SHOP, task2.id)).filter((x) => x.direction === "out").map((x) => x.state)).toEqual(["agreed"]);
  expect(partnerStore.tasks).toHaveLength(1);
  expect(asked.length).toBe(3); // no model took part
  // Step 19: the buying agent sees the invoice of the accepted close. The pay switch is off, so its payment is refused, and a movement
  // nobody here asked for changes nothing and is told.
  const c = COMMERCE.get(SHOP)!, buyer = async (key: string, method: string, path: string, body?: unknown) => {
    const x = await front.fetch(new Request(`${vars.BETTER_AUTH_URL}${path}`, { method, headers: { authorization: `Bearer ${key}`, "api-version": c.earns.protocol.version, ...(body ? { "content-type": "application/json", "idempotency-key": crypto.randomUUID() } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), env("08:34"), { waitUntil() {} });
    return { status: x.status, body: (await x.json()) as any };
  };
  const mine = derive(DATABASE, "buyer"), api = providerClient({ api: c.provider.api, key: () => `sk_test_${derive(DATABASE, "provider")}` });
  expect((await buyer(derive(DATABASE, "nobody"), "GET", "/checkout_invoices")).status).toBe(401);
  expect((await buyer(mine, "GET", "/checkout_invoices")).body.invoices).toMatchObject([{ id: "LD-202701", amount: 1_470_000 }]);
  const session = await buyer(mine, "POST", "/checkout_sessions", { line_items: [{ id: "LD-202701" }], currency: "pkr", capabilities: {} });
  expect(session.status).toBe(201);
  const pay = { payment_data: { handler_id: "ledger_desk_test_token", instrument: { type: "test_token", credential: { type: "spt", token: moneyStore.grant(c.provider.account, 100_000) } } } };
  expect((await buyer(mine, "POST", `/checkout_sessions/${session.body.id}/complete`, pay)).status).toBeGreaterThanOrEqual(400);
  expect(await api.list("2027-03-03T00:00:00+05:00", "2027-03-03T09:00:00+05:00")).toEqual([]);
  const odd = await fetch(`${c.provider.api}/v1/payments`, { method: "POST", headers: { authorization: `Bearer sk_test_${derive(DATABASE, "provider")}`, "idempotency-key": "not-from-the-worker" }, body: JSON.stringify({ amount_pkr: 1200, payee: "payee_test_nobody", reference: "unknown" }) });
  expect([odd.status, hooked]).toEqual([201, [200]]);
  expect((await db.withTenant(SHOP, eventsTx)).map((e) => e.outcome)).toEqual(["nothing of ours"]);
  expect((await records.inbox(SHOP)).filter((e) => e.actionKey.includes("provider:"))).toHaveLength(1);
  expect((await compare(db, SHOP, api, "2027-03-03T08:35:00+05:00")).differences).toHaveLength(1);
  const openNow = (await records.openTasks(SHOP)).length; // the partner's claim is a task of its own, for her to decide

  const before = asked.length;
  await switchEveryoneOff((t, v) => (db as Awaited<ReturnType<typeof pgliteTenantDb>>).raw.query(t, v as unknown[]) as never);
  const sent = await send("08:01", "08:02");
  expect(sent).toBeGreaterThan(1);
  await deliver("08:31");
  await wake("08:45");
  expect(asked.length).toBe(before);
  expect((await records.waiting(SHOP)).length).toBeGreaterThan(0);
  expect((await records.openTasks(SHOP)).length).toBe(openNow);
});

// Step 12: her model policy keeps her balances on Cloudflare, so Groq, which these routes name first, is never asked.
it("the one provider her policy allows is down: no task is made up, no other is asked, and the mail waits", async () => {
  const records = createNeonRecords(db);
  providerDown = true;
  await send("08:00", "08:01");
  await deliver("08:00");
  expect(await records.openTasks(SHOP)).toEqual([]);
  expect(asked).toEqual(["api.cloudflare.com"]);
  expect(await records.waiting(SHOP)).toHaveLength(1);
});

it("without its key, the sources Worker's queue door stays shut", async () => {
  const r = await fetch(vars.SOURCES_URL.replace(/\/mcp$/, "/replay"), { method: "POST" });
  expect(r.status).toBe(401);
});
});

it("only the free config moves the clock, and a made-up day without a clock is an error", async () => {
  expect(clockOf({}, () => 5)()).toBe(5);
  expect(clockOf({ MADE_UP_CLOCK: "{}" }, () => 5)()).toBe(5);
  expect(() => clockOf({ MADE_UP_DAY: "2027-03-03" })).toThrow(/no clock/);
  const shown = JSON.stringify({ real: "2026-12-26T15:00:00.000Z", shown: "2027-03-03T08:00:00+05:00" });
  expect(() => clockOf({ MADE_UP_DAY: "2027-03-04", MADE_UP_CLOCK: shown })).toThrow(/made-up day/);
  const t = clockOf({ MADE_UP_DAY: "2027-03-03", MADE_UP_CLOCK: shown }, () => Date.parse("2026-12-26T15:02:00.000Z"));
  expect(new Date(t()).toISOString()).toBe("2027-03-03T03:02:00.000Z");
  for (const mode of [undefined, "staging", "production", "sources"]) expect(JSON.stringify(await modeConfig(mode))).not.toContain("MADE_UP");
});

it("the free config needs no paid plan, no domain, and opens no sign-up", async () => {
  const code = JSON.stringify(free), dev = JSON.stringify(await modeConfig());
  const paidParts = ["\"container\"", "\"type\":\"r2\"", "\"type\":\"send-email\"", "\"type\":\"browser\"", "COMPUTER"];
  for (const paid of paidParts) expect(dev, "the dev Worker has it, so this name is the right one to look for").toContain(paid);
  for (const paid of [...paidParts, "SIGNUP_ALLOWLIST"]) expect(code).not.toContain(paid);
  expect(trialConfig(free)).toEqual({ url: vars.BETTER_AUTH_URL, sources: vars.SOURCES_URL, day: "2027-03-03" });
  const main = await modeConfig();
  expect(() => trialConfig(main)).toThrow(/isn't the one/);
  const parts = (c: { env?: object; triggers?: unknown[] }) => [...Object.values(c.env ?? {}), ...(c.triggers ?? [])].flatMap(isQueue);
  const both = [...parts(free as object), ...parts(sourcesConfig as object)];
  const handoffLines = ["bricks-step-21-close-handoffs", "bricks-step-21-worker-handoffs"];
  expect(both.sort()).toEqual([...Array(3).fill("bricks-step-21-events"), ...handoffLines, handoffLines[0] + "-dlq", handoffLines[1], handoffLines[1] + "-dlq", ...Array(2).fill("bricks-step-21-partner-events"), "bricks-step-21-partner-events-dlq"].sort()); // the worker sends and consumes the events, the sources Worker sends them
  expect(parts(closeConfig as object).sort()).toEqual([handoffLines[0], ...handoffLines]); // it takes from one queue and may send on both
  expect(Object.keys(secrets.close)).toEqual(["DATABASE_URL"]);
});

it("the free mode has one Cron for both, and its minute says whether the tick or the watch runs", async () => {
  const crons = (free as unknown as { triggers: { type: string; schedule?: string }[] }).triggers.flatMap((t) => (t.type === "scheduled" ? [t.schedule!] : []));
  expect(crons).toHaveLength(1);
  db = await pgliteTenantDb({ empty: true });
  vi.spyOn(console, "log").mockImplementation(() => {});
  const w = await bundledWorker(() => db), at = (minute: number) => w.scheduled({ cron: crons[0], scheduledTime: Date.UTC(2027, 2, 3, 3, minute) }, env("08:00"), { waitUntil() {} });
  for (const minute of [0, 1, 15, 16, 30, 31, 45, 46]) await expect(at(minute), String(minute)).resolves.toBeUndefined();
  await expect(at(2)).rejects.toThrow(); // neither: it goes on to the older chat worker, which the trial doesn't have
  vi.restoreAllMocks();
});

it("the helper goes only to this step's database, never to Part II's branch, and never repeats an address", () => {
  for (const name of ["neondb", "ledger_desk", "bricks_step_21"]) {
    const d = trialDatabase(address("ep-new-branch-a1b2c3", name));
    expect(d.ok && new URL(d.url).pathname).toBe("/bricks_step_21");
  }
  for (const bad of [undefined, "", "not an address", address("ep-lucky-mode-bicnrwdg", "bricks_step_21"), address("ep-lucky-mode-bicnrwdg-pooler", "step19_free"), "postgresql://owner:made-up@example.com/bricks_step_21", address("ep-new-branch-a1b2c3", "x", "****")]) {
    const d = trialDatabase(bad);
    expect(d.ok, String(bad)).toBe(false);
    expect(JSON.stringify(d)).not.toContain("made-up");
  }
});

it("without a gateway of its own, only Workers AI is asked and no gateway secret is set", () => {
  const { gateway: _gateway, ...k } = KEYS;
  expect(Object.keys(trialSecrets(DATABASE, k).worker).filter((n) => /GATEWAY/.test(n))).toEqual([]);
  expect(JSON.stringify(providerCommands(false))).not.toContain("groq");
  expect(JSON.stringify(providerCommands(true))).toContain("groq");
});

it("both Workers get the same signing key, the token opens one bakery, and an error line shows no long value", () => {
  expect(secrets.worker.EVENTS_SIGNING_KEY).toBe(secrets.sources.EVENTS_SIGNING_KEY);
  expect(secrets.worker.EVENTS_SIGNING_KEY).toMatch(/^[0-9a-f]{64}$/);
  expect(Object.values(JSON.parse(secrets.sources.SOURCES_TOKENS))).toEqual([SHOP]);
  expect(new Set(Object.values(secrets.worker)).size).toBe(Object.keys(secrets.worker).length);
  expect(Object.keys(secrets.worker).filter((k) => k.endsWith("__ACTIONS"))).toEqual([]);
  const line = requestLine({ id: "1", companyId: SHOP, duty: "watch-bills", provider: "groq-gateway", modelId: "m", status: "error", tokensIn: 0, tokensOut: 0, costUsd: 0, error: `bad key ${"a".repeat(40)}`, sentAt: "2026-12-26T15:00:00Z", finishedAt: "2026-12-26T15:00:02Z" });
  expect(line).toContain("2.0 s (bad key ...)");
});
