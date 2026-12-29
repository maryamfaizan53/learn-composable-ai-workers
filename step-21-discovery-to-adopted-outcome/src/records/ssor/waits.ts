// What each sleeping run waits for, on the company's own record (step 12). A runtime that lost its session loses nothing that
// isn't here. One line for each task: the newest wait replaces the older one.
import type { TenantDb } from "../db/types.ts";

export type Wait = { taskId: string; revision: number; runId: string; adapter: string; manifest: string; waitsFor: ("event" | "approval" | "reply")[]; until: string; since: string };
export interface Waits {
  put(orgId: string, w: Wait): Promise<void>;
  /** The oldest first. */
  asleep(orgId: string): Promise<Wait[]>;
  /** True only for the call that ended it. */
  end(orgId: string, taskId: string, why: string): Promise<boolean>;
}
const iso = (t: unknown) => new Date(t as string).toISOString();

export function createNeonWaits(db: TenantDb): Waits {
  return {
    put: (org, w) => db.withTenant(org, async (q) => {
      await q(`INSERT INTO run_waits (org_id, task_id, revision, run_id, adapter, manifest, waits_for, until, since) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (org_id, task_id) DO UPDATE SET revision = $3, run_id = $4, adapter = $5, manifest = $6, waits_for = $7, until = $8, since = $9, status = 'asleep', ended_why = NULL`,
      [org, w.taskId, w.revision, w.runId, w.adapter, w.manifest, w.waitsFor, w.until, w.since]);
    }),
    asleep: (org) => db.withTenant(org, async (q) => (await q(`SELECT * FROM run_waits WHERE org_id = $1 AND status = 'asleep' ORDER BY since, task_id`, [org])).rows.map((r) => ({
      taskId: String(r.task_id), revision: Number(r.revision), runId: String(r.run_id), adapter: String(r.adapter), manifest: String(r.manifest), waitsFor: r.waits_for as Wait["waitsFor"], until: iso(r.until), since: iso(r.since),
    }))),
    end: (org, task, why) => db.withTenant(org, async (q) => (await q(`UPDATE run_waits SET status = 'ended', ended_why = $3 WHERE org_id = $1 AND task_id = $2 AND status = 'asleep' RETURNING task_id`, [org, task, why.slice(0, 300)])).rows.length > 0),
  };
}
