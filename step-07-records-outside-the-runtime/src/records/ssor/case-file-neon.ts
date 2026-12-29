// Case file in Neon (migrations/004_case_file.sql): forced RLS, and ledger_app may only SELECT and INSERT,
// so append-only is enforced by the database itself.
import type { TenantDb } from "../db/types.ts";
import { caseFileOver, type CaseFile, type CaseRecord } from "./case-file.ts";

const iso = (col: string) => `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

export function createNeonCaseFile(db: TenantDb): CaseFile {
  return caseFileOver({
    openMatter: (ctx, matterId, kind) =>
      db.withTenant(ctx.companyId, async (q) =>
        (await q(
          `INSERT INTO matters (company_id, id, kind) VALUES (current_setting('app.company_id', true), $1, $2)
           ON CONFLICT (company_id, id) DO NOTHING RETURNING id`, [matterId, kind])).rows.length > 0),
    hasMatter: (ctx, matterId) =>
      db.withTenant(ctx.companyId, async (q) => (await q("SELECT 1 FROM matters WHERE id = $1", [matterId])).rows.length > 0),
    append: (ctx, r) =>
      db.withTenant(ctx.companyId, async (q) => {
        await q(
          `INSERT INTO case_records (company_id, id, matter_id, type, origin, body, valid_at, supersedes, recorded_by, runtime_adapter, worker_version)
           VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5::jsonb, $6::timestamptz, $7, $8, $9, $10)`,
          [r.id, r.matterId, r.type, r.origin, JSON.stringify(r.body), r.validAt, r.supersedes ?? null, r.recordedBy, r.runtime_adapter, r.worker_version],
        );
      }),
    list: (ctx, matterId) =>
      db.withTenant(ctx.companyId, async (q) =>
        (await q(
          `SELECT id, matter_id AS "matterId", type, origin, body, ${iso("valid_at")} AS "validAt", ${iso("recorded_at")} AS "recordedAt",
                  supersedes, recorded_by AS "recordedBy", runtime_adapter, worker_version
           FROM case_records WHERE matter_id = $1 ORDER BY seq`, [matterId])).rows.map((r: any): CaseRecord => {
          const out = { ...r, body: typeof r.body === "string" ? JSON.parse(r.body) : r.body };
          if (out.supersedes === null) delete out.supersedes;
          return out;
        })),
  });
}
