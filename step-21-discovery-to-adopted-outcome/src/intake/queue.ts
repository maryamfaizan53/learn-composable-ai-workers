// Step 6: the queue consumer, the worker's only entry for source events. For each message: open the envelope (the
// signature and the tenant are re-checked before any data is touched), work out the event key, claim it (dedupe runs
// first, before the duty gate, the sources or any model call), and hand the event to the duty that watches it.
// A failure retries the message; the queue's dead-letter queue keeps what failed every retry. A message that is not a
// valid envelope is never retried: it is acknowledged and counted as rejected.
import { SourceBroken, SourceDown } from "../sources/client.ts";
import { BROKEN, brokenEntry } from "../sources/broken.ts";
import { DUTY as BILLS, onBankRow, onMessage, paperDisagrees, type BillsDeps, type Event } from "../duties/bills.ts";
import { open, type Envelope } from "./envelope.ts";
import type { IntakeLog } from "./log.ts";
import { receive } from "./receive.ts";
import { EVENT_IDENTITY, eventKey, sourceEventId, sourceOf } from "./event-identity.ts";
import { deliverAfterQuietHours } from "../inbox/quiet-hours.ts";
import { LEASE_MS } from "./event-keys.ts";
import { SpendingStop } from "../identity/spending.ts";
import { spendKeyOf } from "../identity/spending.ts";
import { revokedSources, SOURCE_OF, spendingStop, type Stop } from "../stops/stops.ts";
import { suspect } from "../quarantine/guard.ts";
import { stoppedEntry, switchedOffEntry } from "../identity/stopped.ts";
import { NoModelStop, noModelEntry, whyWaiting } from "../switch/stop.ts";
import { AllowanceStop, limitEntry, noAddOnEntry } from "../allowance/allowance.ts";
import { waitsFor } from "../allowance/gate.ts";
import { START } from "../contracts/authorize.ts";
import { errorType, type Tracer } from "../observability/tracer.ts";
import { failed, gravest, quiet, review, sealed, type RoleResult } from "../results/make.ts";
import type { ResultStore } from "../results/store.ts";
import { taskIdFor } from "../duties/bills.ts";
import { BRIEF } from "../inbox/interrupt/classes.ts";
import type { DutyRuns } from "../duties/runs.ts";
import { RunStopped } from "../contracts/runtime-port.ts";

export type QueueMessage = { id: string; body: unknown; attempts: number; ack(): void; retry(o?: { delaySeconds?: number }): void };
export type IntakeDeps = {
  signingKey: string;
  isTenant: (tenant: string) => boolean | Promise<boolean>;
  /** The bills duty's dependencies for one tenant: the tenant is the envelope's, after it was checked. */
  billsFor: (tenant: string) => BillsDeps | Promise<BillsDeps>;
  /**
   * Step 10: the worker's principal at the envelope's company, read after the tenant was checked and never taken from the
   * producer. No principal: the event is refused and ends in the dead-letter queue. Switched off: the event waits.
   */
  principalOf?: (tenant: string) => Promise<{ id: string; status: "on" | "off" } | undefined>;
  /** Step 12: what is stopped at this company, from the database, read for every event before it is claimed. */
  stops?: (tenant: string, now: string) => Promise<Stop[]>;
  /** Step 13: told of every message that was taken in, after it was handled. It may start a visit; it can change nothing here. */
  arrived?: (tenant: string, item: { from?: string; summary: string }, now: string) => Promise<void>;
  /** Step 15: may some model do the bills duty's work for this company now? Asked before waiting work is taken up; it sends nothing. */
  modelReady?: (tenant: string) => Promise<boolean>;
  /** The worker's own clock (simulated in tests). */
  now: () => string;
  log?: (line: Record<string, unknown>) => void;
  /** Step 5 of Part III: how each run ended, one checked result for every event taken in. */
  results?: ResultStore;
  /** Step 8 of Part III: every delivery is written down, and what intake decided about it. */
  arrivals?: IntakeLog;
  /** Step 12 of Part III: the work runs on the company's runtime. Absent in tests of intake alone: it runs right here. */
  runs?: DutyRuns;
  /** Step 3 of Part III: every event taken in leaves one trace, whatever became of it. */
  trace?: Tracer;
};
export type IntakeReport = { handled: number; duplicates: number; routine: number; skipped: number; rejected: number; retried: number; tasksCreated: number; revised: number; asked: number; waiting: number; quarantined: number };

export async function handleBatch(messages: readonly QueueMessage[], d: IntakeDeps): Promise<IntakeReport> {
  const none = (): IntakeReport => ({ handled: 0, duplicates: 0, routine: 0, skipped: 0, rejected: 0, retried: 0, tasksCreated: 0, revised: 0, asked: 0, waiting: 0, quarantined: 0 });
  const r = none();
  // Step 12: every line about a company's events carries that company, and no line mixes two.
  const per = new Map<string, IntakeReport>();
  const log = d.log ?? ((l) => console.log(JSON.stringify(l)));
  for (const m of messages) {
    const opened = await open(m.body, d.signingKey, d.isTenant);
    if (!opened.ok) {
      r.rejected++;
      log({ at: "intake", rejected: opened.reason, message: m.id }); // no tenant, no data, no retry
      m.ack();
      continue;
    }
    const { tenant, request_id } = opened.envelope;
    const mine = per.get(tenant) ?? none();
    per.set(tenant, mine);
    try {
      const out = await handleOne(opened.envelope, d, m.attempts);
      if (opened.envelope.kind === "message" && !["quarantined", "waiting"].includes(out)) {
        const { from, summary } = opened.envelope.item as { from?: string; summary?: string };
        await d.arrived?.(tenant, { ...(from ? { from } : {}), summary: summary ?? "" }, d.now()).catch((e) => log({ at: "intake", tenant, arrived: e instanceof Error ? e.name : "error" }));
      }
      for (const x of [r, mine]) { x[out]++; x.handled++; }
      m.ack();
    } catch (e) {
      if (e instanceof StillProcessing) {
        // Another delivery holds the claim: come back after its lease, when a crashed claim can be taken again.
        for (const x of [r, mine]) x.retried++;
        m.retry({ delaySeconds: e.delaySeconds });
        continue;
      }
      for (const x of [r, mine]) x.retried++;
      log({ at: "intake", tenant, request: request_id, retry: m.id, attempts: m.attempts, error: e instanceof Error ? e.name : "error" });
      m.retry({ delaySeconds: Math.min(300, 2 ** m.attempts * 5) });
    }
  }
  for (const [tenant, x] of per) log({ at: "intake", tenant, ...x });
  return r;
}

export class StillProcessing extends Error {
  readonly delaySeconds: number;
  constructor(delaySeconds: number) {
    super("the event is being handled by another delivery");
    this.delaySeconds = delaySeconds;
  }
}

export type Outcome = "waiting" | "duplicates" | "routine" | "skipped" | "tasksCreated" | "revised" | "asked" | "quarantined";

/** A source that gives no answer is asked again by the queue this often before the owner hears of it: a short gap isn't news. */
const DOWN_ATTEMPTS = 3;

/** Step 19: wherever a broken source is met, the event waits with its envelope, and she is told once a day per source. */
export async function handleOne(env: Envelope, d: IntakeDeps, attempts = Infinity): Promise<Outcome> {
  const { trace } = d;
  const seen: Seen = {};
  const once = () => throughTheDoor(env, d, attempts, seen);
  if (!trace) return ended(env, d, seen, once);
  return trace.run({ org: env.tenant, wake: "event", dutyId: env.duty ?? BILLS, eventId: (env.item as { source_id?: string }).source_id ?? env.source_event_id, requestId: env.request_id, arrivedAt: env.arrived_at }, async () => {
    const out = await ended(env, d, seen, once);
    // Read from the records, so the trace says what was recorded. If it can't be read, the event is handled all the same.
    const events = (await d.billsFor(env.tenant)).records.events;
    const got = seen.key ? await events.outcome(env.tenant, seen.key).catch(() => undefined) : undefined;
    // A bank row belongs to no task but can revise some. A trace names one: the first. All of them are in the records.
    const task = got?.taskId ?? (seen.key && out !== "tasksCreated" ? (await events.changed(env.tenant, seen.key).catch(() => []))[0] : undefined);
    const x = got?.decision;
    trace.note({ "bricks.outcome": out, "bricks.acted": out === "tasksCreated" || out === "revised", "bricks.case_id": task, ...(out === "duplicates" ? {} : { "bricks.interruption": seen.told ? "notify-now" : x?.action, "bricks.event_class": x?.class ?? undefined, "bricks.decided_by": x?.by }) });
    return out;
  });
}

const TYPE: Record<Envelope["kind"], string> = { message: "email", bank_row: "bank-row", document_change: "document-change", calendar_change: "calendar-change" };
/** Step 8 of Part III: the envelope is a verified event from here on. A copy of what is done stops here and wakes nothing. */
async function throughTheDoor(env: Envelope, d: IntakeDeps, attempts: number, seen: Seen): Promise<Outcome> {
  const { duty, key, item, id } = named(env), source = sourceOf(env.kind)!, now = d.now();
  const events = async () => (await d.billsFor(env.tenant)).records.events;
  const r = await receive<Outcome>({ ...(d.arrivals ? { log: d.arrivals } : {}), note: (x) => d.trace?.note({ "bricks.intake": x }) }, {
    version: 1, orgId: env.tenant, source, sender: { verified_by: "signed-envelope", id: item.from ?? `the ${source} feed` }, eventId: key.slice(duty.length + source.length + 2), type: TYPE[env.kind], dutyId: duty,
    occurredAt: iso(item.at ?? env.arrived_at), receivedAt: iso(now), late: false, payload: env.item,
  }, {
    raw: env,
    claim: async () => {
      if (!id.ok) return "new"; // it says no ID of its own, so nobody can say that it is a copy
      const k = await events();
      if ((await k.state(env.tenant, key))?.status !== "done") return "new"; // the duty claims it for itself, after what is stopped was looked at
      await k.claim(env.tenant, key, duty, Date.parse(now), LEASE_MS); // counts the copy
      return "duplicate";
    },
    wake: async () => {
      const work = () => handleSafely(env, d, attempts, seen), sourceId = item.source_id ?? env.source_event_id;
      const out = await (d.runs?.event({
        orgId: env.tenant, dutyId: duty, requestId: env.request_id, eventKey: key, source: sourceId, taskId: taskIdFor(sourceId), text: `${item.summary ?? ""} ${item.content ?? ""}`,
        kind: env.kind === "message" || env.kind === "bank_row" ? env.kind : "other", at: iso(now),
      }, async () => { const value = await work(); return { value, ...(seen.result ? { result: sealed(seen.result) } : {}) }; }) ?? work());
      if (out === "waiting") return { value: out, decision: "parked" };
      if (out === "duplicates") return { value: out, decision: "duplicate" };
      const x = (await (await events()).outcome(env.tenant, key).catch(() => undefined))?.decision;
      return { value: out, ...(x?.action === "skipped" || x?.by === "intake" ? { decision: "unwanted" as const } : {}), ...(x?.reasons.length ? { detail: `${x.by}: ${x.reasons[0]}` } : {}) };
    },
  });
  if (r.claimed === "held") { seen.held = true; return "waiting"; } // step 20: nothing woke, and a person decides
  if (r.claimed === "duplicate") seen.key = key;
  return r.value ?? "duplicates";
}
const iso = (t: string) => new Date(t).toISOString();
/** The event's key under my identity rule. An item without an ID of its own is known by its place in the feed. */
function named(env: Envelope) {
  const item = env.item as Item, duty = env.duty ?? BILLS, sourceId = item.source_id ?? env.source_event_id;
  const id = sourceEventId({ kind: env.kind, source_id: sourceId, message_id: item.message_id, version: item.version, at: item.at ?? env.arrived_at });
  return { item, duty, sourceId, id, key: id.ok ? eventKey(duty, id.source, id.id) : `${duty}/${sourceOf(env.kind)}/no-id/${sourceId}` };
}
type Item = { source_id?: string; message_id?: string; at?: string; summary?: string; from?: string; routine?: boolean; amount?: number; version?: string; content?: string };
type Seen = { held?: boolean; key?: string; told?: boolean; result?: RoleResult };

/** What each ending is, when no task said more. Being quiet is a result, with its reason from the records. */
async function endOf(out: Outcome, env: Envelope, d: IntakeDeps, seen: Seen): Promise<RoleResult> {
  if (seen.result) return seen.result;
  if (out === "duplicates") return quiet("a copy of an event already handled");
  if (out === "quarantined") return review("out-of-scope", "put aside: it showed signs of an attack");
  if (out === "asked") return review("unsure", "I can't tell whether it is new or a copy, so I asked the owner");
  const why = seen.key ? (await (await d.billsFor(env.tenant)).records.events.outcome(env.tenant, seen.key).catch(() => undefined))?.decision?.reasons.join("; ") : undefined;
  if (out === "waiting") return failed("waiting", why || "the work is stopped and waits with its event");
  // A task was made or changed and nothing said what it holds: that is a fault, never a quiet run.
  if (out === "tasksCreated" || out === "revised") return failed("error", "the run changed a task and gave no result");
  return quiet(why || "nothing in it was for anyone");
}
/** Ends a run in its one result, written down whatever happened. The work itself never fails because of it. */
async function ended(env: Envelope, d: IntakeDeps, seen: Seen, f: () => Promise<Outcome>): Promise<Outcome> {
  const keep = async (r: RoleResult) => {
    const x = sealed(r);
    d.trace?.note({ "bricks.result.status": x.status, "bricks.result.code": "code" in x ? x.code : undefined });
    const caseId = x.status === "completed" && x.payload.kind === "options" ? x.payload.task : null;
    await d.results?.save(env.tenant, { duty: env.duty ?? BILLS, wake: "event", eventId: (env.item as { source_id?: string }).source_id ?? env.source_event_id, caseId, result: x }, d.now()).catch((e) => console.log(JSON.stringify({ at: "result", tenant: env.tenant, saved: false, error: errorType(e) })));
  };
  let out: Outcome;
  try {
    out = await f();
  } catch (e) {
    await keep(failed("error", errorType(e)));
    throw e;
  }
  if (!seen.held) await keep(await endOf(out, env, d, seen)); // step 20: nothing ran, so there is no result
  return out;
}
async function handleSafely(env: Envelope, d: IntakeDeps, attempts = Infinity, seen: Seen = {}): Promise<Outcome> {
  try {
    return await handleKnown(env, d, seen);
  } catch (e) {
    if (!(e instanceof SourceBroken) || !seen.key || (e instanceof SourceDown && attempts < DOWN_ATTEMPTS)) throw e;
    const item = env.item as { source_id?: string; summary?: string; at?: string }, { records } = await d.billsFor(env.tenant), now = d.now();
    await records.events.decide(env.tenant, seen.key, { sourceId: item.source_id ?? env.source_event_id, summary: item.summary ?? "", arrivedAt: item.at ?? env.arrived_at, decidedAt: now, class: null, by: "sources", action: "waiting", reasons: [e.message] });
    await records.stopWork(env.tenant, { duty: env.duty ?? BILLS, spendKey: null, at: now, why: `${BROKEN}${e.message}`, entry: brokenEntry(e.tool, item.summary ?? "", now), waiting: { eventKey: seen.key, envelope: env } });
    return "waiting";
  }
}

async function handleKnown(env: Envelope, d: IntakeDeps, seen: Seen): Promise<Outcome> {
  const { item, id, key } = named(env);
  if (!id.ok && !(id.source && EVENT_IDENTITY.no_id === "ask-owner")) throw new Error(id.reason);
  const given = await d.billsFor(env.tenant);
  const run = given.run.with({ dutyId: env.duty ?? BILLS, eventId: item.source_id ?? env.source_event_id, requestId: env.request_id });
  const bills: BillsDeps = { ...given, run, notify: (n) => { seen.told = true; given.notify?.(n); }, result: (r) => { seen.result = gravest(seen.result, r); } };
  const now = d.now();
  seen.key = key;
  if (d.principalOf) {
    const p = await d.principalOf(env.tenant);
    if (!p) throw new Error("no worker principal at this company");
    if (p.status === "off") {
      await bills.records.stopWork(env.tenant, { duty: BILLS, spendKey: null, at: now, why: "the worker is switched off", off: true, entry: switchedOffEntry(now), waiting: { eventKey: key, envelope: env } });
      return "waiting";
    }
  }
  const source = item.source_id ?? env.source_event_id;
  const duty = env.duty ?? BILLS;
  const item2 = suspect({ ...(env.item as object), source_id: source, summary: item.summary ?? "", at: item.at ?? env.arrived_at }, env.kind);
  const decision = (by: string, action: "never" | "quarantined" | "waiting", reasons: string[], summary = item.summary ?? "") => ({ sourceId: source, summary, arrivedAt: item.at ?? env.arrived_at, decidedAt: now, class: null, by, action, reasons });
  // Step 12: what is stopped comes first, before the claim: a stopped event is never half taken.
  const stops = (await d.stops?.(env.tenant, now)) ?? [];
  if (revokedSources(stops.filter((s) => s.duty === null), duty).includes(SOURCE_OF[env.kind])) {
    const s = SOURCE_OF[env.kind];
    await bills.records.stopWork(env.tenant, { duty, spendKey: null, at: now, why: `${s} is disconnected`, entry: { actionKey: `disconnected:${s}:${stops.find((x) => x.target === s)!.id}`, taskId: null, revision: null, kind: "stopped", text: `You disconnected my access to your ${s}, so I read nothing from it and what arrives waits. Don't act on the options in an open task: I can't check them. Connect it again at /sources.`, deliverAt: deliverAfterQuietHours(now, { from: "22:00", to: "07:00" }, false) }, waiting: { eventKey: key, envelope: env } });
    return "waiting";
  }
  // Step 4 of Part III: the run itself is asked first. Past the day's number it waits, and the next day takes it up.
  const start = await run.check({ name: START }, { fresh: true });
  if (start.decision === "deny" && start.rule === "runs-per-day") {
    await bills.records.stopWork(env.tenant, { duty, spendKey: null, at: now, why: start.reason, entry: { actionKey: `runs-per-day:${duty}:${now.slice(0, 10)}`, taskId: null, revision: null, kind: "stopped", text: `${start.reason}, so what arrives now waits until tomorrow. Please look at your mailbox and bank yourself today.`, deliverAt: now }, waiting: { eventKey: key, envelope: env } });
    return "waiting";
  }
  if (!id.ok) return askOwner(env, bills, key, id.reason, item.summary ?? "", now);
  // Documents and calendar changes: no duty acts on them yet (chase-missing and keep-close-moving stay drafts
  // until step 11), so they are claimed and marked done, once, with no task.
  // Step 7: with interruption rules, the worker never reads the fixture's routine flag: it classifies every message.
  const routine = !bills.interrupt && item.routine;
  if (env.kind === "document_change" || env.kind === "calendar_change" || routine) {
    const c = await bills.records.events.claim(env.tenant, key, env.duty ?? BILLS, Date.parse(now), bills.leaseMs ?? LEASE_MS);
    if (c.kind === "duplicate") return stillProcessing(c.status, bills);
    if (await bills.putAside?.(key, duty, item2, now)) {
      await bills.records.events.decide(env.tenant, key, decision("quarantine", "quarantined", ["put aside: it showed signs of an attack"]));
      await bills.records.events.done(env.tenant, key);
      return "quarantined";
    }
    const differs = env.kind === "document_change" && item.source_id ? await paperDisagrees(bills, item.source_id, now) : undefined;
    if (differs) {
      const sourceId = item.source_id!;
      await bills.records.events.decide(env.tenant, key, { sourceId, summary: item.summary ?? "", arrivedAt: item.at ?? env.arrived_at, decidedAt: now, class: BRIEF, by: "intake", action: "brief", reasons: ["it disagrees with a paper she already has"] });
      await bills.records.keepForBrief(env.tenant, key, { duty: BILLS, class: BRIEF, summary: differs, sourceId, arrivedAt: item.at ?? env.arrived_at });
      return "skipped";
    }
    await bills.records.events.decide(env.tenant, key, { sourceId: item.source_id ?? env.source_event_id, summary: item.summary ?? "", arrivedAt: item.at ?? env.arrived_at, decidedAt: now, class: null, by: "intake", action: "never", reasons: [routine ? "marked routine by the source" : "a change the duties read when they need it; no duty acts on it"] });
    await bills.records.events.done(env.tenant, key);
    return routine ? "routine" : "skipped";
  }
  const held = spendingStop(stops, duty, spendKeyOf(source));
  if (held) {
    // Reading for signs costs nothing, so a warning never waits for money: only the work does.
    if (env.kind === "message") await bills.putAside?.(key, duty, item2, now);
    await bills.records.stopWork(env.tenant, { duty, spendKey: held.spendKey, at: now, why: "a spending limit was reached", entry: stoppedEntry(held, item.summary ?? "", now), waiting: { eventKey: key, envelope: env } });
    return "waiting";
  }
  const event: Event = { key, source_id: item.source_id ?? env.source_event_id, kind: env.kind, summary: item.summary ?? "", at: item.at ?? env.arrived_at, ...(item.from ? { from: item.from } : {}), ...(item.routine !== undefined && !bills.interrupt ? { routine: item.routine } : {}), ...(typeof item.amount === "number" ? { amountPkr: Math.abs(item.amount) } : {}), ...(item.content ? { text: item.content } : {}) };
  try {
    if (env.kind === "message") {
      const o = await onMessage(bills, event, now);
      if (o.duplicate) return stillProcessing(o.duplicate, bills);
      return o.quarantined ? "quarantined" : o.created ? "tasksCreated" : o.revised ? "revised" : "skipped";
    }
    const o = await onBankRow(bills, event, now);
    if (o.duplicate) return stillProcessing(o.duplicate, bills);
    return o.revised.length ? "revised" : o.opened ? "tasksCreated" : o.quarantined ? "quarantined" : "skipped";
  } catch (e) {
    if (e instanceof NoModelStop) {
      // Step 15: no model her policy allows can do this. The event waits with its envelope, and she is asked once a day.
      await bills.records.events.decide(env.tenant, key, { sourceId: event.source_id, summary: event.summary, arrivedAt: event.at, decidedAt: now, class: null, by: "port", action: "waiting", reasons: [`${e.kind}: ${e.message}`] });
      await bills.records.stopWork(env.tenant, { duty: e.duty, spendKey: spendKeyOf(source), at: now, why: whyWaiting(e), entry: noModelEntry(e.duty, e.kind, event.summary, now), waiting: { eventKey: key, envelope: env } });
      return "waiting";
    }
    if (e instanceof AllowanceStop) {
      // Step 18: the month's checks are used up and nothing in it is urgent. It waits with its envelope; she is told once.
      const entry = e.reason === "limit" ? limitEntry(e, event.summary, now) : noAddOnEntry(e.period, now);
      const decided = { sourceId: event.source_id, summary: event.summary, arrivedAt: event.at, decidedAt: now, class: null, by: "allowance", reasons: [e.message] };
      if (e.reason === "no-add-on") {
        await bills.records.events.decide(env.tenant, key, { ...decided, action: "skipped" });
        await bills.records.addInboxEntry(env.tenant, entry);
        await bills.records.events.done(env.tenant, key);
        return "skipped";
      }
      await bills.records.events.decide(env.tenant, key, { ...decided, action: "waiting" });
      await bills.records.stopWork(env.tenant, { duty, spendKey: null, at: now, why: waitsFor(e), entry, waiting: { eventKey: key, envelope: env } });
      return "waiting";
    }
    if (e instanceof RunStopped) {
      // Step 12: the run used up its turns, its time or its money. What it had begun is dropped, and it isn't tried again by itself.
      await bills.records.events.decide(env.tenant, key, { sourceId: event.source_id, summary: event.summary, arrivedAt: event.at, decidedAt: now, class: null, by: "runtime", action: "skipped", reasons: [e.message] });
      await bills.records.addInboxEntry(env.tenant, { actionKey: `run-stopped:${key}`, taskId: null, revision: null, kind: "stopped", text: `I stopped working on this: ${event.summary || event.source_id}. It reached the limit for one piece of work (${e.message}), so I did nothing with it. Please look at it.`, deliverAt: deliverAfterQuietHours(now, { from: "22:00", to: "07:00" }, false) });
      await bills.records.events.done(env.tenant, key);
      seen.result = failed("runtime-error", e.message);
      return "skipped";
    }
    if (!(e instanceof SpendingStop)) throw e;
    // Step 10: a limit. The event waits with its envelope, and the owner is told once for this limit.
    await bills.records.events.decide(env.tenant, key, { sourceId: event.source_id, summary: event.summary, arrivedAt: event.at, decidedAt: now, class: null, by: "meter", action: "waiting", reasons: [e.message] });
    await bills.records.stopWork(env.tenant, { duty: e.stop.duty, spendKey: e.stop.spendKey, at: now, why: e.message, entry: stoppedEntry(e.stop, event.summary, now), waiting: { eventKey: key, envelope: env } });
    return "waiting";
  }
}

/**
 * Step 6 design call: an item its source gave no ID can't be told from a copy, so the worker doesn't decide. It does
 * nothing with it and asks the owner, once per item, after her quiet hours.
 */
async function askOwner(env: Envelope, bills: BillsDeps, key: string, why: string, summary: string, now: string): Promise<"asked"> {
  const text = `I can't tell whether this is new or a copy (${why}), so I did nothing with it: ${summary || "no summary"}. Please look at it.`;
  await bills.records.addInboxEntry(env.tenant, { actionKey: `${key}:ask`, taskId: null, revision: null, kind: "stopped", text, deliverAt: deliverAfterQuietHours(now, { from: "22:00", to: "07:00" }, false) });
  await bills.records.keepForBrief(env.tenant, key, { duty: env.duty ?? BILLS, class: "for-the-brief", summary: `${summary} (${why}: is it new?)`, sourceId: (env.item as { source_id?: string }).source_id ?? env.source_event_id, arrivedAt: env.arrived_at });
  return "asked";
}

function stillProcessing(status: "done" | "processing", bills: BillsDeps): "duplicates" {
  if (status === "processing") throw new StillProcessing(Math.ceil((bills.leaseMs ?? LEASE_MS) / 1000) + 1);
  return "duplicates";
}
