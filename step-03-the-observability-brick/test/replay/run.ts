// Step 9: one whole day through the worker, at simulated time. The sources publish the day's arrivals to the queue, the
// Cron wakes every 15 minutes, and at 08:15 every object the worker holds is thrown away and built again from the
// database, as after a crash. The worker is never told: nothing in an event, a prompt or a record says "replay".
import { onTick } from "../../src/triggers/tick.ts";
import { runBrief, type AskBrief } from "../../src/triggers/brief.ts";
import { createNeonScheduleStore } from "../../src/triggers/schedule-store.ts";
import { TenantClock } from "../../src/triggers/schedule.ts";
import { DISAGREEMENT_RULE } from "../../src/duties/disagreement-rule.ts";
import { DUTY, resume, type BillsDeps } from "../../src/duties/bills.ts";
import { confirm, requestChange } from "../../src/duties/duties.ts";
import { NADIA, NADIA_DUTIES } from "../../src/duties/nadia.ts";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import { interruptClassifier, type Proposer } from "../../src/interrupt/classify.ts";
import { INTERRUPT_RULES } from "../../src/interrupt/rules.ts";
import { correctionsFor } from "../../src/memory/corrections.ts";
import { createNeonCorrectionStore } from "../../src/memory/store.ts";
import { createNeonRecords } from "../../src/records/index.ts";
import type { SourcesClient } from "../../src/sources/client.ts";
import type { TenantDb } from "../../src/db/types.ts";
import { companyOf, guardSources, revokedFor } from "../../src/quarantine/guard.ts";
import { putAsideFor } from "../../src/quarantine/hold.ts";
import { principalOf, samplePrincipals } from "../../src/identity/principals.ts";
import { activeStops } from "../../src/stops/stops.ts";
import { createAllowance } from "../../src/allowance/allowance.ts";
import { allowanceGate, briefGate, deferredLine } from "../../src/allowance/gate.ts";
import { safetyLines } from "../../src/triggers/safety-lines.ts";
import { dayLog, type DayLog } from "../../src/evals/day.ts";
import type { Envelope } from "../../src/triggers/envelope.ts";
import { fakeSources } from "../duties/harness.ts";
import { fakeQueue, KEY, publish } from "../triggers/queue-harness.ts";
import { replay } from "../../sources/src/replay.ts";

/** The eval runner's view of a day: told what woke each run, and hands the run back untouched. */
export type RunOf = { wake: "schedule" | "event" | "restart"; dutyId: string; eventId: string; requestId?: string };
export type Observer = { run<T>(of: RunOf, f: () => Promise<T>, outcome: (x: T) => string): Promise<T> };
const watch = <T>(o: Observer | undefined, of: RunOf, f: () => Promise<T>, outcome: (x: T) => string) => (o ? o.run(of, f, outcome) : f());

export type DayModel = { classify: Proposer; propose: BillsDeps["propose"]; ask: AskBrief };
export const DAY = { tenant: "sunrise-bakery", date: "2027-03-03", restartAt: "2027-03-03T08:15:00+05:00" };
const QUARTER = 15 * 60_000;

export type DayRun = { log: DayLog; told: { taskId: string; revision: number }[]; restart: { reloaded: string[]; modelCalls: number; notifications: number } | null };

/** Everything the worker holds in memory, made from the database. Building it again is the restart. */
export function bootWorker(db: TenantDb, model: DayModel, clock: { t: number }, told: DayRun["told"], sourcesFor: () => SourcesClient = () => fakeSources(tenant), tenant: string = DAY.tenant, observer?: Observer) {
  const records = createNeonRecords(db, {}, { now: () => new Date(clock.t).toISOString() });
  const duties = createNeonDutyStore(db);
  // Step 12: the same guard the deployed worker has, on every simulated day.
  const now = () => new Date(clock.t).toISOString();
  const sources = guardSources(sourcesFor(), companyOf(samplePrincipals().find((p) => p.orgId === tenant)!), revokedFor(db, tenant, DUTY, now));
  const bills: BillsDeps = {
    orgId: tenant, records, duties, sources, putAside: putAsideFor(db, records, tenant, sources, () => {}), allowance: allowanceGate(createAllowance(db), records, tenant), propose: model.propose, rule: DISAGREEMENT_RULE,
    corrections: correctionsFor(createNeonCorrectionStore(db), duties, tenant, DUTY),
    interrupt: { rule: INTERRUPT_RULES.duties[DUTY], classify: interruptClassifier(model.classify) },
    privateWords: tenant === DAY.tenant ? ["Dr. Haroon", "Haroon"] : [], clock: () => new Date(clock.t).toISOString(),
    notify: (n) => told.push({ taskId: n.taskId, revision: n.revision }),
  };
  const runs = createNeonScheduleStore(db);
  const tick = (t: number) => onTick({ tenants: [TenantClock.parse({ tenant, timeZone: "Asia/Karachi" })], duties, runs, now: t, log: () => {}, run: async (r) => { if (r.duty === "morning-brief") await watch(observer, { wake: "schedule", dutyId: r.duty, eventId: `${r.duty}@${new Date(r.tick).toISOString()}` }, () => runBrief({ records, ask: model.ask, safety: safetyLines(db, tenant), allowance: { take: briefGate(createAllowance(db), records, tenant), deferred: () => deferredLine(records, tenant) } }, r), (x) => (x.written ? "brief" : "stopped")); } });
  return { records, duties, bills, tick };
}

/** Nadia's four duties, asked for and confirmed in her own words. Another company's owner confirms the same words. */
export async function setUpDuties(duties: ReturnType<typeof createNeonDutyStore>, owner: { orgId: string; userId: string; role: "owner" } = NADIA) {
  for (const d of NADIA_DUTIES) {
    if (await duties.get(owner.orgId, d.change.duty_id!)) continue;
    const r = await requestChange(duties, owner, d.change, d.words);
    if (!r.ok) throw new Error(r.reason);
    if (d.activateNow) await confirm(duties, owner, r.dutyId, r.version, "haan");
  }
}

const eventOf = (body: unknown): RunOf => {
  const e = body as Partial<Envelope>;
  return { wake: "event", dutyId: DUTY, eventId: String(e.source_event_id), requestId: e.request_id };
};

export async function runDay(db: TenantDb, model: DayModel, o: { sources?: () => SourcesClient; restart?: boolean; from?: string; to?: string; clock?: { t: number }; atRestart?: () => Promise<void>; /** Step 17: another day's arrivals, as read from a pack. */ items?: NonNullable<Parameters<typeof replay>[4]>["items"]; tenant?: string; date?: string; restartAt?: string; observer?: Observer } = {}): Promise<DayRun> {
  const tenant = o.tenant ?? DAY.tenant;
  const date = o.date ?? DAY.date;
  const from = Date.parse(o.from ?? `${date}T00:00:00+05:00`);
  const to = Date.parse(o.to ?? `${date}T23:45:00+05:00`);
  const clock = o.clock ?? { t: from };
  clock.t = from;
  const told: DayRun["told"] = [];
  let modelCalls = 0;
  const counted: DayModel = { classify: (...a) => (modelCalls++, model.classify(...a)), propose: (...a) => (modelCalls++, model.propose(...a)), ask: (...a) => (modelCalls++, model.ask(...a)) };

  const boot = () => bootWorker(db, counted, clock, told, o.sources, tenant, o.observer);
  let w = boot();
  await setUpDuties(w.duties, tenant === DAY.tenant ? NADIA : { orgId: tenant, userId: samplePrincipals().find((p) => p.orgId === tenant)!.accountable.userId, role: "owner" });
  const queue = fakeQueue();
  if (o.items) await replay(queue, tenant, { from: new Date(from).toISOString(), to: new Date(to + QUARTER).toISOString() }, KEY, { items: o.items });
  else await publish(queue, tenant, new Date(from).toISOString(), new Date(to + QUARTER).toISOString());
  let restart: DayRun["restart"] = null;
  for (let t = from; t <= to; t += QUARTER) {
    await queue.drain({ signingKey: KEY, isTenant: (x) => x === tenant, billsFor: () => w.bills, principalOf: (x) => principalOf(db, x), stops: (x, at) => activeStops(db, x, at), clock, around: (body, f) => watch(o.observer, eventOf(body), f, (r) => Object.entries(r).filter(([, n]) => n > 0).map(([k]) => k).join("+") || "nothing") }, t);
    clock.t = Math.max(clock.t, t);
    if (o.restart !== false && t === Date.parse(o.restartAt ?? DAY.restartAt)) {
      const before = { calls: modelCalls, told: told.length };
      await o.atRestart?.(); // step 15: the route changes here, and nothing else
      w = boot();
      const open = await watch(o.observer, { wake: "restart", dutyId: DUTY, eventId: `restart@${new Date(t).toISOString()}` }, () => resume(w.bills), (x) => `reloaded ${x.length}`);
      restart = { reloaded: open.map((x) => x.id), modelCalls: modelCalls - before.calls, notifications: told.length - before.told };
    }
    await w.tick(t);
  }
  if (queue.dlq.length) throw new Error(`${queue.dlq.length} event(s) failed every retry`);
  return { log: await dayLog(w.records, tenant), told, restart };
}

// ---------- recorded answers ----------
/** One run's answers, by a short hash of the prompt, so a recording can be replayed with no key. */
export type Recording = { provider: string; model: string; recordedAt: string; runs: { answers: Record<string, unknown>; outbound: unknown[] }[] };

export async function promptKey(kind: string, text: string): Promise<string> {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${kind}\n${text}`));
  return `${kind}:${[...new Uint8Array(b)].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

/** Wraps a live model so every answer (a refusal too) is kept as it came. */
export function recorder(m: DayModel, answers: Record<string, unknown>): DayModel {
  return {
    classify: async (s, u) => (answers[await promptKey("classify", u)] = await m.classify(s, u)) as Awaited<ReturnType<Proposer>>,
    propose: async (s, u) => (answers[await promptKey("propose", u)] = await m.propose(s, u)) as Awaited<ReturnType<BillsDeps["propose"]>>,
    ask: async (a, b) => (answers[await promptKey("brief", a)] = await m.ask(a, b)) as Awaited<ReturnType<AskBrief>>,
  };
}
export function replayed(answers: Record<string, unknown>): DayModel {
  const get = async <T>(kind: string, text: string): Promise<T> => {
    const a = answers[await promptKey(kind, text)];
    if (!a) throw new Error(`no recorded answer for this ${kind} prompt: the worker's prompt changed since the recording; record it again`);
    return structuredClone(a) as T;
  };
  return { classify: (_s, u) => get("classify", u), propose: (_s, u) => get("propose", u), ask: (a) => get("brief", a) };
}

/** Goes on with an interrupted day: a prompt it already has an answer for isn't asked again. */
export function continued(m: DayModel, had: Record<string, unknown>): DayModel {
  const or = async <T>(kind: string, text: string, ask: () => Promise<T>): Promise<T> => {
    const a = had[await promptKey(kind, text)];
    return a ? (structuredClone(a) as T) : ask();
  };
  return { classify: (s, u) => or("classify", u, () => m.classify(s, u)), propose: (s, u) => or("propose", u, () => m.propose(s, u)), ask: (a, b) => or("brief", a, () => m.ask(a, b)) };
}

/** After one stop (a daily limit) nothing more is asked: the queue's retries would only meet the same limit. */
export function stopOnce(m: DayModel, stop: { why?: string }): DayModel {
  const once = async <T>(ask: () => Promise<T>): Promise<T> => {
    if (stop.why) throw new Error(stop.why);
    try {
      return await ask();
    } catch (e) {
      stop.why = e instanceof Error ? e.message : "error";
      throw e;
    }
  };
  return { classify: (s, u) => once(() => m.classify(s, u)), propose: (s, u) => once(() => m.propose(s, u)), ask: (a, b) => once(() => m.ask(a, b)) };
}
