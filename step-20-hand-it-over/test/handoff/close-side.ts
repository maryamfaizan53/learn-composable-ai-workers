// The close worker's half of the handoff world. It is bundled on its own with the condition "close-worker" (bundle.ts), so it has
// the close worker's job and shares nothing with the bills worker in the same test but the database and the queues.
import { closeSide } from "../../src/close/wire.ts";
import { confirm, requestChange } from "../../src/duties/duties.ts";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import type { HandoffDeps } from "../../src/handoff/deps.ts";
import { take, takeBatch } from "../../src/handoff/take.ts";
import type { TenantDb } from "../../src/records/db/types.ts";
import { JOB } from "../../src/role/job.ts";
import { createTracer } from "../../src/observability/tracer.ts";
import { createNeonWaits } from "../../src/records/ssor/waits.ts";
import { onRecordIn } from "../../src/duties/runs.ts";
import { claudeManagedAgents } from "../../src/runtime/claude-managed-agents/index.ts";
import { managedApi } from "../runtime/managed-api.ts";

export const worker = JOB.manifest.worker, never = JOB.contract.never.map((n) => n.name);
export { closeSide, createTracer, take, takeBatch };
/** The close worker on the second runtime, with its stand-in for the vendor. */
export function secondRuntime(d: Pick<HandoffDeps, "db" | "now">) {
  const api = managedApi();
  return { api, runtime: claudeManagedAgents({ managed: api.managed, onRecord: onRecordIn(createNeonWaits(d.db)), now: () => Date.parse(d.now()) }) };
}
/** The owner asks for the duty and says yes to it, as for every other duty. */
export async function seed(db: TenantDb, who: { orgId: string; userId: string; role: "owner" }, at: string): Promise<void> {
  const words = "Keep the month's close checklist up to date, and write a note for Imran when something on it changes.", duties = createNeonDutyStore(db);
  const r = await requestChange(duties, who, { op: "create", duty_id: "keep-checklist", unmapped: [], fields: { kind: "keep-checklist", title: "The close checklist", instruction: words, sources: ["documents"], events: ["handoff"], schedule: null } }, words);
  if (!r.ok) throw new Error(r.reason);
  const y = await confirm(duties, who, r.dutyId, r.version, "haan", at);
  if (!y.ok) throw new Error(y.reason);
}
