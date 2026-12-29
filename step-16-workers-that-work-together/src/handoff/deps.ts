// What both ends of a handoff need (step 16). Nothing here belongs to one worker: the close worker and the bills worker use the
// same module, each built with its own job, and neither knows the other's code.
import type { Handoff, Message, RefusalCode } from "../contracts/handoff.ts";
import type { Meter } from "../identity/spending.ts";
import { deliverAfterQuietHours } from "../inbox/quiet-hours.ts";
import type { Tracer } from "../observability/tracer.ts";
import type { TenantDb } from "../records/db/types.ts";
import type { Records } from "../records/ssor/business.ts";
import type { Handoffs } from "../records/ssor/handoffs.ts";
import { JOB } from "../role/job.ts";

/** The queue of each worker, by the worker's name. Only src/handoff/queue.ts puts anything on one. */
export type Queues = Record<string, { send(m: Message): Promise<unknown> }>;
export type HandoffDeps = {
  db: TenantDb; record: Handoffs; records: Records; meter: Pick<Meter, "room">; queues: Queues; now(): string; trace?: Tracer;
  /** Starts the wait for an answer. A Workflow does it, so it waits with no code running. */
  watch?(h: Handoff): Promise<void>;
};
export const ME = JOB.manifest.worker, LIMITS = JOB.manifest.handoffs;

/** One line in the owner's inbox, once for each handoff and reason. The task stays hers and the sender's. */
export async function tellPerson(d: Pick<HandoffDeps, "records" | "now">, h: Handoff, code: RefusalCode | "overdue" | "dead", reason: string): Promise<void> {
  const now = d.now();
  await d.records.addInboxEntry(h.envelope.orgId, {
    actionKey: `handoff:${h.id}:${code}`, taskId: h.task.id, revision: null, kind: "warning",
    text: `The ${h.from.worker} asked the ${h.to} for something about this task, and it wasn't done: ${reason}. The task is still with the ${h.from.worker}. Please look at it, or tell your accountant.`,
    deliverAt: deliverAfterQuietHours(now, { from: "22:00", to: "07:00" }, false),
  });
}
/** The task's money is one limit for every worker that works on it: what any of them spends is charged to the task. */
export async function overBudget(d: Pick<HandoffDeps, "meter">, h: { orgId: string; duty: string; task: string }): Promise<string | undefined> {
  const r = await d.meter.room({ companyId: h.orgId, duty: h.duty, spendKey: h.task, kind: "model", service: "handoff", maxUsd: 0.000001 });
  return r.ok ? undefined : r.stop.scope === "task" ? "this task has used up its money, for both workers together" : "a spending limit of this company is reached";
}
