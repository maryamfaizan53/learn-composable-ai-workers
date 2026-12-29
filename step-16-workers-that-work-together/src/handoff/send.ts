// handOff(): the one way a worker gives work to another (step 16). In order: may this run hand work over at all; the task as the
// record has it now, with its revision; the limits; then, through the door, the handoff is written on the task's record, and only
// after that is it queued. Nothing here comes from a model, and the caller can't say a revision.
import { workerEnvelope } from "../contracts/tenant-envelope.ts";
import { EXPECTS, Handoff, HANDOFF_VERSION, traceparentOf, type RefusalCode, type Work } from "../contracts/handoff.ts";
import { act, command } from "../records/dsor/door.ts";
import { createNeonDoorLog } from "../records/dsor/log.ts";
import { createNeonKsor } from "../records/ksor/ksor.ts";
import { BY_WORKER } from "../records/made-by.ts";
import type { HandoffRow } from "../records/ssor/handoffs.ts";
import { JOB } from "../role/job.ts";
import type { Run } from "../role/gate.ts";
import { LIMITS, ME, overBudget, tellPerson, type HandoffDeps } from "./deps.ts";
import { enqueue } from "./queue.ts";

export type Sent = { sent: true; id: string } | { sent: false; code: RefusalCode; reason: string };
const about = (w: Work) => (w.kind === "close-item-changed" ? w.input.invoice : w.input.entry);
/** The same work on the same revision has the same id: sent again, it is the same handoff. */
export const handoffId = (task: string, revision: number, w: Work) => `ho:${`${task}:r${revision}:${w.kind}:${about(w)}`.replace(/[^A-Za-z0-9:._-]/g, "-").slice(0, 180)}`;

export async function handOff(d: HandoffDeps, run: Run, taskId: string, work: Work, o: { after?: Handoff; note?: string } = {}): Promise<Sent> {
  const e = run.envelope, org = e.orgId, no = (code: RefusalCode, reason: string): Sent => ({ sent: false, code, reason });
  const may = await run.check({ name: "hand-off" }, { fresh: true }); // a refusal is written down by the gate
  if (may.decision !== "allow") return no("not-allowed", may.reason);
  const to = LIMITS && Object.hasOwn(LIMITS.gives, work.kind) ? LIMITS.gives[work.kind] : undefined;
  if (!to || !e.dutyId) return no("not-allowed", `I give nobody work of the kind ${work.kind}`);
  const t = await d.records.task(org, taskId);
  if (!t || t.status !== "open") return no("not-in-the-record", "that task isn't open");
  const at = d.now(), here = d.trace?.here() ?? { traceId: crypto.randomUUID(), spanId: crypto.randomUUID() };
  const h = Handoff.parse({
    version: HANDOFF_VERSION, id: handoffId(taskId, t.currentRevision, work), from: { worker: ME, version: JOB.manifest.version }, to, work, expects: EXPECTS[work.kind],
    task: { id: taskId, revision: t.currentRevision }, deadline: new Date(Date.parse(at) + LIMITS!.answer_within_minutes * 60_000).toISOString(), hops: (o.after?.hops ?? 0) + 1, after: o.after?.id ?? null,
    envelope: workerEnvelope({ orgId: org, dutyId: e.dutyId, eventId: e.eventId, caseId: taskId, requestId: e.requestId }), traceparent: traceparentOf(here), note: o.note?.slice(0, 500) ?? null,
  });
  const why = await stopped(d, h);
  // Queued again after a crash is safe: the receiver takes one id once.
  const go = async () => { await enqueue(d.queues, to, { is: "handoff", handoff: h }); await d.watch?.(h); };
  const r = await act<Sent>({ log: createNeonDoorLog(d.db), relied: createNeonKsor(d.db).relied, now: d.now, by: BY_WORKER }, h.envelope,
    command({ action: "hand-off", arguments: { to, ...work }, key: h.id, context: h.envelope, subject: `task:${taskId}`, revision: h.task.revision }), {
      revisionNow: async () => (await d.records.task(org, taskId))?.currentRevision,
      first: async (intent) => {
        await d.db.withTenant(org, async (q) => { await d.record.writeTx(q, h, at); await intent(q); });
        if (!why) { await go(); return { status: "done", reason: `handed to the ${to}`, data: { sent: true, id: h.id } }; }
        await d.record.answer(org, { version: HANDOFF_VERSION, status: "refused", id: h.id, by: ME, code: why.code, reason: why.reason }, at);
        await tellPerson(d, h, why.code, why.reason);
        return { status: "nothing_happened", reason: why.reason, data: no(why.code, why.reason) };
      },
      again: async () => {
        const row = (await d.record.get(org, h.id))!;
        if (row.status === "sent") await enqueue(d.queues, to, { is: "handoff", handoff: row.handoff }).then(() => d.watch?.(row.handoff));
        // It was refused, or it never came: asking the same again on the same revision changes nothing.
        if (row.answer?.status === "refused") return { status: "nothing_happened", reason: row.answer.reason, data: no(row.answer.code, row.answer.reason) };
        return { status: "already_done", reason: "it was handed over before", data: { sent: true, id: h.id } };
      },
    });
  d.trace?.note({ "bricks.handoff.id": h.id, "bricks.acted": r.status === "done" });
  return r.data ?? no("not-in-the-record", r.reason);
}

/** Why a person gets it instead of the other worker. Asked before anything is queued, so nothing waits for somebody who isn't there. */
async function stopped(d: HandoffDeps, h: Handoff): Promise<{ code: RefusalCode; reason: string } | undefined> {
  if (h.hops > LIMITS!.hop_limit) return { code: "hop-limit", reason: `the task changed ${LIMITS!.hop_limit} times while it was being handed over, so I stopped asking` };
  const s = await d.record.worker(h.envelope.orgId, h.to);
  if (!s) return { code: "unknown-worker", reason: `this company has no ${h.to}` };
  if (s === "off") return { code: "stopped-worker", reason: `the ${h.to} is switched off` };
  const money = await overBudget(d, { orgId: h.envelope.orgId, duty: h.envelope.dutyId!, task: h.task.id });
  return money ? { code: "budget", reason: money } : undefined;
}
/** The story of a task between two workers, for a person, from the record alone. */
export const storyOf = (rows: HandoffRow[]): string[] => rows.map(({ handoff: h, status, answer, sentAt, answeredAt }) => {
  const when = (t: string | null) => (t ? new Date(Date.parse(t) + 5 * 3_600_000).toISOString().slice(11, 16) : "");
  const what = h.work.kind === "close-item-changed" ? `${h.work.input.invoice} left the run of ${h.work.input.left_run}` : `a change to the posted entry ${h.work.input.entry}`;
  const end = status === "sent" ? "no answer yet" : status === "overdue" ? "no answer in time" : status === "dead" ? "it could not be delivered" : answer?.status === "refused" ? `refused at ${when(answeredAt)}: ${answer.reason}` : `done at ${when(answeredAt)}`;
  return `${when(sentAt)} ${h.from.worker} to ${h.to}, on revision ${h.task.revision}: ${what}; ${end}`;
});
