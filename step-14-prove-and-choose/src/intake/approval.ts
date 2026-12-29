// An owner's approval is an event too (her own rule from step 1: one consistent entry point, approvals included). It is
// written in the intake log and claimed like any other, and only then does the approval's own code run, with every check it
// had: who she is, her role now, the revision, the hashes, the proof. Being an event makes nothing approved.
import { EVENT_VERSION, type WorkerEvent } from "../contracts/event.ts";
import type { IntakeLog } from "./log.ts";
import { receive, type Claimed } from "./receive.ts";

export type Approval = { orgId: string; userId: string; /** What it belongs to. */ dutyId: string; /** Which decision: a link's own ID, or the task, revision and option. */ id: string; type: "approve" | "answer"; at: string };

/** `claim` gives false for a link that was used before. `undefined` means just that: a copy, and nothing ran. */
export async function takeApproval<T>(log: IntakeLog | undefined, a: Approval, o: { claim?(): Promise<boolean>; run(): Promise<T>; ok(x: T): boolean }): Promise<T | undefined> {
  const event: WorkerEvent = {
    version: EVENT_VERSION, orgId: a.orgId, source: "approval", sender: { verified_by: "signed-in", id: a.userId }, eventId: a.id, type: a.type, dutyId: a.dutyId,
    occurredAt: a.at, receivedAt: a.at, late: false, payload: {},
  };
  const r = await receive<T>({ ...(log ? { log } : {}) }, event, {
    claim: async (): Promise<Claimed> => (!o.claim || (await o.claim()) ? "new" : "duplicate"),
    wake: async () => { const value = await o.run(); return { value, ...(o.ok(value) ? {} : { decision: "refused" as const }) }; },
  });
  return r.value;
}
