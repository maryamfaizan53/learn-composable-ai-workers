// The case file of a task (step 7): its lines are written in the same transaction as the change they are about, so a task
// never moves without its case file saying so. One case per task.
import { randomUUID } from "node:crypto";
import type { MadeBy } from "../../contracts/command.ts";
import type { CaseRecord } from "../../contracts/records.ts";
import type { Query } from "../db/types.ts";

export const taskCase = (taskId: string) => `task:${taskId}`;
export async function caseTx(q: Query, c: Pick<CaseRecord, "matterId" | "type" | "origin" | "body" | "validAt" | "recordedBy">, by: MadeBy): Promise<void> {
  await q(`INSERT INTO matters (company_id, id, kind) VALUES (current_setting('app.company_id', true), $1, 'task') ON CONFLICT (company_id, id) DO NOTHING`, [c.matterId]);
  await q(
    `INSERT INTO case_records (company_id, id, matter_id, type, origin, body, valid_at, recorded_by, runtime_adapter, worker_version)
     VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5::jsonb, $6::timestamptz, $7, $8, $9)`,
    [randomUUID(), c.matterId, c.type, c.origin, JSON.stringify(c.body), c.validAt, c.recordedBy, by.runtime_adapter, by.worker_version],
  );
}
