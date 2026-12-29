// Where results are kept: one row for each run, and the word-for-word text of an answer nobody could use, for a person. Both
// belong to the company and are only added.
import type { TenantDb } from "../records/db/types.ts";
import type { RunResult as AnyResult } from "../contracts/run-result.ts";
import { WORKER, JOB } from "../role/job.ts";
import { parseStored } from "./registry.ts";

export type ResultRow = { duty: string; wake: string; eventId: string | null; caseId: string | null; result: AnyResult<unknown> };
export type RawRow = { duty: string; caseId: string | null; eventId: string | null; model: string; status: string; code: string; reason: string; raw: string };
export type ResultStore = { save(orgId: string, r: ResultRow, at: string): Promise<void>; keep(orgId: string, r: RawRow, at: string): Promise<void> };

const SCHEMA = `${JOB.manifest.output.schema}@${JOB.manifest.output.version}`;
export const createNeonResults = (db: TenantDb): ResultStore => ({
  save: (o, r, at) => db.withTenant(o, async (q) => {
    const { result: x } = r;
    await q(`INSERT INTO run_results (org_id, id, worker, schema, duty, wake, event_id, case_id, status, code, result, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [`res-${crypto.randomUUID()}`, WORKER, SCHEMA, r.duty, r.wake, r.eventId, r.caseId, x.status, "code" in x ? x.code : null, JSON.stringify(x), at]);
  }),
  keep: (o, r, at) => db.withTenant(o, async (q) => {
    await q(`INSERT INTO raw_outputs (org_id, id, worker, duty, case_id, event_id, model, status, code, reason, raw, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [`raw-${crypto.randomUUID()}`, WORKER, r.duty, r.caseId, r.eventId, r.model, r.status, r.code, r.reason, r.raw, at]);
  }),
});
/** Read back through the schema each row was written under. */
export const resultsOf = (db: TenantDb, orgId: string) => db.withTenant(orgId, async (q) =>
  (await q(`SELECT * FROM run_results ORDER BY seq`)).rows.map((r: any) => ({ schema: r.schema as string, duty: r.duty as string, wake: r.wake as string, eventId: r.event_id as string | null, caseId: r.case_id as string | null, at: new Date(r.at).toISOString(), result: parseStored(r.schema, r.result) })));
export const rawOutputsOf = (db: TenantDb, orgId: string): Promise<(RawRow & { at: string })[]> => db.withTenant(orgId, async (q) =>
  (await q(`SELECT * FROM raw_outputs ORDER BY seq`)).rows.map((r: any) => ({ duty: r.duty, caseId: r.case_id, eventId: r.event_id, model: r.model, status: r.status, code: r.code, reason: r.reason, raw: r.raw, at: new Date(r.at).toISOString() })));
