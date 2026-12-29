// The record of what two workers hand each other (step 16). A handoff is written here before it is queued and is read back from
// here when it arrives, so what counts is this row and never the message. It is on the task it came from, where a person reads it.
import { Answer, Handoff } from "../../contracts/handoff.ts";
import type { Query, TenantDb } from "../db/types.ts";

export type HandoffRow = { handoff: Handoff; sentAt: string; status: "sent" | "done" | "refused" | "overdue" | "dead"; code: string | null; answer: Answer | null; answeredAt: string | null };
export type CloseItem = { month: string; item: string; says: string; note: string; taskId: string; revision: number; handoffId: string; at: string };
export interface Handoffs {
  /** Inside the door's own transaction, with its intent. False: it was written before. */
  writeTx(q: Query, h: Handoff, at: string): Promise<boolean>;
  get(orgId: string, id: string): Promise<HandoffRow | undefined>;
  ofTask(orgId: string, taskId: string): Promise<HandoffRow[]>;
  /** Written once. The answer that stands is given back, whoever wrote it. */
  answer(orgId: string, a: Answer, at: string): Promise<HandoffRow>;
  /** No answer came: `overdue` at its deadline, `dead` when it failed every try. False if it was answered or ended already. */
  end(orgId: string, id: string, how: "overdue" | "dead", at: string): Promise<boolean>;
  /** Which worker is here, and whether it is on. Undefined: this company has no such worker. */
  worker(orgId: string, name: string): Promise<"on" | "off" | undefined>;
  /** The close worker's line and its answer, in one transaction. Again: nothing new is written. */
  closeItem(orgId: string, i: CloseItem, a: Answer): Promise<HandoffRow>;
  closeItems(orgId: string, month: string): Promise<CloseItem[]>;
}

const iso = (t: unknown) => new Date(t as string).toISOString();
const row = (r: any): HandoffRow => ({ handoff: Handoff.parse(r.handoff), sentAt: iso(r.sent_at), status: r.status, code: r.code, answer: r.answer ? Answer.parse(r.answer) : null, answeredAt: r.answered_at ? iso(r.answered_at) : null });
const one = async (q: Query, id: string) => { const r = (await q(`SELECT * FROM handoffs WHERE id = $1`, [id])).rows[0]; return r ? row(r) : undefined; };
/** An answer that comes after the deadline still counts: it says what happened. */
async function answerTx(q: Query, a: Answer, at: string): Promise<HandoffRow> {
  await q(`UPDATE handoffs SET status = $2, code = $3, answer = $4, answered_at = $5 WHERE id = $1 AND answer IS NULL`, [a.id, a.status, a.status === "refused" ? a.code : null, JSON.stringify(a), at]);
  return (await one(q, a.id))!;
}

export function createNeonHandoffs(db: TenantDb): Handoffs {
  const org = "current_setting('app.company_id', true)";
  return {
    writeTx: async (q, h, at) => (await q(
      `INSERT INTO handoffs (org_id, id, from_worker, to_worker, kind, task_id, revision, hops, handoff, sent_at, deadline) VALUES (${org}, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT DO NOTHING RETURNING id`,
      [h.id, h.from.worker, h.to, h.work.kind, h.task.id, h.task.revision, h.hops, JSON.stringify(h), at, h.deadline])).rows.length === 1,
    get: (o, id) => db.withTenant(o, (q) => one(q, id)),
    ofTask: (o, t) => db.withTenant(o, async (q) => (await q(`SELECT * FROM handoffs WHERE task_id = $1 ORDER BY seq`, [t])).rows.map(row)),
    answer: (o, a, at) => db.withTenant(o, (q) => answerTx(q, a, at)),
    end: (o, id, how, at) => db.withTenant(o, async (q) => (await q(`UPDATE handoffs SET status = $2, answered_at = $3 WHERE id = $1 AND status = 'sent' RETURNING id`, [id, how, at])).rows.length === 1),
    worker: (o, name) => db.withTenant(o, async (q) => (await q(`SELECT status FROM company_workers WHERE worker = $1`, [name])).rows[0]?.status),
    closeItem: (o, i, a) => db.withTenant(o, async (q) => {
      // Locked until this is written, so the task can't move in between.
      const t = (await q(`SELECT status, current_revision FROM tasks WHERE id = $1 FOR SHARE`, [i.taskId])).rows[0];
      if (t?.status !== "open" || t.current_revision !== i.revision) throw new Error("the task moved while its checklist line was written");
      await q(`INSERT INTO close_items (org_id, month, item, says, note, task_id, revision, handoff_id, at) VALUES (${org}, $1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING`,
        [i.month, i.item, i.says, i.note, i.taskId, i.revision, i.handoffId, i.at]);
      return answerTx(q, a, i.at);
    }),
    closeItems: (o, month) => db.withTenant(o, async (q) => (await q(`SELECT DISTINCT ON (item) * FROM close_items WHERE month = $1 ORDER BY item, seq DESC`, [month])).rows.map((r) => ({
      month: r.month, item: r.item, says: r.says, note: r.note, taskId: r.task_id, revision: r.revision, handoffId: r.handoff_id, at: iso(r.at),
    }))),
  };
}
/** The database owner says which workers a company has (scripts/company-worker.ts). */
export const saveCompanyWorker = (q: Query, orgId: string, worker: string, status: "on" | "off") =>
  q(`INSERT INTO company_workers (org_id, worker, status) VALUES ($1, $2, $3) ON CONFLICT (org_id, worker) DO UPDATE SET status = $3`, [orgId, worker, status]);
