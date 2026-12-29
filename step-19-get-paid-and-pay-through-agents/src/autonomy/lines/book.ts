// The bank lines in the company's record (migrations/050_autonomy.sql): what the worker proposed, and what a person said.
import { RUNGS, rank, type Rung } from "../../contracts/autonomy.ts";
import type { Category, FiledLine, Proposal, Verdict } from "../../contracts/bank-lines.ts";
import type { Query, TenantDb } from "../../records/db/types.ts";
import { payeeOf, type Earlier, type Line } from "./doer.ts";

export type BankLine = Line & {
  payee: string; proposed: Category | null; sure: boolean; because: string; verifier: string; rung: Rung; state: "watched" | "waits" | "filed"; category: Category | null; filedBy: string | null; filedAt: string | null;
  look: boolean; taskId: string | null; askedAt: string | null; settledBy: string | null; settledAt: string | null; seenAt: string;
};
const iso = (x: unknown) => (x == null ? null : new Date(x as string).toISOString());
const row = (r: any): BankLine => ({
  id: r.line_id, at: iso(r.line_at)!, summary: r.summary, direction: r.direction, amountPkr: Number(r.amount_pkr), payee: r.payee, proposed: r.proposed, sure: r.sure, because: r.because, verifier: r.verifier, rung: RUNGS[r.rung]!, state: r.state, category: r.category,
  filedBy: r.filed_by, filedAt: iso(r.filed_at), look: r.look, taskId: r.task_id, askedAt: iso(r.asked_at), settledBy: r.settled_by, settledAt: iso(r.settled_at), seenAt: iso(r.seen_at)!,
});
export const linesTx = async (q: Query, where = "true", v: unknown[] = []): Promise<BankLine[]> => (await q(`SELECT * FROM bank_lines WHERE ${where} ORDER BY seq`, v)).rows.map(row);
export const linesOf = (db: TenantDb, org: string, where?: string, v?: unknown[]) => db.withTenant(org, (q) => linesTx(q, where, v));
/** A person's own answers, oldest first. What the worker filed alone teaches it nothing until somebody has looked. */
export const earlierTx = async (q: Query): Promise<Earlier[]> => (await linesTx(q, "settled_by IS NOT NULL AND category IS NOT NULL")).map((l) => ({ payee: l.payee, direction: l.direction, category: l.category!, amountPkr: l.amountPkr, at: l.settledAt! }));

/** The line, seen once. False: it was seen before. */
export const seeTx = async (q: Query, l: Line, p: Proposal, v: Verdict, rung: Rung, state: "watched" | "waits", at: string): Promise<boolean> => (await q(
  `INSERT INTO bank_lines (org_id, line_id, line_at, payee, direction, amount_pkr, summary, proposed, sure, because, verifier, rung, state, seen_at)
   VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) ON CONFLICT DO NOTHING RETURNING line_id`,
  [l.id, l.at, payeeOf(l.summary), l.direction, l.amountPkr, l.summary.slice(0, 200), p.category, p.sure, p.because, v.verdict === "pass" ? "pass" : v.why, rank(rung), state, at])).rows.length === 1;
export const fileAloneTx = async (q: Query, id: string, look: boolean, at: string): Promise<boolean> =>
  (await q(`UPDATE bank_lines SET state = 'filed', category = proposed, filed_by = 'worker', filed_at = $2, look = $3 WHERE line_id = $1 AND state <> 'filed' RETURNING line_id`, [id, at, look])).rows.length === 1;
export const askTx = (q: Query, ids: readonly string[], task: string, at: string) => q(`UPDATE bank_lines SET task_id = $2, asked_at = $3 WHERE line_id = ANY($1)`, [ids, task, at]);
/** A person's answer on one line. It is filed the way she says, whoever filed it before. */
export const settleTx = async (q: Query, id: string, category: Category, person: string, at: string): Promise<BankLine | undefined> => {
  const was = (await linesTx(q, "line_id = $1", [id]))[0];
  if (!was) return undefined;
  await q(`UPDATE bank_lines SET state = 'filed', category = $2, filed_by = COALESCE(filed_by, $3), filed_at = COALESCE(filed_at, $4), look = false, settled_by = $3, settled_at = $4 WHERE line_id = $1`, [id, category, person, at]);
  return was;
};
export const asFiled = (l: Pick<BankLine, "id" | "proposed" | "amountPkr" | "direction">): FiledLine => ({ line: l.id, category: l.proposed!, amount_pkr: l.amountPkr, direction: l.direction });
