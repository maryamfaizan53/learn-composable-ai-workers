// Both ends of a handoff on a deployed Worker: which queues there are, and the wait for an answer.
import type { TenantDb } from "../records/db/types.ts";
import type { Handoff, Message } from "../contracts/handoff.ts";
import { neonTenantDb } from "../records/db/neon.ts";
import { createNeonRecords } from "../records/ssor/business.ts";
import { createNeonHandoffs } from "../records/ssor/handoffs.ts";
import type { HandoffDeps, Queues } from "./deps.ts";
import { clockOf } from "../wake/made-up-day.ts";
import type { Step } from "../process/udhaar-close.ts";
import { ANSWERED, runWait, waitId, type WaitParams } from "./wait.ts";

export type HandoffEnv = {
  CLOSE_HANDOFFS?: { send(m: Message): Promise<unknown> };
  WORKER_HANDOFFS?: { send(m: Message): Promise<unknown> };
  HANDOFF_WAIT?: { create(o: { id: string; params: WaitParams }): Promise<unknown>; get(id: string): Promise<{ sendEvent(e: { type: string; payload: unknown }): Promise<void> }> };
};
export const queuesOf = (env: HandoffEnv): Queues => ({ ...(env.CLOSE_HANDOFFS ? { "close-worker": env.CLOSE_HANDOFFS } : {}), ...(env.WORKER_HANDOFFS ? { "ledger-desk-worker": env.WORKER_HANDOFFS } : {}) });
export const isHandoffQueue = (name: string) => /-handoffs(-dlq)?$/.test(name), isDead = (name: string) => name.endsWith("-dlq");

const of = (h: Handoff): WaitParams => ({ orgId: h.envelope.orgId, id: h.id, deadline: h.deadline });
/** Undefined where this deployment has no queues: then nothing is handed over, and nothing says that it was. */
export function handoffDeps(env: HandoffEnv, d: Omit<HandoffDeps, "queues" | "record" | "watch"> & { db: TenantDb }): (HandoffDeps & { settled(h: Handoff): Promise<void> }) | undefined {
  const queues = queuesOf(env), wait = env.HANDOFF_WAIT;
  if (!Object.keys(queues).length) return undefined;
  return {
    ...d, record: createNeonHandoffs(d.db), queues,
    // The same handoff has the same id, so a second start of its wait is refused by Workflows, and that is fine.
    watch: async (h) => { if (wait) await wait.create({ id: await waitId(of(h)), params: of(h) }).catch(async (e) => { await wait.get(await waitId(of(h))).catch(() => { throw e; }); }); },
    // An early word that the record has the answer. If it is lost, the wait finds the answer at its deadline.
    settled: async (h) => { if (wait) await wait.get(await waitId(of(h))).then((w) => w.sendEvent({ type: ANSWERED, payload: {} })).catch(() => {}); },
  };
}
export async function waitFor(env: { DATABASE_URL: string }, step: Step, p: WaitParams): Promise<"answered" | "overdue"> {
  const db = neonTenantDb(env.DATABASE_URL), clock = clockOf(env);
  try { return await runWait(step, { record: createNeonHandoffs(db), records: createNeonRecords(db), now: () => new Date(clock()).toISOString() }, p); } finally { await db.end(); }
}
