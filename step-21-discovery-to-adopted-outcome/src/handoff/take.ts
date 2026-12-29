// Taking a handoff in (step 16). It is an event like any other: it is known by its row in the company's own record, it goes through
// receive(), once, and it wakes a run of the receiving worker. Then, in order: the sender's right to be heard, the stops, the
// revision, the receiver's own authorize(), the work. Every no is typed and goes back on the record. What the sender checked is
// never asked about, because it is no reason for this worker to act.
import { START } from "../contracts/authorize.ts";
import { EVENT_VERSION, intakeKey, type WorkerEvent } from "../contracts/event.ts";
import { HANDOFF_VERSION, parentOf, readMessage, traceIdOf, type Answer, type Handoff, type RefusalCode, type Work } from "../contracts/handoff.ts";
import type { DutyRuns } from "../duties/runs.ts";
import { LEASE_MS } from "../intake/event-keys.ts";
import type { IntakeLog } from "../intake/log.ts";
import { receive } from "../intake/receive.ts";
import { canonical } from "../records/dsor/policy/hash.ts";
import type { HandoffRow } from "../records/ssor/handoffs.ts";
import { quiet, sealed, type RoleResult } from "../results/make.ts";
import type { ResultStore } from "../results/store.ts";
import { dutyRun, type GateDeps, type Run } from "../role/gate.ts";
import { whyHalted } from "../stop/switch.ts";
import { activeStops, whyStopped } from "../stops/stops.ts";
import { LIMITS, ME, overBudget, tellPerson, type HandoffDeps } from "./deps.ts";
import { enqueue } from "./queue.ts";
import { handOff } from "./send.ts";

export type Did = { answer: Answer; result: RoleResult };
export type TakeDeps = HandoffDeps & {
  gate: GateDeps; runs: DutyRuns; arrivals: IntakeLog; results: ResultStore;
  /** Is this a company this worker serves? */
  serves(orgId: string): boolean;
  /** What this worker does with each kind it takes: the duty it falls under, the action its own contract must allow, and the work. */
  does?: Partial<{ [K in Work["kind"]]: { duty: string; action: string; work(h: Handoff, run: Run): Promise<Did> } }>;
  /** For the sender: does the work still hold on the task as it is now? Undefined: no, so nothing more is sent. */
  again?(h: Handoff): Promise<Work | undefined>;
  /** For the sender: the wait for this answer may end. */
  settled?(h: Handoff): Promise<void>;
};
/** `held`: another delivery has it right now, so it comes back later. */
export type Taken = "done" | "refused" | "duplicate" | "held" | "again" | "told";
/** The queue tries it again, and in the end its dead-letter queue has it. It is never taken as done. */
export class NotOurs extends Error {}
/** The work's own no, when the record doesn't bear out what was asked. */
export class CantDo extends Error {
  readonly code: RefusalCode;
  constructor(code: RefusalCode, reason: string) { super(reason); this.code = code; }
}

export async function take(d: TakeDeps, body: unknown): Promise<Taken> {
  const m = readMessage(body);
  if (!m.ok) throw new NotOurs(m.reason);
  const orgId = m.message.is === "handoff" ? m.message.handoff.envelope.orgId : m.message.orgId, id = m.message.is === "handoff" ? m.message.handoff.id : m.message.id;
  if (!d.serves(orgId)) throw new NotOurs("not a company this worker serves");
  const row = await d.record.get(orgId, id);
  if (!row) throw new NotOurs("this company's record has no such handoff, so we never sent it");
  if (m.message.is === "answered") return answered(d, row);
  if (canonical(row.handoff) !== canonical(m.message.handoff)) throw new NotOurs("it isn't the handoff that is on the record");
  return handed(d, row);
}

const eventOf = (h: Handoff, duty: string, id: string, type: string, now: string): WorkerEvent => ({
  version: EVENT_VERSION, orgId: h.envelope.orgId, source: "handoff", sender: { verified_by: "company-record", id: type === "answer" ? h.to : h.from.worker }, eventId: id, type, dutyId: duty,
  occurredAt: new Date(now).toISOString(), receivedAt: new Date(now).toISOString(), late: false, payload: { id: h.id, kind: h.work.kind, task: h.task.id, revision: h.task.revision },
});
async function once<T>(d: TakeDeps, e: WorkerEvent, work: (key: string) => Promise<T>): Promise<T | "duplicate" | "held"> {
  const key = intakeKey(e), org = e.orgId;
  const r = await receive<T>({ log: d.arrivals, note: (x) => d.trace?.note({ "bricks.intake": x }) }, e, {
    claim: async () => { const c = await d.records.events.claim(org, key, e.dutyId, Date.parse(d.now()), LEASE_MS); return c.kind === "claimed" ? "new" : c.status === "done" ? "duplicate" : "busy"; },
    wake: async () => { const value = await work(key); await d.records.events.done(org, key); return { value }; },
  });
  return r.value ?? (r.claimed === "busy" ? "held" : "duplicate");
}

async function handed(d: TakeDeps, row: HandoffRow): Promise<Taken> {
  const h = row.handoff, org = h.envelope.orgId, does = d.does?.[h.work.kind];
  if (h.to !== ME || !does || !LIMITS?.takes.includes(h.work.kind)) throw new NotOurs(`the ${ME} takes no work of the kind ${h.work.kind} sent to ${h.to}`);
  const go = () => once(d, eventOf(h, does.duty, h.id, "handoff", d.now()), async (key): Promise<Taken> => {
    // A worker that stopped after it answered: the answer stands, and only the word that it is there is sent again.
    const done = row.answer ?? (await d.record.get(org, h.id))?.answer;
    const x = done ? undefined : await d.runs.event<Did>({ orgId: org, dutyId: does.duty, requestId: h.envelope.requestId, eventKey: key, source: h.id, taskId: h.id, text: "", kind: "other", at: new Date(d.now()).toISOString() }, async () => {
      const value = await decide(d, h, does, row.status);
      return { value, result: value.result };
    });
    const answer = done ?? x!.answer;
    if (x) {
      await d.records.events.decide(org, key, { sourceId: h.id, summary: `${h.work.kind} from the ${h.from.worker}`, arrivedAt: row.sentAt, decidedAt: d.now(), class: null, by: "code", action: "never", reasons: [answer.status === "refused" ? `${answer.code}: ${answer.reason}` : "done"] });
      await d.results.save(org, { duty: does.duty, wake: "handoff", eventId: h.id, caseId: h.task.id, result: x.result }, d.now());
      d.trace?.note({ "bricks.outcome": answer.status === "refused" ? answer.code : "done", "bricks.acted": answer.status === "done", "bricks.result.status": x.result.status, "bricks.case_id": h.task.id });
    }
    await enqueue(d.queues, h.from.worker, { is: "answered", orgId: org, id: h.id, to: h.from.worker });
    return answer.status;
  });
  const out = await (d.trace ? d.trace.run({ org, wake: "handoff", dutyId: does.duty, eventId: h.id, requestId: h.envelope.requestId, arrivedAt: row.sentAt, from: { traceId: traceIdOf(h.traceparent), parentSpan: parentOf(h.traceparent), handoff: h.id } }, go) : go());
  return out;
}

/** Only what this worker sees for itself decides. The refusal is on the record before anyone is told. */
async function decide(d: TakeDeps, h: Handoff, does: NonNullable<NonNullable<TakeDeps["does"]>[Work["kind"]]>, status: HandoffRow["status"]): Promise<Did> {
  const org = h.envelope.orgId, now = d.now();
  const no = async (code: RefusalCode, reason: string): Promise<Did> => {
    const a = (await d.record.answer(org, { version: HANDOFF_VERSION, status: "refused", id: h.id, by: ME, code, reason: reason.slice(0, 1000) }, now)).answer!;
    return { answer: a, result: sealed(code === "not-allowed" ? { version: 1, status: "refused", code: "not-allowed", reason } : quiet(`refused, ${code}: ${reason}`)) };
  };
  const run = dutyRun(d.gate, { orgId: org, dutyId: does.duty, eventId: h.id, caseId: h.task.id, requestId: h.envelope.requestId });
  const here = await d.record.worker(org, ME);
  if (here !== "on") return no(here ? "stopped-worker" : "unknown-worker", here ? `the ${ME} is switched off` : `this company has no ${ME}`);
  // Step 20: this worker's own switch. The other worker's says nothing here.
  const stop = (await whyHalted(d.db, org, ME)) ?? whyStopped(await activeStops(d.db, org, now), does.duty, h.task.id);
  if (stop) return no("stopped-worker", stop);
  if (status !== "sent" || Date.parse(now) >= Date.parse(h.deadline)) return no("too-late", "it came after its deadline, so a person has been told already");
  if (h.hops > LIMITS!.hop_limit) return no("hop-limit", `it was handed over more than ${LIMITS!.hop_limit} times`);
  const t = await d.records.task(org, h.task.id);
  if (!t || t.status !== "open") return no("stale-revision", "that task isn't open any more");
  if (t.currentRevision !== h.task.revision) return no("stale-revision", `it was decided on revision ${h.task.revision}, and the task is at ${t.currentRevision} now`);
  const money = await overBudget(d, { orgId: org, duty: does.duty, task: h.task.id });
  if (money) return no("budget", money);
  for (const name of [START, does.action]) { const may = await run.check({ name }, { fresh: true }); if (may.decision !== "allow") return no("not-allowed", may.reason); }
  try { return await does.work(h, run); } catch (e) { if (e instanceof CantDo) return no(e.code, e.message); throw e; }
}

/** The sender hears the answer. A task that moved is looked at again; every other no is for a person. */
async function answered(d: TakeDeps, row: HandoffRow): Promise<Taken> {
  const h = row.handoff, org = h.envelope.orgId, duty = h.envelope.dutyId!, a = row.answer;
  if (h.from.worker !== ME) throw new NotOurs(`the ${ME} never sent that`);
  if (!a) throw new NotOurs("the record has no answer to it");
  return once(d, eventOf(h, duty, `${h.id}:answer`, "answer", d.now()), async (): Promise<Taken> => {
    await d.settled?.(h);
    if (a.status === "done") return "done";
    if (a.code !== "stale-revision") { await tellPerson(d, h, a.code, a.reason); return "told"; }
    const work = await d.again?.(h);
    if (!work) return "done"; // the change it was about is gone, so there is nothing to hand over
    const run = dutyRun(d.gate, { orgId: org, dutyId: duty, eventId: `${h.id}:answer`, requestId: h.envelope.requestId });
    const send = () => handOff(d, run, h.task.id, work, { after: h });
    const s = await (d.trace ? d.trace.run({ org, wake: "handoff", dutyId: duty, eventId: `${h.id}:answer`, requestId: h.envelope.requestId, from: { traceId: traceIdOf(h.traceparent), parentSpan: parentOf(h.traceparent), handoff: h.id } }, send, () => ({ "bricks.case_id": h.task.id })) : send());
    return s.sent ? "again" : "told";
  });
}

export type QueueMessage = { id: string; body: unknown; attempts: number; ack(): void; retry(o?: { delaySeconds?: number }): void };
/** A worker's handoff queue. What can't be taken is tried again, and in the end its dead-letter queue has it. */
export async function takeBatch(messages: readonly QueueMessage[], d: TakeDeps, log: (l: Record<string, unknown>) => void = (l) => console.log(JSON.stringify(l))): Promise<void> {
  for (const m of messages) {
    try {
      const out = await take(d, m.body);
      if (out === "held") m.retry({ delaySeconds: Math.ceil(LEASE_MS / 1000) + 1 });
      else m.ack();
      log({ at: "handoff", worker: ME, message: m.id, out });
    } catch (e) {
      log({ at: "handoff", worker: ME, message: m.id, attempts: m.attempts, error: e instanceof NotOurs ? e.message : e instanceof Error ? e.name : "error" });
      m.retry({ delaySeconds: Math.min(300, 2 ** m.attempts * 5) });
    }
  }
}
/** The dead-letter queue's reader. The record says that it never arrived, and the company's owner is told. What was never ours is an operator's. */
export async function takeDead(messages: readonly QueueMessage[], d: Pick<TakeDeps, "record" | "records" | "now" | "serves">, alert: (l: Record<string, unknown>) => void = (l) => console.error(JSON.stringify(l))): Promise<void> {
  for (const m of messages) {
    const r = readMessage(m.body), h = r.ok && r.message.is === "handoff" ? r.message.handoff : undefined;
    const row = h && d.serves(h.envelope.orgId) ? await d.record.get(h.envelope.orgId, h.id) : undefined;
    const ours = !!row && canonical(row.handoff) === canonical(h);
    if (ours && (await d.record.end(h!.envelope.orgId, h!.id, "dead", d.now()))) await tellPerson(d, row.handoff, "dead", "it failed every time it was tried");
    // An answer that couldn't be taken: the record has it, so the person hears what it says.
    const a = r.ok && r.message.is === "answered" && d.serves(r.message.orgId) ? await d.record.get(r.message.orgId, r.message.id) : undefined;
    if (a?.answer?.status === "refused") await tellPerson(d, a.handoff, a.answer.code, a.answer.reason);
    alert({ at: "handoff-dead", worker: ME, message: m.id, known: ours || !!a, id: h?.id ?? a?.handoff.id, why: r.ok ? undefined : r.reason });
    m.ack();
  }
}
