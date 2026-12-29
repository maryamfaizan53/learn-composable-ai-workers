// What the close worker does with a handoff (step 16): one line on the month's checklist and a draft note for the accountant. The
// handoff only says where to look. Everything written here is read from the task on the record, at the revision it was sent on.
import { HANDOFF_VERSION, type Handoff } from "../contracts/handoff.ts";
import { CantDo, type Did, type TakeDeps } from "../handoff/take.ts";
import { act, command } from "../records/dsor/door.ts";
import { createNeonDoorLog } from "../records/dsor/log.ts";
import { createNeonKsor } from "../records/ksor/ksor.ts";
import { BY_WORKER } from "../records/made-by.ts";
import { pakistanDate } from "../money/index.ts";
import { sealed } from "../results/make.ts";
import type { Run } from "../role/gate.ts";
import { ME, type HandoffDeps } from "../handoff/deps.ts";

export const DUTY = "keep-checklist", UPDATE = "update-close-checklist";
type Option = { id: string; kind: string; invoice?: string; date?: string };
const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
/** The month that is being closed on a day: the one before it. */
export const closing = (date: string) => new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 2, 1)).toISOString().slice(0, 7);
const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export const closeWork = (d: HandoffDeps): NonNullable<TakeDeps["does"]> => ({
  "close-item-changed": { duty: DUTY, action: UPDATE, work: (h, run) => changed(d, h, run) },
  // Its own contract says never, so this never runs: authorize() answers first, with the contract's own words.
  "correct-posted-entry": { duty: DUTY, action: "correct-posted-entry", work: async () => { throw new CantDo("not-allowed", "I never change an entry that is posted"); } },
});

async function changed(d: HandoffDeps, h: Handoff, run: Run): Promise<Did> {
  if (h.work.kind !== "close-item-changed") throw new CantDo("not-allowed", "not my work");
  const org = h.envelope.orgId, { invoice, left_run } = h.work.input, now = d.now(), month = closing(pakistanDate(now));
  const read = await run.check({ name: "read-task" });
  if (read.decision !== "allow") throw new CantDo("not-allowed", read.reason);
  const t = (await d.records.task(org, h.task.id))!, about = [...(t.latest.options as Option[]), ...(t.latest.rejected as { option: Option }[]).map((r) => r.option)].filter((o) => o.invoice === invoice);
  const ways = (t.latest.options as Option[]).filter((o) => o.invoice === invoice);
  if (!about.length) throw new CantDo("not-in-the-record", `the task doesn't mention ${invoice}`);
  if (ways.some((o) => o.kind === "pay_on" && o.date === left_run)) throw new CantDo("not-in-the-record", `the task still offers to pay ${invoice} on ${left_run}`);
  const now_ = ways.map((o) => (o.kind === "pay_on" ? `pay it on ${day(o.date!)}` : `ask the supplier to take it on ${day(o.date!)}`)).join(", or ") || "nothing yet";
  const says = `${invoice} is out of the payment run of ${day(left_run)}. I see no payment of it, so if it belongs to ${monthName(month)} it stays among that month's bills to pay. What the owner can choose now: ${now_}.`;
  const note = `Dear accountant,\n\n${invoice} was to be paid in the run of ${day(left_run)} and can't stay in it. The owner hasn't chosen a new day yet; what is offered now: ${now_}. If it belongs to ${monthName(month)}, it stays a bill to pay there. I paid nothing and changed no entry.\n\nPrepared by Ledger Desk's close worker from task ${t.id}, revision ${t.currentRevision}. Not sent.`;
  const item = `bill:${invoice}`, e = run.envelope;
  const r = await act<Did>({ log: createNeonDoorLog(d.db), relied: createNeonKsor(d.db).relied, now: d.now, by: BY_WORKER }, e,
    command({ action: UPDATE, arguments: { month, item, says, note }, key: `close:${h.id}`, context: e, subject: `task:${t.id}`, revision: h.task.revision }), {
      revisionNow: async () => (await d.records.task(org, t.id))?.currentRevision,
      stale: () => "the task moved while I was writing",
      first: async (go) => {
        await go();
        const row = await d.record.closeItem(org, { month, item, says, note, taskId: t.id, revision: h.task.revision, handoffId: h.id, at: now },
          { version: HANDOFF_VERSION, status: "done", id: h.id, by: ME, result: { kind: "close-item-written", item, month } });
        return { status: "done", reason: "one line on the checklist", data: done(row.answer!, month, item, h) };
      },
      again: async (go) => {
        const row = await d.record.get(org, h.id);
        if (row?.answer) return { status: "already_done", reason: "it was written before", data: done(row.answer, month, item, h) };
        await go();
        const w = await d.record.closeItem(org, { month, item, says, note, taskId: t.id, revision: h.task.revision, handoffId: h.id, at: now },
          { version: HANDOFF_VERSION, status: "done", id: h.id, by: ME, result: { kind: "close-item-written", item, month } });
        return { status: "done", reason: "one line on the checklist", data: done(w.answer!, month, item, h) };
      },
    });
  if (!r.data) throw new CantDo("stale-revision", r.reason);
  return r.data;
}
const done = (answer: Did["answer"], month: string, item: string, h: Handoff): Did => ({
  answer, result: sealed({ version: 1, status: "completed", payload: { kind: "close-item", month, item, task: h.task.id, revision: h.task.revision, handoff: h.id } }),
});
