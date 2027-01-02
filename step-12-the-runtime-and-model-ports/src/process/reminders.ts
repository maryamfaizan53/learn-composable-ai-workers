// Step 8, my design call of 30 December 2026: after watch-bills has asked for a decision on a bill, its reminders start by themselves.
// The alert was the asking, so the ladder only reminds, waits and stops. Any other duty needs its own yes in the contact contract.
import { contactsOf } from "../inbox/contacts.ts";
import type { TenantDb } from "../records/db/types.ts";
import type { Records } from "../records/ssor/business.ts";
import type { LadderParams } from "./ladder.ts";

/** Starts one ladder for each alert that just left and asks for a decision. Returns how many. */
export async function startReminders(d: { db: TenantDb; records: Records; start(p: LadderParams): Promise<unknown> }, org: string, left: { actionKey: string; result: { status: string } }[]): Promise<number> {
  const keys = left.filter((x) => x.result.status === "sent").map((x) => x.actionKey);
  if (!keys.length) return 0;
  const may = (await contactsOf(d.db, org))?.ladder_from ?? [];
  let n = 0;
  for (const e of await d.records.inbox(org)) {
    if (!keys.includes(e.actionKey) || e.kind !== "notification" || !e.taskId || e.revision === null) continue;
    const t = await d.records.task(org, e.taskId);
    // Only a decision she can still give: an open task, at this revision, with an option that passed the checks.
    if (!t || t.status !== "open" || t.currentRevision !== e.revision || !t.latest.options.length || !may.includes(t.duty)) continue;
    await d.start({ companyId: org, duty: t.duty, taskId: t.id, revision: e.revision, text: "A decision about a bill still waits for you", asked: true });
    n++;
  }
  return n;
}
