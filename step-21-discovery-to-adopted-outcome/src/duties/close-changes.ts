// What the bills duty hands to the close worker (step 16): a bill that can no longer be paid in the run it was approved for. The
// sender's half only. The bills worker knows the name of the kind of work, and nothing of who does it or how.
import type { Handoff, Work } from "../contracts/handoff.ts";
import { LIMITS, type HandoffDeps } from "../handoff/deps.ts";
import { handOff } from "../handoff/send.ts";
import type { Records } from "../records/ssor/business.ts";
import type { Run } from "../role/gate.ts";
import type { LeftRun } from "./bills.ts";

const changed = (x: LeftRun): Work => ({ kind: "close-item-changed", input: { invoice: x.invoice, left_run: x.run } });
/** A company that never had a close worker isn't told about one each time. One that has it switched off is. */
export const tellClose = (d: HandoffDeps, run: Run) => async (taskId: string, left: LeftRun[]): Promise<void> => {
  if (!(await d.record.worker(run.envelope.orgId, LIMITS!.gives["close-item-changed"]!))) return;
  for (const x of left) await handOff(d, run, taskId, changed(x));
};

/** After "the task moved": it still holds unless the task offers that very day again. Read from the record, as it is now. */
export const stillLeft = (records: Records) => async (h: Handoff): Promise<Work | undefined> => {
  if (h.work.kind !== "close-item-changed") return undefined;
  const { invoice, left_run } = h.work.input, t = await records.task(h.envelope.orgId, h.task.id);
  if (t?.status !== "open") return undefined;
  const back = (t.latest.options as { kind: string; invoice?: string; date?: string }[]).some((o) => o.kind === "pay_on" && o.invoice === invoice && o.date === left_run);
  return back ? undefined : h.work;
};
