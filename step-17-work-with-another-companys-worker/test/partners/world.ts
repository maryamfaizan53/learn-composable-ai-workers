// Sunrise Bakery's worker and another company's agent (step 17), talking real A2A over a fetch that stays in this process: the
// stand-in partner from partner/, our own endpoint, the real migrations with forced row-level security, Nadia's approvals through
// the policy, and the partner queue with its dead letters. Every key is made at run time. SIMULATION: the partner is ours.
import { exportJWK, generateKeyPair } from "jose";
import { memoryStore, serve, type Agent, type Mood } from "../../partner/src/agent.ts";
import type { Partner } from "../../src/contracts/partner.ts";
import type { Trace } from "../../src/contracts/trace.ts";
import { billsBooks } from "../../src/duties/bills.ts";
import { confirm, requestChange } from "../../src/duties/duties.ts";
import { NADIA as NADIA_ID, PARTNER_DUTY } from "../../src/duties/nadia.ts";
import { keyName } from "../../src/identity/keys.ts";
import { createNeonIntakeLog } from "../../src/intake/log.ts";
import type { PartnerEvent } from "../../src/intake/partner.ts";
import { createTracer } from "../../src/observability/tracer.ts";
import { askPartners, followPartners, partnerActions } from "../../src/partners/ask.ts";
import { PARTNERS, type PartnerBook } from "../../src/partners/company-file.ts";
import type { PartnerDeps } from "../../src/partners/deps.ts";
import { deadQuestions, takeQuestions, type AnswerDeps, type QueueMessage } from "../../src/partners/take.ts";
import { partnerDeps, partnerRoute, type PartnerEnv } from "../../src/partners/wire.ts";
import { approve, show } from "../../src/records/dsor/policy/approve.ts";
import { actionsBy } from "../../src/records/dsor/policy/wire.ts";
import { createNeonResults } from "../../src/results/store.ts";
import { dutyRun, neonGate } from "../../src/role/gate.ts";
import { CS, NADIA, policyWorld, SANA, SB, T } from "../policy/world.ts";

export { CS, NADIA, SANA, SB, T };
export const OURS = "https://ledger-desk.example.test";
export const HOST = { [SB]: "bricks-step-17-partner.kiryana-ai.workers.dev", [CS]: "bricks-step-17-partner-khi.kiryana-ai.workers.dev" } as Record<string, string>;
const secret = () => crypto.randomUUID() + crypto.randomUUID();
async function pair(kid: string) {
  const { privateKey } = await generateKeyPair("ES256", { extractable: true }), { d, ...pub } = await exportJWK(privateKey);
  return { own: { kid, jwk: { ...pub, d } as Record<string, unknown> }, pub: { kid, jwk: { kty: "EC", crv: "P-256", x: pub.x!, y: pub.y! } } as Partner["card"]["signed_by"][number] };
}
let keys: Promise<{ a: Awaited<ReturnType<typeof pair>>; b: Awaited<ReturnType<typeof pair>>; other: Awaited<ReturnType<typeof pair>>; ours: Awaited<ReturnType<typeof pair>> }> | undefined;
const made = () => (keys ??= (async () => ({ a: await pair("metro-1"), b: await pair("metro-khi-1"), other: await pair("stranger"), ours: await pair("ledger-desk-1") }))());

export async function partnerWorld(o: { mood?: Mood; until?: string; duty?: boolean; book?: (p: Partner) => Partner } = {}) {
  const w = await policyWorld(o.until ? { until: o.until } : {}), k = await made(), now = w.d.now;
  if (o.duty !== false) for (const who of [NADIA_ID, { orgId: CS, userId: "u-sana", role: "owner" as const }]) {
    const c = await requestChange(w.duties, who, PARTNER_DUTY.change, PARTNER_DUTY.words);
    if (!c.ok) throw new Error(c.reason);
    await confirm(w.duties, who, c.dutyId, c.version, "haan");
  }
  const pub: Record<string, typeof k.a> = { [SB]: k.a, [CS]: k.b };
  const book: PartnerBook = new Map([...PARTNERS].map(([org, ps]) => [org, ps.map((p) => (o.book ?? ((x) => x))({ ...p, card: { ...p.card, signed_by: [pub[org]!.pub] } }))]));
  const env: PartnerEnv = { TEST_SOURCES: "on", BETTER_AUTH_URL: OURS, AGENT_CARD_KEY: JSON.stringify(k.ours.own) }, bearer: Record<string, { out: string; in: string }> = {};
  for (const [org, ps] of book) for (const p of ps) { bearer[org] = { out: secret(), in: secret() }; env[keyName(org, p.calls.key as `partner-${string}`)] = bearer[org]!.out; env[keyName(org, p.asks!.key as `partner-${string}`)] = bearer[org]!.in; }

  const store = { [SB]: memoryStore(o.mood), [CS]: memoryStore(o.mood) } as Record<string, ReturnType<typeof memoryStore>>;
  const agent = (org: string): Agent => ({ url: `https://${HOST[org]}`, cardKey: pub[org]!.own, otherKey: k.other.own, keys: [bearer[org]!.out], store: store[org]! });
  /** Everything that left for a partner, and what goes wrong on the way: "lost" does it and loses the answer. */
  const wire = { sent: [] as { url: string; auth: string | null; body: string }[], faults: [] as ("lost" | "down")[], elsewhere: [] as string[] };
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const req = new Request(input as string, init), url = new URL(req.url), org = [SB, CS].find((x) => HOST[x] === url.host), body = req.method === "POST" ? await req.clone().text() : "";
    if (!org) { wire.elsewhere.push(req.url); throw new Error("no such host"); }
    wire.sent.push({ url: req.url, auth: req.headers.get("authorization"), body });
    const f = url.pathname === "/a2a" ? wire.faults.shift() : undefined;
    if (f === "down") throw new Error("connection refused");
    const r = await serve(agent(org), req);
    if (f === "lost") throw new Error("the answer was lost");
    return r;
  }) as typeof fetch;

  const traces: Trace[] = [], trace = createTracer({ version: "partner", manifest: "ledger-desk-worker/1.10.0", kind: "eval", now: () => w.clock.t, onEnd: (t) => traces.push(t) } as Parameters<typeof createTracer>[0]);
  const gate = neonGate({ db: w.db, duties: w.duties, now, note: trace.decided });
  const deps: PartnerDeps = { ...partnerDeps(env, { db: w.db, records: w.records, duties: w.duties, now, trace }, fetchImpl), book };
  const sources = { [SB]: (await w.depsFor(SB)).sources, [CS]: (await w.depsFor(CS)).sources } as Record<string, typeof w.d.sources>;
  const policy = async (org: string) => { const d = await w.depsFor(org); return { ...d, actions: actionsBy(d.actions, undefined, partnerActions(deps, org)) }; };
  const pol = { [SB]: await policy(SB), [CS]: await policy(CS) } as Record<string, Awaited<ReturnType<typeof policy>>>;
  const queue: { pending: { body: PartnerEvent; attempts: number }[]; dead: { body: PartnerEvent }[]; sent: number; down: boolean } = { pending: [], dead: [], sent: 0, down: false };
  env.PARTNER_EVENTS = { send: async (e) => { if (queue.down) throw new Error("the queue is down"); queue.sent++; queue.pending.push({ body: structuredClone(e), attempts: 0 }); } };
  const answerDeps: AnswerDeps = { ...deps, gate, runs: w.intake.runs!, arrivals: createNeonIntakeLog(w.db), results: createNeonResults(w.db), serves: (x) => x === SB || x === CS, sources: async (org) => sources[org]! };
  const log: Record<string, unknown>[] = [];
  const route = async (req: Request) => (await partnerRoute(req, env, { db: w.db, records: w.records, duties: w.duties, now, orgs: [SB, CS] })) ?? new Response("Not found", { status: 404 });
  return {
    ...w, now, deps, book, env, bearer, partner: store, wire, traces, queue, answerDeps, log, pol, route, fetchImpl, keys: k,
    /** The worker's 15-minute tick: go on with what is under way, then ask. A new `PartnerDeps` each time, as after a restart. */
    async tick(org = SB) {
      const d = { ...deps, record: partnerDeps(env, deps, fetchImpl).record };
      await followPartners(d, org);
      return askPartners(d, org, (taskId) => dutyRun(gate, { orgId: org, dutyId: "watch-bills", caseId: taskId, requestId: crypto.randomUUID() }), (run) => billsBooks(sources[org]!, run, now()));
    },
    until: (t: string) => { w.clock.t = Math.max(w.clock.t, Date.parse(t)); },
    exchange: async (org = SB) => (await deps.record.ofTask(org, w.task.id)).at(-1)!,
    claims: async (org = SB) => (await w.records.openTasks(org)).filter((t) => t.id.startsWith("partner-")),
    lines: async (org = SB) => (await w.records.inbox(org)).filter((e) => e.actionKey.startsWith("p")).map((e) => ({ key: e.actionKey, kind: e.kind, text: e.text })),
    async approveClaim(who = NADIA) {
      const t = (await w.records.openTasks(who.companyId)).find((x) => x.id.startsWith("partner-"))!, option = (t.latest.options[0] as { id: string }).id;
      const s = await show(pol[who.companyId]!, who, t.id, t.currentRevision, option);
      return s.ok ? { shown: s.actions, result: await approve(pol[who.companyId]!, who, { taskId: t.id, revision: t.currentRevision, option, hashes: s.actions.map((a) => a.hash) }) } : { shown: [], result: s };
    },
    async drain(times = 7) {
      const line = (l: Record<string, unknown>) => { log.push(l); };
      for (let i = 0; i < times && queue.pending.length; i++) for (const m of queue.pending.splice(0)) {
        const q: QueueMessage = { id: "m", body: structuredClone(m.body), attempts: m.attempts + 1, ack() {}, retry() { (m.attempts + 1 > 5 ? queue.dead : queue.pending).push({ body: m.body, attempts: m.attempts + 1 } as never); } };
        await takeQuestions([q], answerDeps, line);
      }
      for (const m of queue.dead.splice(0)) await deadQuestions([{ id: "d", body: m.body, attempts: 1, ack() {}, retry() {} }], answerDeps, line);
    },
    sql: async (t: string, v?: unknown[]) => (await w.db.raw.query(t, v as never[])).rows as Record<string, any>[],
  };
}
export type PartnerWorld = Awaited<ReturnType<typeof partnerWorld>>;

/** How the partner's agent asks us: plain JSON-RPC over HTTP, written by hand, so our endpoint isn't tested with its own library. */
export function caller(w: PartnerWorld, key: string) {
  const rpc = async (method: string, params: unknown, headers: Record<string, string> = {}) => {
    const r = await w.route(new Request(`${OURS}/a2a`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}`, "a2a-version": "1.0", ...headers }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }));
    return { status: r.status, body: (await r.json()) as any };
  };
  return {
    rpc,
    ask: (data: unknown, messageId: string = crypto.randomUUID(), more: Record<string, unknown> = {}) => rpc("SendMessage", { message: { messageId, role: "ROLE_USER", parts: [{ data }], ...more }, configuration: { returnImmediately: true } }),
    look: (id: string) => rpc("GetTask", { id }),
  };
}
