// The bakery and the sweet shop with money (step 19): the real migrations, the real gate, approvals through the policy with signed proof,
// and the stand-in provider's own code behind the real adapter. SIMULATION in test mode: no money, bank or person is real.
import { memoryStore, serve, settle, sign, type Event, type Mood, type Provider } from "../../provider/src/engine.ts";
import type { AutonomyDeps } from "../../src/autonomy/deps.ts";
import { ownRecords } from "../../src/autonomy/ours.ts";
import { bookAt } from "../autonomy/world.ts";
import { AUTONOMY, type AutonomyBook } from "../../src/autonomy/company-file.ts";
import type { Rung } from "../../src/contracts/autonomy.ts";
import type { Commerce } from "../../src/contracts/commerce.ts";
import type { Trace } from "../../src/contracts/trace.ts";
import { COMMERCE, loadCommerce, type CommerceBook } from "../../src/commerce/company-file.ts";
import { RECONCILE_DUTY, type CommerceDeps } from "../../src/commerce/deps.ts";
import { moneyRecords } from "../../src/commerce/ours.ts";
import { payApproved } from "../../src/commerce/pay.ts";
import { reconcile } from "../../src/commerce/reconcile.ts";
import { moneyTick } from "../../src/commerce/run.ts";
import { eventsTx, invoicesTx, mandatesTx, payeesTx, paymentsTx, switchMovesTx, switchTx } from "../../src/commerce/store.ts";
import { askOpen, askSwitch, setPayee } from "../../src/commerce/web.ts";
import { commerceDeps, commerceRoute, type CommerceEnv } from "../../src/commerce/wire.ts";
import { confirm, requestChange } from "../../src/duties/duties.ts";
import { COMMERCE_DUTIES, NADIA as NADIA_ID } from "../../src/duties/nadia.ts";
import { createNeonIntakeLog } from "../../src/intake/log.ts";
import { createTracer } from "../../src/observability/tracer.ts";
import { approve, show } from "../../src/records/dsor/policy/approve.ts";
import type { PolicyDeps } from "../../src/records/dsor/policy/authorize.ts";
import { actionsBy, ownAll } from "../../src/records/dsor/policy/wire.ts";
import { createNeonResults } from "../../src/results/store.ts";
import { neonGate } from "../../src/role/gate.ts";
import { JOB } from "../../src/role/job.ts";
import { ASK, CS, IMRAN, NADIA, policyWorld, SANA, SB, T, TEST_EVIDENCE_KEY, VIEWER } from "../policy/world.ts";

export { CS, IMRAN, NADIA, SANA, SB, T, VIEWER };
export const MONDAY = "2027-03-08", PAY = "pay-mf-2291-metro-flour", KEY = { [SB]: "buyer-key-of-sunrise-not-a-secret-000001", [CS]: "buyer-key-of-crescent-not-a-secret-00001" } as Record<string, string>;
const ACCOUNT = { [SB]: "acct_test_sunrise", [CS]: "acct_test_crescent" } as Record<string, string>, HOOK = { [SB]: "hook-secret-of-sunrise-not-a-secret-01", [CS]: "hook-secret-of-crescent-not-a-secret-1" } as Record<string, string>;
export type Who = { companyId: string; userId: string; role: "owner" | "accountant" | "viewer" };
/** The files as they are, with one company's changed as a person might. */
export const bookWith = (change: (c: Commerce) => void, orgs: string[] = [SB, CS]): CommerceBook => loadCommerce([...COMMERCE.values()].map((c) => { const x = structuredClone(c); if (orgs.includes(x.company)) change(x); return x; }));
/** Nadia's own rule allows no open mandate (src/records/dsor/policy/standing.ts). These cases test how one would work if a company did. */
export const withOpen = (over: Partial<{ payees: string[]; each_pkr: number; total_pkr: number; days: number }> = {}): CommerceBook => bookWith((c) => { c.pays.bands = [{ up_to_pkr: 90_000, mandate: "open" }, { up_to_pkr: 100_000, mandate: "closed" }]; c.pays.open = { payees: ["Metro Flour"], each_pkr: 90_000, total_pkr: 150_000, days: 7, ...over }; });

export async function moneyWorld(o: { book?: CommerceBook; rung?: Rung; duties?: boolean; payee?: boolean } = {}) {
  const w = await policyWorld(), now = w.d.now, traces: Trace[] = [], store = memoryStore(), events: { org: string; body: string; header: string; e: Event }[] = [];
  if (o.duties !== false) for (const who of [NADIA_ID, { orgId: CS, userId: "u-sana", role: "owner" as const }]) for (const x of COMMERCE_DUTIES) {
    const c = await requestChange(w.duties, who, x.change, x.words);
    if (!c.ok) throw new Error(c.reason);
    await confirm(w.duties, who, c.dutyId, c.version, "haan");
  }
  const trace = createTracer({ version: "commerce", manifest: `ledger-desk-worker/${JOB.manifest.version}`, kind: "eval", now: () => w.clock.t, onEnd: (t) => traces.push(t) });
  const roleOf = async (org: string, u: string) => w.roles[`${org}/${u}`], sources = { [SB]: (await w.depsFor(SB)).sources, [CS]: (await w.depsFor(CS)).sources } as Record<string, PolicyDeps["sources"]>;
  const provider: Provider = { store, now: () => w.clock.t, accounts: Object.fromEntries([SB, CS].map((org) => [ACCOUNT[org]!, { key: `sk_test_${org.replace(/-/g, "")}notasecret0000000000`, hook: HOOK[org]!, url: `https://worker.example.com/hooks/pay/${org}` }])), send: async (a, e) => { const org = Object.keys(ACCOUNT).find((x) => ACCOUNT[x] === a)!, body = JSON.stringify(e); events.push({ org, body, header: await sign(HOOK[org]!, body, w.clock.t), e }); } };
  const calls: { path: string; key: string | null }[] = [];
  const set: { book: CommerceBook; autonomy: AutonomyBook; before?: CommerceDeps["before"]} = { book: o.book ?? COMMERCE, autonomy: AUTONOMY };
  if (o.rung) set.autonomy = new Map([...bookAt("observe")].map(([org]) => { const f = structuredClone(AUTONOMY.get(org)!); for (const x of f.workers) for (const d of x.duties) if (d.duty === "pay-approved") for (const t of d.types) Object.assign(t, { rung: o.rung, carried: o.rung === "observe" ? null : "a test puts it here" }); return [org, f] as const; }));
  const env: CommerceEnv = { TEST_SOURCES: "on" };
  for (const org of [SB, CS]) {
    const n = org.toUpperCase().replaceAll("-", "_"), b = COMMERCE.get(org)!.earns.buyer!.key;
    Object.assign(env, { [`KEY_${n}__PROVIDER`]: provider.accounts[ACCOUNT[org]!]!.key, [`KEY_${n}__PROVIDER_HOOK`]: HOOK[org], [`KEY_${n}__APPROVALS`]: TEST_EVIDENCE_KEY, [`KEY_${n}__${b.toUpperCase().replaceAll("-", "_")}`]: KEY[org] });
    await w.db.raw.query(`UPDATE worker_principals SET key_refs = key_refs || $2::jsonb WHERE org_id = $1`, [org, JSON.stringify({ [b]: `KEY_${n}__${b.toUpperCase().replaceAll("-", "_")}` })]);
  }
  const autonomy = (): AutonomyDeps => ({ db: w.db, book: set.autonomy, proved: [], records: w.records, duties: w.duties, now, trace, sources: async (org) => sources[org]!, gate: neonGate({ db: w.db, duties: w.duties, now, roleOf, ledger: { book: set.autonomy, proved: [] }, commerce: set.book, note: trace.decided }) });
  const deps = (): CommerceDeps => ({
    ...commerceDeps(env, autonomy(), roleOf, { book: set.book, log: createNeonIntakeLog(w.db), fetch: (async (r: Request) => { const u = new URL(r.url); calls.push({ path: `${r.method} ${u.pathname}`, key: r.headers.get("idempotency-key") }); return serve(r, provider); }) as typeof fetch }),
    ...(set.before ? { before: set.before } : {}),
  });
  const policy = async (org: string): Promise<PolicyDeps> => { const d = await w.depsFor(org), ours = ownAll(ownRecords(autonomy(), org), moneyRecords(deps(), org)); return { ...d, gate: autonomy().gate, ours, actions: actionsBy(d.actions, undefined, undefined, ours) }; };
  const inOrg = <T>(org: string, f: (q: any) => Promise<T>) => w.db.withTenant(org, f), route = (req: Request) => commerceRoute(req, env, { ...deps(), results: createNeonResults(w.db) }, [SB, CS]);
  const me = (who: Who) => ({ orgId: who.companyId, userId: who.userId, role: who.role });
  const x = {
    ...w, now, set, env, deps, policy, traces, provider, store$: store, events, calls, route,
    mood: (m: Mood) => store.set(m),
    until: (t: string) => { w.clock.t = Math.max(w.clock.t, Date.parse(t)); },
    payments: (org = SB) => inOrg(org, (q) => paymentsTx(q)), mandates: (org = SB) => inOrg(org, mandatesTx), payees: (org = SB) => inOrg(org, payeesTx), invoices: (org = SB) => inOrg(org, (q) => invoicesTx(q)),
    onOff: (org = SB) => inOrg(org, switchTx), switches: (org = SB) => inOrg(org, switchMovesTx), taken: (org = SB) => inOrg(org, eventsTx),
    moved: async (org = SB) => (await store.moves(ACCOUNT[org]!)),
    /** What the owner was told about money, oldest first. */
    told: async (org = SB) => (await w.records.inbox(org)).filter((e) => /^(pay-|pay-approved:|reconcile-money:|settle-own-invoices:|review-own-record:)/.test(e.actionKey)),
    tick: (org = SB) => moneyTick(deps(), org, trace),
    duty: (org = SB) => payApproved(deps(), org, true),
    reconcile: (org = SB) => reconcile(deps(), org),
    /** A person's yes to exactly what the item shows. */
    async sign(taskId: string, who: Who = NADIA, proof?: "passkey" | "signed-in") {
      const d = await policy(who.companyId), t = (await w.records.task(who.companyId, taskId))!, option = (t.latest.options[0] as { id: string }).id, s = await show(d, who, taskId, t.currentRevision, option);
      if (!s.ok) return { ok: false as const, reason: s.reason };
      const r = await approve(d, who, { taskId, revision: t.currentRevision, option, hashes: s.actions.map((a) => a.hash), ...(proof ? { proof } : {}) });
      return r.ok && r.steps.some((y) => !y.outcome.ok) ? { ok: false as const, reason: r.steps.map((y) => (y.outcome.ok ? "" : y.outcome.reason)).join("") } : r;
    },
    async turn(to: "on" | "off", who: Who = NADIA) { const r = await askSwitch(deps(), me(who), to); return r.task ? x.sign(r.task, who) : { ok: false as const, reason: r.say }; },
    /** A mandate for several payments is a large amount, so it needs the passkey on the approval page. */
    async open(who: Who = NADIA, proof: "passkey" | "signed-in" = "passkey") { const r = await askOpen(deps(), me(who)); return r.task ? x.sign(r.task, who, proof) : { ok: false as const, reason: r.say }; },
    payee: (supplier: string, token: string, who: Who = NADIA) => setPayee(deps(), me(who), supplier, token),
    /** Nadia approved MF-2291 for Monday, turned the switch on and wrote down how Metro Flour is paid. */
    async approved() { const r = await w.yes(); if (!r.ok || r.steps.some((s) => !s.outcome.ok)) throw new Error(JSON.stringify(r)); if (o.payee !== false) await x.payee("Metro Flour", "payee_test_metro_flour"); await x.turn("on"); await x.tick(); },
    /** The weekend goes by: payroll left on Friday, and Monday's settlements come in. */
    async monday(settles = 95_000, hm = "14:00") {
      const row = (id: string, at: string, amount: number, direction: "debit" | "credit", balance: number, summary: string) => w.extra[SB]!.push({ tool: "bank_transactions", source_id: id, at, summary, content: "", kind: "bank_row", amount: { amount, currency: "PKR" }, direction, balance_after: { amount: balance, currency: "PKR" } } as never);
      row("sb-bank-payroll", T("11:00", "2027-03-05"), 90_000, "debit", 36_000, "Payroll"); row("sb-bank-run", T("12:00", "2027-03-05"), 6_000, "debit", 30_000, "Approved payment run");
      row("sb-bank-settles", T("12:30", MONDAY), settles, "credit", 30_000 + settles, "Card settlements");
      x.until(T(hm, MONDAY));
    },
    /** The provider's events, delivered as they were signed. */
    async deliver(list = events.splice(0)) { const out: number[] = []; for (const e of list) out.push((await x.post(e.org, e.body, e.header)).status); return out; },
    post: (org: string, body: string, header: string) => route(new Request(`https://worker.example.com/hooks/pay/${org}`, { method: "POST", headers: { "provider-signature": header }, body })),
    settles: (key: string, state: "paid" | "failed" | "refunded" = "paid", org = SB) => settle(provider, ACCOUNT[org]!, key, state),
    /** The accountant accepted the close of a month. */
    async accepted(month: string, org = SB) { const by = org === SB ? "u-imran" : "u-sana", id = `close-${month}`; await w.records.startTask(org, `close/${id}`, { id, duty: "prepare-close-workbook", title: `The close of ${month}` }, { reason: "ready", options: [], rejected: [], flags: [], notify: false }); await w.records.openReview(org, by, id, 1, now()); await w.records.decideReview(org, by, id, 1, "right", now()); await w.records.closeTask(org, id); await x.tick(org); },
    buyer(org = SB, key = KEY[org]!) {
      const call = async (method: string, path: string, body?: unknown, idem: string = crypto.randomUUID()) => { const r = await route(new Request(`https://worker.example.com${path}`, { method, headers: { authorization: `Bearer ${key}`, "api-version": "2026-04-17", ...(method === "POST" ? { "idempotency-key": idem, "content-type": "application/json" } : {}) }, ...(method === "POST" ? { body: JSON.stringify(body ?? {}) } : {}) })); return { status: r.status, body: (await r.json()) as any }; };
      return { call, list: () => call("GET", "/checkout_invoices"), create: (invoice: string, more: object = {}, idem?: string) => call("POST", "/checkout_sessions", { line_items: [{ id: invoice }], currency: "pkr", capabilities: {}, ...more }, idem), get: (id: string) => call("GET", `/checkout_sessions/${id}`), complete: (id: string, max = 100_000, more: object = {}, idem?: string) => call("POST", `/checkout_sessions/${id}/complete`, { payment_data: { handler_id: "ledger_desk_test_token", instrument: { type: "test_token", credential: { type: "spt", token: store.grant(ACCOUNT[org]!, max) } } }, ...more }, idem), cancel: (id: string) => call("POST", `/checkout_sessions/${id}/cancel`) };
    },
    result: async (org = SB, duty = RECONCILE_DUTY) => ((await inOrg(org, (q) => q(`SELECT status FROM run_results WHERE duty = $1 ORDER BY seq`, [duty]))) as any).rows.map((r: any) => r.status as string),
    sql: async (t: string, v?: unknown[]) => (await w.db.raw.query(t, v as never[])).rows as Record<string, any>[],
  };
  return x;
}
export type MoneyWorld = Awaited<ReturnType<typeof moneyWorld>>;
export { ASK };
