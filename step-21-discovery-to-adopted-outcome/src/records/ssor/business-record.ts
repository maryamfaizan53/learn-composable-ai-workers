// The business record as one contract (step 7): any fact the worker may act on, by its subject, at the revision it is at now. It
// reads the tables that hold them; what makes a new revision is written there (business.ts, dsor/book-door.ts, ksor/shop-rules.ts).
import { BusinessEntry } from "../../contracts/records.ts";
import type { TenantDb } from "../db/types.ts";

export function businessRecord(db: TenantDb) {
  return {
    async entry(org: string, subject: string): Promise<BusinessEntry | undefined> {
      const at = subject.indexOf(":"), kind = subject.slice(0, at), id = subject.slice(at + 1);
      const r = await db.withTenant(org, async (q) => {
        if (kind === "task") return (await q(`SELECT t.current_revision AS revision, t.status AS state, r.reason FROM tasks t JOIN task_revisions r ON r.task_id = t.id AND r.revision = t.current_revision WHERE t.id = $1`, [id])).rows[0];
        if (kind === "entry") return (await q(`SELECT CASE WHEN state = 'pending' THEN 1 ELSE 2 END AS revision, state, 'a line for the credit book' AS reason FROM udhaar_proposals WHERE id = $1`, [id])).rows[0];
        if (kind === "shop-rules" && id === org) return (await q(`SELECT version AS revision, state, 'the owner''s own rules' AS reason FROM company_skills ORDER BY version DESC LIMIT 1`)).rows[0];
        return undefined;
      });
      return r && BusinessEntry.parse({ subject, revision: Number(r.revision), state: r.state, reason: r.reason });
    },
  };
}
