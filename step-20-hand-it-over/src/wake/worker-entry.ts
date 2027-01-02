// Step 6: how the deployed worker wires triggers. `queue` is the events consumer (the only entry for source events);
// `tick` runs on the 15-minute Cron; `email` (step 10) turns mail to the worker's own address into events. Each builds
// its dependencies from the Worker's own env: the tenant comes from the signed envelope (re-checked), the worker's list
// of companies or the address mail was sent to, never from a request or a text.
//
// Step 15: a company's provider policy, keys and routes come from its record. Without a route to a model that passed step
// 3's rule, nothing is sent: the work waits, and the owner is asked. Nothing here pays anything, and email goes only to the
// company's own verified addresses (step 10).
import { createAllowance } from "../allowance/allowance.ts";
import { allowanceGate, briefGate, CHECKED, deferredLine } from "../allowance/gate.ts";
import { dutyRun, neonGate, type GateDeps } from "../role/gate.ts";
import { neonTenantDb } from "../records/db/neon.ts";
import { billsBooks, DUTY as BILLS_DUTY, portProposer, type BillsDeps } from "../duties/bills.ts";
import { interruptClassifier, portClassifier } from "../inbox/interrupt/classify.ts";
import type { TenantDb } from "../records/db/types.ts";
import type { DutyStore } from "../duties/store.ts";
import { sendDueAlerts } from "../identity/alerts.ts";
import { ladderId, type LadderParams } from "../process/ladder.ts";
import { startReminders } from "../process/reminders.ts";
import { receiveEmail, type InboundMessage } from "../identity/email-in.ts";
import type { EmailBinding } from "../records/dsor/email-out.ts";
import { INTRODUCTION } from "../identity/introduction.ts";
import { vault } from "../identity/keys.ts";
import { principalOf, principalRow, type Principal } from "../identity/principals.ts";
import { createNeonMeter, type Meter } from "../identity/spending.ts";
import { INTERRUPT_RULES } from "../inbox/interrupt/rules.ts";
import { runBrief } from "./brief.ts";
import { DISAGREEMENT_RULE } from "../duties/disagreement-rule.ts";
import { createNeonDutyStore } from "../duties/store.ts";
import { createNeonResults } from "../results/store.ts";
import { companyPort } from "../switch/wire.ts";
import { createNeonRecords, type Records } from "../records/ssor/business.ts";
import { companyOf, guardSources, revokedFor } from "../quarantine/guard.ts";
import { putAsideFor } from "../quarantine/hold.ts";
import { releasedSlots, runReleased } from "../stop/released.ts";
import { activeStops } from "../stops/stops.ts";
import { connectSources, lazySources, type SourcesClient } from "../sources/client.ts";
import { ownerPolicy } from "../inbox/contacts.ts";
import { createNeonIntakeLog } from "../intake/log.ts";
import type { Envelope } from "../intake/envelope.ts";
import { handleBatch, type IntakeDeps, type QueueMessage } from "../intake/queue.ts";
import { clockOf } from "./made-up-day.ts";
import { safetyLines } from "./safety-lines.ts";
import { createNeonScheduleStore } from "./schedule-store.ts";
import { companyClocks, type CompanyClock } from "./crons.ts";
import { onTick } from "./tick.ts";
import { runsFor } from "./runs.ts";
import { stillLeft, tellClose } from "../duties/close-changes.ts";
import { takeBatch, takeDead } from "../handoff/take.ts";
import { handoffDeps, isDead, type HandoffEnv } from "../handoff/wire.ts";
import { askPartners, followPartners, partnerActions } from "../partners/ask.ts";
import { deadQuestions, takeQuestions } from "../partners/take.ts";
import { isPartnerQueue, partnerDeps, type PartnerEnv } from "../partners/wire.ts";
import type { PartnerDeps } from "../partners/deps.ts";
import { holdIn, type HoldNamespace } from "../runtime/pi-durable/hold-client.ts";
import { managedIn } from "../runtime/claude-managed-agents/index.ts";
import { resumeWaiting } from "../intake/waiting.ts";
import { inboxRoleOf } from "../inbox/wire.ts";
import { carryOn } from "../records/dsor/policy/carry-on.ts";
import { browserClient, type RunnerNamespace } from "../browser/client.ts";
import { liveBrowser } from "../browser/company-file.ts";
import { DUTY as STATEMENT_DUTY } from "../browser/engine.ts";
import { offerAdvices } from "../browser/offer.ts";
import { companyView, statementPosted } from "../browser/wire.ts";
import { computerClient, type ComputerNamespace } from "../computer/client.ts";
import { closeDue, DUTY as CLOSE_DUTY } from "../computer/engine.ts";
import { computerStore } from "../computer/store.ts";
import { pakistanDate } from "../money/index.ts";
import { POLICY } from "../observability/policy.ts";
import { expectedBy } from "../observability/expected.ts";
import { tracedPort, tracedSources, type Tracer } from "../observability/tracer.ts";
import { listPrice, liveTracer, traceStore } from "../observability/wire.ts";
import { dueWindow, watchCompany, type Alert } from "../observability/watch.ts";
import { ownAll, policyFor } from "../records/dsor/policy/wire.ts";
import type { PolicyDeps } from "../records/dsor/policy/authorize.ts";
import { CATEGORISE_DUTY, REVIEW_DUTY, type AutonomyDeps } from "../autonomy/deps.ts";
import { ownRecords } from "../autonomy/ours.ts";
import { categorise, noticeChanges, reviewRecord } from "../autonomy/run.ts";
import { PAY_DUTY, RECONCILE_DUTY, type CommerceDeps } from "../commerce/deps.ts";
import { moneyRecords } from "../commerce/ours.ts";
import { payApproved } from "../commerce/pay.ts";
import { reconcile } from "../commerce/reconcile.ts";
import { moneyTick } from "../commerce/run.ts";
import { commerceDeps, type CommerceEnv } from "../commerce/wire.ts";

export type TriggerEnv = HandoffEnv & {
  /** "on" only where test sources are allowed, never in production. */
  TEST_SOURCES?: string;
  DATABASE_URL: string;
  EVENTS_SIGNING_KEY?: string; // a secret, the same value as the sources Worker's
  EVENTS?: { send(body: Envelope): Promise<void> }; // the events queue, for mail to the worker's address
  WORKER_EMAIL?: EmailBinding; // Email Sending
  APPROVAL_LADDER?: { create(o: { id: string; params: LadderParams }): Promise<unknown> }; // step 8 of Part III: reminders after watch-bills asked
  WORKER_ADDRESSES?: string; // a var: {"<address>":"<tenant>"}; the tenant's principal must confirm the address
  COMPANY_NAMES?: string; // a var: {"<tenant>":"Sunrise Bakery"}
  BETTER_AUTH_URL?: string;
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_GATEWAY_ID?: string;
  OBSERVABILITY_READ_TOKEN?: string; // a secret for the watch: may only read Workers Observability
  RUN_HOLD?: HoldNamespace; // step 12 of Part III: one Durable Object per company, where its runs sleep
  MANAGED_AGENT?: string; // step 14: agent_...@version, for a company the manifest puts on Claude Managed Agents
  MANAGED_ENVIRONMENT?: string;
  BROWSER_RUNNER?: RunnerNamespace; // step 13: one Durable Object per company, holding its browser
  COMPUTER?: ComputerNamespace; // step 14: one Durable Object per company, holding its computer
  SOURCES_URL?: string; // the sources Worker's /mcp URL
  MADE_UP_DAY?: string; // a var, only in the free mode of cloudflare.config.ts: the day the trial lives on (src/wake/made-up-day.ts)
  MADE_UP_CLOCK?: string;
  TENANT_CLOCKS?: string; // a var: [{"tenant":"sunrise-bakery","timeZone":"Asia/Karachi","cron":"*/15 * * * *"}]
  [k: string]: unknown; // KEY_<COMPANY>__<SERVICE>: the vault's secrets, read by src/identity/keys.ts alone
};

/** The companies this deployment serves. */
export const servedBy = (env: Pick<TriggerEnv, "TENANT_CLOCKS">): string[] => tenants(env as TriggerEnv).map((t) => t.tenant);
const tenants = (env: TriggerEnv): CompanyClock[] => companyClocks(env.TENANT_CLOCKS);
const map = (json: string | undefined): Record<string, string> => {
  try {
    return JSON.parse(json ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
};

/** Each company's sources, opened with its own key at the moment it is first needed. */
function sourcesFor(env: TriggerEnv, principals: Map<string, Principal>) {
  const keys = vault(env);
  const open = new Map<string, SourcesClient>();
  return {
    get(tenant: string) {
      const p = principals.get(tenant);
      if (!env.SOURCES_URL || !p) throw new Error("no sources for this tenant");
      if (!open.has(tenant)) {
        const at = { url: env.SOURCES_URL, token: keys.key(p, "sources") };
        open.set(tenant, lazySources(() => connectSources(at)));
      }
      return open.get(tenant)!;
    },
    async closeAll() {
      for (const p of open.values()) await p.close();
    },
  };
}

/** Step 9: the owner's active corrections for a duty, given by the Worker: intake can read them and never write one. */
export type ReadCorrections = (db: TenantDb, duties: DutyStore, tenant: string, duty: string, note: Tracer["note"]) => NonNullable<BillsDeps["corrections"]>;

/** Everything one run of the worker needs, for every company it serves. */
async function worker(env: TriggerEnv, db: TenantDb, corrections: ReadCorrections, trace: Tracer): Promise<{ intake: IntakeDeps; runs: ReturnType<typeof runsFor>; gate: GateDeps; handoffs: ReturnType<typeof handoffDeps>; autonomy: AutonomyDeps; money: CommerceDeps; partners: PartnerDeps; records: Records; duties: DutyStore; meter: Meter; guarded(tenant: string): Promise<SourcesClient>; policy(tenant: string, company: string, now: () => string): Promise<PolicyDeps | undefined>; closeAll(): Promise<void> }> {
  const clocks = tenants(env), time = clockOf(env), now = () => new Date(time()).toISOString();
  const principals = new Map<string, Principal>();
  for (const { tenant } of clocks) {
    const p = await principalOf(db, tenant);
    if (p) principals.set(tenant, p);
  }
  const keys = vault(env);
  const records = createNeonRecords(db);
  const duties = createNeonDutyStore(db);
  // Step 18: the month's checks. The gate takes one before a model is asked, and the meter refuses a call that took none.
  const allowance = createAllowance(db);
  const meter = createNeonMeter(db, { checked: CHECKED, now: time });
  const sources = sourcesFor(env, principals);
  const port = tracedPort(companyPort(env, { db, meter, records, principal: (t) => principals.get(t), now }), trace, listPrice);
  const modelReady = async (t: string) => (await Promise.all([port.route("classify-events", t), port.route(BILLS_DUTY, t)])).every((r) => r.ok);
  const served = new Set(clocks.map((t) => t.tenant));
  // Step 12: nothing in the worker holds a company's raw sources. The guard leaves out what is hostile and what was disconnected.
  const guarded = async (tenant: string) => guardSources(tracedSources(sources.get(tenant), trace), companyOf(principals.get(tenant)!), revokedFor(db, tenant, BILLS_DUTY, now));
  const gate = neonGate({ db, duties, now, roleOf: inboxRoleOf(db), note: trace.decided });
  // Step 16: where this deployment has a close worker beside it, what changed for the close is handed over.
  const handoffs = handoffDeps(env, { db, records, meter, now, trace });
  // Step 17: other companies' agents, from each company's own file.
  const partners = partnerDeps(env as PartnerEnv, { db, records, duties, now, trace });
  // Step 18: how far the worker has come at each company, and the two duties that live on it.
  const autonomy: AutonomyDeps = { db, records, duties, gate, now, trace, sources: guarded };
  // Step 19: what may be paid here, the test provider, and what a person signed.
  const money = commerceDeps(env as CommerceEnv, autonomy, inboxRoleOf(db), { log: createNeonIntakeLog(db) });
  const billsFor = async (tenant: string): Promise<BillsDeps> => {
    const safe = await guarded(tenant), run = dutyRun(gate, { orgId: tenant, dutyId: BILLS_DUTY });
    return {
    ...(handoffs ? { leftRun: tellClose(handoffs, run) } : {}), run, orgId: tenant, policyOf: ownerPolicy(db), records, duties, sources: safe, putAside: putAsideFor(db, records, tenant, safe), allowance: allowanceGate(allowance, records, tenant), propose: portProposer(port, tenant), rule: DISAGREEMENT_RULE,
    corrections: corrections(db, duties, tenant, BILLS_DUTY, (n) => trace.note(n)), interrupt: { rule: INTERRUPT_RULES.duties[BILLS_DUTY], classify: interruptClassifier(portClassifier(port, tenant)) },
    };
  };
  // Step 11: for the tick alone, to finish what the owner approved. Intake never gets it.
  const policy = async (tenant: string, company: string, now: () => string) => {
    const p = principals.get(tenant);
    if (!env.SOURCES_URL || !p || !keys.has(p, "actions") || !keys.has(p, "approvals")) return undefined;
    return policyFor({ db, records, duties, sources: await guarded(tenant), url: env.SOURCES_URL, key: keys.key(p, "actions"), approvals: keys.key(p, "approvals"), company, roleOf: inboxRoleOf(db), now, ...(env.BROWSER_RUNNER ? { portal: browserClient(env.BROWSER_RUNNER, tenant) } : {}), partner: partnerActions(partners, tenant), ours: ownAll(ownRecords(autonomy, tenant), moneyRecords(money, tenant)) });
  };
  const runs = runsFor({ db, records, now, ...(env.RUN_HOLD ? { hold: holdIn(env.RUN_HOLD) } : {}), managed: managedIn(env) });
  return { autonomy, money, records, duties, meter, policy, guarded, runs, gate, handoffs, partners, closeAll: () => sources.closeAll(), intake: { signingKey: env.EVENTS_SIGNING_KEY ?? "", isTenant: (t) => served.has(t), principalOf: (t) => principalOf(db, t), billsFor, stops: (t, at) => activeStops(db, t, at), modelReady, runs, now } };
}

/** Step 9: what the owner is asked to confirm again, given by the Worker for the morning brief. */
export type ReadEnded = (db: TenantDb, duties: DutyStore, tenant: string, duty: string) => (now: string) => Promise<string | undefined>;

export async function queue(batch: { messages: readonly QueueMessage[] }, env: TriggerEnv, corrections: ReadCorrections): Promise<void> {
  if (!env.EVENTS_SIGNING_KEY) {
    for (const m of batch.messages) m.retry({ delaySeconds: 300 }); // not configured: keep the events, touch nothing
    return;
  }
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    const trace = liveTracer(env), w = await worker(env, db, corrections, trace);
    try {
      // Step 13: "your statement is ready" starts a visit, once a day per portal, and only where the duty is active.
      const arrived: IntakeDeps["arrived"] = async (tenant, item, now) => {
        if (!env.BROWSER_RUNNER || (await w.duties.get(tenant, STATEMENT_DUTY))?.status !== "active") return;
        for (const portal of statementPosted(env, tenant, item)) await browserClient(env.BROWSER_RUNNER, tenant).fetchStatement(portal, `mail:${pakistanDate(now)}`);
      };
      await handleBatch(batch.messages, { ...w.intake, results: createNeonResults(db), arrivals: createNeonIntakeLog(db), arrived, trace }); // it logs one line for each company
    } finally {
      await w.closeAll();
    }
  } finally {
    await db.end();
  }
}

/** Step 16: what the close worker answered, and what never reached it. The dead-letter queues are read here, by the sender. */
export async function handoffAnswers(batch: { queue: string; messages: readonly QueueMessage[] }, env: TriggerEnv, corrections: ReadCorrections): Promise<void> {
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    const trace = liveTracer(env), w = await worker(env, db, corrections, trace);
    try {
      if (!w.handoffs) { for (const m of batch.messages) m.retry({ delaySeconds: 300 }); return; }
      const d = { ...w.handoffs, serves: (org: string) => w.intake.isTenant(org) as boolean };
      if (isDead(batch.queue)) await takeDead(batch.messages, d);
      else await takeBatch(batch.messages, { ...d, gate: w.gate, runs: w.runs, arrivals: createNeonIntakeLog(db), results: createNeonResults(db), again: stillLeft(w.records) });
    } finally {
      await w.closeAll();
    }
  } finally {
    await db.end();
  }
}

/** Step 17: the questions of partners' agents, taken in by src/partners/wire.ts and answered here. */
export async function partnerQuestions(batch: { queue: string; messages: readonly QueueMessage[] }, env: TriggerEnv, corrections: ReadCorrections): Promise<void> {
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    const trace = liveTracer(env), w = await worker(env, db, corrections, trace), serves = (org: string) => w.intake.isTenant(org) as boolean;
    try {
      if (isDead(batch.queue)) await deadQuestions(batch.messages, { ...w.partners, serves });
      else await takeQuestions(batch.messages, { ...w.partners, gate: w.gate, runs: w.runs, arrivals: createNeonIntakeLog(db), results: createNeonResults(db), serves, sources: w.guarded });
    } finally {
      await w.closeAll();
    }
  } finally {
    await db.end();
  }
}

/** Mail to the worker's own address: one signed event on the queue. It is read, never answered, here. */
export async function email(message: InboundMessage, env: TriggerEnv): Promise<void> {
  const { EVENTS, EVENTS_SIGNING_KEY } = env;
  if (!EVENTS || !EVENTS_SIGNING_KEY) throw new Error("the worker's mail isn't configured"); // a temporary failure: the sender's server tries again
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    const r = await receiveEmail(message, { db, introduction: INTRODUCTION, routes: map(env.WORKER_ADDRESSES), principalOf: (t) => principalOf(db, t), publish: (e) => EVENTS.send(e), signingKey: EVENTS_SIGNING_KEY, now: () => new Date().toISOString() });
    console.log(JSON.stringify(r.ok ? { at: "email", tenant: r.tenant, verified: r.verified, copied: r.copied, ...(r.copyFailed ? { copyFailed: r.copyFailed } : {}) } : { at: "email", dropped: r.reason }));
  } finally {
    await db.end();
  }
}

export async function tick(scheduled: number, env: TriggerEnv, corrections: ReadCorrections, ended: ReadEnded, /** The company whose Cron fired. */ company: string): Promise<void> {
  const at = clockOf(env, () => scheduled)(), now = () => new Date(clockOf(env)()).toISOString();
  const db = neonTenantDb(env.DATABASE_URL);
  try {
    // Step 7: the morning brief runs, with what was kept for it. Its own answer needs a qualified model route (step 3's
    // rule); until one is qualified, the brief lists only what was kept and says so. Other scheduled duties are logged.
    const trace = liveTracer(env), w = await worker(env, db, corrections, trace);
    const ask = async () => ({ text: "Morning brief. (No model is qualified for the brief yet, so this lists only what was kept for it.)" });
    try {
      const clocks = tenants(env).filter((c) => c.tenant === company); // one company for each wake: no other is read or waited for
      const on = [], stopped = [];
      for (const c of clocks) if ((await principalOf(db, c.tenant))?.status === "on") on.push(c); // no principal, or off: no scheduled run
        else if ((await principalRow(db, c.tenant))?.status === "on") stopped.push(c); // step 20: a person stopped it, so its slots are held and nothing else happens
      // Step 18: what changed about the worker is written down before it does anything as what it is now.
      for (const c of on) await noticeChanges(w.autonomy, c.tenant).catch((e) => console.log(JSON.stringify({ at: "autonomy", tenant: c.tenant, error: e instanceof Error ? e.name : "error" })));
      const r = await onTick({
        tenants: [...on, ...stopped],
        released: (t) => releasedSlots(db, t),
        duties: w.duties,
        runs: createNeonScheduleStore(db),
        now: at,
        trace,
        results: createNeonResults(db),
        arrivals: createNeonIntakeLog(db),
        run: async (x) => {
          if (x.duty === "morning-brief") trace.note({ "bricks.outcome": (await runBrief({ records: w.records, result: x.result, ask, ended: ended(db, w.duties, x.tenant, x.duty), safety: safetyLines(db, x.tenant), allowance: { take: briefGate(createAllowance(db), w.records, x.tenant), deferred: () => deferredLine(w.records, x.tenant) } }, { tenant: x.tenant, duty: x.duty, spec: x.spec, tick: x.tick, missed: x.missed, budget: x.budget, now: at })).written ? "brief" : "stopped" });
          else if (x.duty === STATEMENT_DUTY && env.BROWSER_RUNNER) for (const p of liveBrowser(env, x.tenant, STATEMENT_DUTY).portals.filter((y) => y.reads.includes("statement"))) await browserClient(env.BROWSER_RUNNER, x.tenant).fetchStatement(p.id, `scheduled:${pakistanDate(new Date(x.tick).toISOString())}`);
          // Step 14: at 09:00 on a working day the folder is tidied; the close itself starts below, on its day.
          // Step 18: neither uses a model.
          else if (x.duty === CATEGORISE_DUTY) x.result((await categorise(w.autonomy, x.tenant)).result);
          else if (x.duty === REVIEW_DUTY) x.result((await reviewRecord(w.autonomy, x.tenant)).result);
          // Step 19: money, in test mode. The pay duty's own time; the ticks up to the cut-off go on with what is left.
          else if (x.duty === PAY_DUTY) x.result((await payApproved(w.money, x.tenant, true)).result);
          else if (x.duty === RECONCILE_DUTY) x.result((await reconcile(w.money, x.tenant)).result);
          else if (x.duty === CLOSE_DUTY) { if (env.COMPUTER) await computerClient(env.COMPUTER, x.tenant).wake(); }
          else console.log(JSON.stringify({ at: "scheduled-run", tenant: x.tenant, duty: x.duty, tick: new Date(x.tick).toISOString(), missed: x.missed }));
        },
      });
      // Step 20: a visit that was open when it was stopped is closed, also when nobody was on the page.
      for (const { tenant } of stopped) if (env.BROWSER_RUNNER) await browserClient(env.BROWSER_RUNNER, tenant).wake().catch((e) => console.log(JSON.stringify({ at: "stopped", tenant, error: e instanceof Error ? e.name : "error" })));
      const names = map(env.COMPANY_NAMES);
      for (const { tenant } of on) {
        // One company's trouble never stops another's, and one company's line never counts another's work.
        const waited = { resumed: 0, still: 0 };
        const carried = { done: 0, asked: 0, unknown: 0 };
        let emailed = 0;
        try {
          await runReleased({ ...w.intake, results: createNeonResults(db), arrivals: createNeonIntakeLog(db), trace }, { ...w.money, results: createNeonResults(db) }, db, tenant);
          if (env.EVENTS_SIGNING_KEY) {
            const x = await resumeWaiting(tenant, { ...w.intake, results: createNeonResults(db), arrivals: createNeonIntakeLog(db), trace, records: w.records, meter: w.meter, checksLeft: async (t, k, at) => { const s = await createAllowance(db).status(t, at); return s.used[k] < s.limit[k]; } });
            waited.resumed += x.resumed;
            waited.still += x.still;
          }
          // Step 12 of Part III: runs whose time passed with no answer, and open tasks nobody waits on (after a crash, or a new runtime).
          await w.runs.due(tenant, now());
          await w.runs.settle(tenant, now());
          // Step 13: end the waits for a person that ran out, go on with a visit whose worker died, and offer the advices due.
          if (env.BROWSER_RUNNER && (await w.duties.get(tenant, STATEMENT_DUTY))?.status === "active") {
            await browserClient(env.BROWSER_RUNNER, tenant).wake();
            const at = now();
            await offerAdvices({ orgId: tenant, file: liveBrowser(env, tenant, STATEMENT_DUTY), records: w.records, duties: w.duties, books: (await companyView(await w.guarded(tenant), companyOf((await principalOf(db, tenant))!), at)).books, now: at });
          }
          // Step 14: from close day at 09:00, prepare the workbook, or go on with one that waits or was cut off. A finished
          // month, or any other day, starts nothing.
          const month = closeDue(new Date(at).toISOString());
          if (month && env.COMPUTER && (await w.duties.get(tenant, CLOSE_DUTY))?.status === "active" && (await computerStore(db, tenant, () => new Date(at).toISOString()).latest(CLOSE_DUTY, month))?.status !== "done")
            await computerClient(env.COMPUTER, tenant).prepareClose(month);
          // Step 19: a payment she signed for is kept true, and made between its time and the cut-off, also after an outage.
          await moneyTick(w.money, tenant, trace);
          // Step 17: go on with what is under way at a partner's agent, then ask where asking is all that is left.
          await followPartners(w.partners, tenant);
          await askPartners(w.partners, tenant, (taskId) => dutyRun(w.gate, { orgId: tenant, dutyId: BILLS_DUTY, caseId: taskId, requestId: crypto.randomUUID() }), async (run) => billsBooks(await w.guarded(tenant), run, now()));
          const p = await w.policy(tenant, names[tenant] ?? tenant, now);
          if (p) {
            const x = await trace.run({ org: tenant, wake: "approval" }, () => carryOn(p, tenant), (y) => (y.done + y.asked + y.unknown ? { "bricks.outcome": `done ${y.done}, asked ${y.asked}, unknown ${y.unknown}`, "bricks.acted": true } : "nothing"));
            carried.done += x.done;
            carried.asked += x.asked;
            carried.unknown += x.unknown;
          }
        } catch (e) {
          console.log(JSON.stringify({ at: "tick", tenant, error: e instanceof Error ? e.name : "error" }));
        }
        // Step 19: on its own, so the alert that says a source is down still goes out when the work above stopped on it.
        try {
          if (env.WORKER_EMAIL && env.BETTER_AUTH_URL) {
            const left = await sendDueAlerts({ db, records: w.records, binding: env.WORKER_EMAIL, meter: w.meter, introduction: INTRODUCTION, now: () => new Date(at).toISOString() }, tenant, { company: names[tenant] ?? tenant, link: (id) => `${env.BETTER_AUTH_URL}/inbox${id ? `/${encodeURIComponent(id)}` : ""}` });
            emailed += left.filter((s) => s.result.status === "sent").length;
            // A second start of the same ladder fails on its id, so a tick that repeats reminds nobody twice.
            const ladders = env.APPROVAL_LADDER;
            if (ladders) await startReminders({ db, records: w.records, start: (p) => ladders.create({ id: ladderId(p), params: p }).catch((e: unknown) => console.log(JSON.stringify({ at: "ladder", tenant, error: e instanceof Error ? e.name : "error" }))) }, tenant, left);
          }
        } catch (e) {
          console.log(JSON.stringify({ at: "tick", tenant, error: e instanceof Error ? e.name : "error" }));
        }
        console.log(JSON.stringify({ at: "tick", tenant, ran: r.ran.filter((x) => x.tenant === tenant).length, ...waited, emailed, carried }));
      }
    } finally {
      await w.closeAll();
    }
  } finally {
    await db.end();
  }
}

/**
 * Step 3 of Part III: the watch, on its own Cron ten minutes behind the tick. It asks the records what must have run and the
 * store what is there. It tells an operator, never the owner, and changes nothing.
 */
export async function watch(scheduled: number, env: TriggerEnv, tell: (text: string) => Promise<void>): Promise<Alert[]> {
  const now = clockOf(env, () => scheduled)(), store = traceStore(env, { accountId: env.CLOUDFLARE_ACCOUNT_ID, readToken: env.OBSERVABILITY_READ_TOKEN }), db = neonTenantDb(env.DATABASE_URL), out: Alert[] = [];
  const after = Math.min(...POLICY.slos.map((x) => dueWindow(now, x.within_minutes).after));
  try {
    const parts = { records: createNeonRecords(db), duties: createNeonDutyStore(db), runs: createNeonScheduleStore(db) };
    for (const clock of tenants(env)) {
      const org = clock.tenant;
      try {
        if ((await principalOf(db, org))?.status !== "on") continue;
        const expected = await expectedBy(parts, clock, POLICY, now);
        const found = await store.read({ org, from: after - 60_000, to: now }).catch(() => undefined);
        out.push(...watchCompany({ org, policy: POLICY, now, expected, found }));
      } catch (e) {
        out.push({ slo: "watch", kind: "cannot-check", org, text: `the watch itself failed: ${e instanceof Error ? e.name : "error"}` });
      }
    }
  } finally {
    await db.end();
  }
  for (const a of out) {
    console.log(JSON.stringify({ at: "alert", ...a }));
    await tell(`${a.kind} (${a.org}): ${a.text}`).catch((e) => console.log(JSON.stringify({ at: "alert", sent: false, error: e instanceof Error ? e.name : "error" })));
  }
  return out;
}
