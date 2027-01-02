// The close worker as it is deployed: a second Worker of the same company, woken by its queue alone. It has no web address of its
// own, no schedule and no channel, and it doesn't share a line with the bills worker's entry.
import { createNeonMeter } from "../identity/spending.ts";
import { takeBatch, type QueueMessage } from "../handoff/take.ts";
import { handoffDeps, type HandoffEnv } from "../handoff/wire.ts";
import { liveTracer, type TraceEnv } from "../observability/wire.ts";
import { neonTenantDb } from "../records/db/neon.ts";
import { clockOf } from "../wake/made-up-day.ts";
import { createNeonRecords } from "../records/ssor/business.ts";
import { closeSide } from "./wire.ts";

type Env = HandoffEnv & TraceEnv & { DATABASE_URL: string; /** a var: ["sunrise-bakery"] */ COMPANIES?: string };
export default {
  async queue(batch: { queue: string; messages: readonly QueueMessage[] }, env: Env): Promise<void> {
    const db = neonTenantDb(env.DATABASE_URL), clock = clockOf(env), now = () => new Date(clock()).toISOString();
    try {
      const d = handoffDeps(env, { db, records: createNeonRecords(db), meter: createNeonMeter(db), now, trace: liveTracer(env) });
      if (!d) { for (const m of batch.messages) m.retry({ delaySeconds: 300 }); return; }
      const companies = new Set(JSON.parse(env.COMPANIES ?? "[]") as string[]);
      await takeBatch(batch.messages, closeSide(d, { serves: (org) => companies.has(org) }));
    } finally {
      await db.end();
    }
  },
  fetch: () => new Response("Not found", { status: 404 }),
};
