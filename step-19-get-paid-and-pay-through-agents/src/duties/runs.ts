// The company's work as runs on a runtime (step 12), whichever runtime it is. Three things wake a run: an event that intake let
// in, the owner's approval, and a time that passed. When the work of a wake is done, every task that is still open gets a line
// on the record that says what it waits for, and only then is the runtime told to sleep. The work itself stays where it was.
import type { RuntimePort, WakeEvent } from "../contracts/runtime-port.ts";
import { workerEnvelope, type TenantEnvelope } from "../contracts/tenant-envelope.ts";
import type { Records, Task } from "../records/ssor/business.ts";
import type { Wait, Waits } from "../records/ssor/waits.ts";
import { JOB } from "../role/job.ts";
import { madeOn } from "../records/made-by.ts";
import { requestOf } from "../runtime/request.ts";
import type { Step } from "../runtime/step.ts";

export type DutyRuns = {
  /** The work of one event that intake let in. It goes on with the run the event is about, or starts one. */
  event<T>(e: { orgId: string; dutyId: string; requestId: string; /** Intake's own key for the event, so a wake is always found in the intake log. */ eventKey: string; /** The source's own ID of the item. */ source: string; /** What a new task from it would be called. */ taskId: string; text: string; kind: "message" | "bank_row" | "other"; at: string }, work: () => Promise<{ result?: unknown; value: T }>): Promise<T>;
  /** Her yes to one task's option, already through intake. `ok` says if it was acted on: then the run waits no longer. */
  approved<T>(a: { orgId: string; taskId: string; revision: number; at: string }, work: () => Promise<T>, ok: (x: T) => boolean): Promise<T>;
  /** Wakes whose time passed with no answer. She is told once for each, and nothing is done in her name. */
  due(orgId: string, now: string): Promise<string[]>;
  /** Open tasks and sleeping runs, made to agree: after a wake, and at the start of a worker. */
  settle(orgId: string, now: string): Promise<void>;
};

const DAY_MS = 86_400_000, NO_DATE_DAYS = 7; // provisional, Claude's: a task whose options name no day is looked at again after a week
const INVOICE = /\b[A-Z]{2,}-\d+\b/g;
/** Until the end of the last day an option names: after it, none of them can be done any more. */
export function waitUntil(t: Pick<Task, "latest">, now: string): string {
  const days = (t.latest.options as { date?: unknown }[]).map((o) => o.date).filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  const end = days.length ? Date.parse(`${days.at(-1)}T23:59:00+05:00`) : 0;
  return new Date(end > Date.parse(now) ? end : Date.parse(now) + NO_DATE_DAYS * DAY_MS).toISOString();
}

export function createDutyRuns(d: { /** Step 14: a company's own runtime, as the manifest names it. */ runtimeOf: (orgId: string) => RuntimePort<Step>; /** The one a run slept on, when its company has moved since. */ adapter?: (name: string) => RuntimePort<Step> | undefined; waits: Waits; records: Pick<Records, "openTasks" | "task" | "addInboxEntry">; now(): string; log?: (l: Record<string, unknown>) => void }): DutyRuns {
  const { runtimeOf, waits, records } = d, m = JOB.manifest, manifest = `${m.worker}@${m.version}`;
  const log = d.log ?? ((l) => console.log(JSON.stringify(l)));
  // Step 16: another worker of the company keeps its own tasks and its own sleeping runs. This one leaves them as they are.
  const asleep = async (orgId: string) => (await waits.asleep(orgId)).filter((w) => w.manifest.startsWith(`${m.worker}@`));
  // Step 18: a list of bank lines and a question about a rung come from code, so no model's run waits behind them.
  const NO_RUN = ["categorise-bank-lines", "review-own-record", "pay-approved", "reconcile-money", "settle-own-invoices"];
  // Step 17: what a partner said waits in the inbox alone. The run it came from is asleep on its own task.
  const mine = (t: Pick<Task, "id" | "duty">) => JOB.duties.some((x) => x.id === t.duty) && !t.id.startsWith("partner-") && !NO_RUN.includes(t.duty);
  const wake = <T>(w: Pick<Wait, "taskId" | "revision">, envelope: TenantEnvelope, event: WakeEvent, work: () => Promise<{ result?: unknown; value: T }>) => {
    const runtime = runtimeOf(envelope.orgId);
    return runtime.wake(requestOf({ envelope, event, task: { id: w.taskId, revision: w.revision }, adapter: runtime.name }), () => madeOn(runtime.name, work));
  };

  /** Which sleeping run an event is about. A bank row moves the balance under every option, so the one that waits longest hears it. */
  async function about(orgId: string, kind: string, text: string): Promise<Wait | undefined> {
    const all = kind === "other" ? [] : await asleep(orgId);
    if (kind === "bank_row") return all[0];
    const named = new Set(text.match(INVOICE) ?? []);
    if (!named.size) return undefined;
    for (const w of all) if ((JSON.stringify((await records.task(orgId, w.taskId))?.latest.options ?? []).match(INVOICE) ?? []).some((x) => named.has(x))) return w;
    return undefined;
  }

  const self: DutyRuns = {
    async event(e, work) {
      const envelope = workerEnvelope({ orgId: e.orgId, dutyId: e.dutyId, eventId: e.source, requestId: e.requestId }), event: WakeEvent = { kind: "event", id: e.eventKey, at: e.at };
      const w = await about(e.orgId, e.kind, e.text), runtime = runtimeOf(e.orgId);
      const report = w ? await wake(w, envelope, event, work) : await runtime.start(requestOf({ envelope, event, name: e.taskId, adapter: runtime.name }), () => madeOn(runtime.name, work));
      await self.settle(e.orgId, d.now());
      return report.value;
    },
    async approved(a, work, ok) {
      const w = (await asleep(a.orgId)).find((x) => x.taskId === a.taskId && x.revision === a.revision);
      if (!w) return work(); // nothing sleeps on this revision: the approval's own checks decide what becomes of it
      const task = await records.task(a.orgId, a.taskId), envelope = workerEnvelope({ orgId: a.orgId, dutyId: task!.duty, eventId: a.taskId, caseId: a.taskId });
      const { value } = await wake(w, envelope, { kind: "approval", id: `${a.taskId}:r${a.revision}`, at: a.at }, async () => ({ value: await work() }));
      if (ok(value)) {
        await waits.end(a.orgId, a.taskId, "approved");
        await forget(a.orgId, w, "approved");
      } else await self.settle(a.orgId, d.now());
      return value;
    },
    async due(orgId, now) {
      const over = (await asleep(orgId)).filter((w) => Date.parse(w.until) <= Date.parse(now));
      for (const w of over) {
        const t = await records.task(orgId, w.taskId);
        if (t?.status === "open") {
          const id = `${w.taskId}:r${w.revision}`;
          await wake(w, workerEnvelope({ orgId, dutyId: t.duty, eventId: `wait-over:${id}`, caseId: w.taskId }), { kind: "time", id: `wait-over:${id}`, at: now }, async () => {
            await records.addInboxEntry(orgId, { actionKey: `wait-over:${id}`, taskId: w.taskId, revision: w.revision, kind: "stopped", text: `${t.title}: nobody chose, and the last day of these options has passed. I did nothing. Please look at it.`, deliverAt: now });
            return { value: undefined };
          });
        }
        await waits.end(orgId, w.taskId, t?.status === "open" ? "its time passed with no answer" : "the task was closed");
      }
      return over.map((w) => w.taskId);
    },
    async settle(orgId, now) {
      const runtime = runtimeOf(orgId), open = (await records.openTasks(orgId)).filter(mine), had = new Map((await asleep(orgId)).map((w) => [w.taskId, w]));
      for (const t of open) {
        const w = had.get(t.id);
        had.delete(t.id);
        if (w?.revision === t.currentRevision && w.adapter === runtime.name) continue;
        const next: Wait = { taskId: t.id, revision: t.currentRevision, runId: `${orgId}/${t.id}`, adapter: runtime.name, manifest, waitsFor: ["event", "approval", "reply"], until: waitUntil(t, now), since: w?.since ?? now };
        if (Date.parse(next.until) <= Date.parse(now)) continue;
        await waits.put(orgId, next);
        // The company moved: what the other runtime still holds of this run is let go, once the record names the new one.
        if (w && w.adapter !== runtime.name) await forget(orgId, w, `moved to ${runtime.name}`);
        await sleep(orgId, next);
      }
      for (const w of had.values()) {
        await waits.end(orgId, w.taskId, "the task was closed");
        await forget(orgId, w, "the task was closed");
      }
    },
  };
  // The record has it already, so a runtime that can't sleep, or fails to, costs nothing: the next wake starts from the record.
  async function sleep(orgId: string, w: Wait) {
    const runtime = runtimeOf(orgId);
    if (!runtime.capabilities.includes("waits-for-days")) return;
    await runtime.sleep(w.runId, { task: { id: w.taskId, revision: w.revision }, for: w.waitsFor, until: w.until }).catch((e) => log({ at: "run", run: w.taskId, slept: false, error: e instanceof Error ? e.name : "error" }));
  }
  async function forget(orgId: string, w: Wait, why: string) {
    const own = runtimeOf(orgId), holds = w.adapter === own.name ? own : d.adapter?.(w.adapter);
    await holds?.cancel(w.runId, why).catch((e) => log({ at: "run", run: w.taskId, cancelled: false, error: e instanceof Error ? e.name : "error" }));
  }
  return self;
}
/** Asked by an adapter before it sleeps: is this wait on the record? */
export const onRecordIn = (waits: Waits) => async (runId: string, until: { task: { id: string; revision: number } }) =>
  (await waits.asleep(runId.slice(0, runId.indexOf("/")))).some((w) => w.runId === runId && w.taskId === until.task.id && w.revision === until.task.revision);
