// The record of what was said between a company's worker and a partner's agent (step 17). An exchange that isn't here never
// happened: ours is written before it is sent, and theirs before it is looked at.
import { OPEN_STATES, type ExchangeState } from "../../contracts/partner.ts";
import type { Query, TenantDb } from "../db/types.ts";

type J = Record<string, unknown>;
export type Exchange = {
  id: string; direction: "out" | "in"; partner: string; skill: string; messageId: string; taskId: string | null; revision: number | null; a2aTaskId: string | null; contextId: string | null;
  state: ExchangeState; said: J; reply: J | null; reason: string | null; answerKey: string | null; answer: J | null; deadline: string | null; at: string; updatedAt: string;
};
export type NewExchange = Pick<Exchange, "id" | "direction" | "partner" | "skill" | "messageId" | "said" | "at"> & Partial<Pick<Exchange, "taskId" | "revision" | "a2aTaskId" | "contextId" | "state" | "deadline" | "reason">>;
export type Moved = Partial<Pick<Exchange, "a2aTaskId" | "contextId" | "reply" | "reason" | "answerKey" | "answer">>;
export interface Exchanges {
  /** Inside the door's own transaction, with its intent. False: it was written before. */
  writeTx(q: Query, x: NewExchange): Promise<boolean>;
  write(orgId: string, x: NewExchange): Promise<boolean>;
  get(orgId: string, id: string): Promise<Exchange | undefined>;
  byMessage(orgId: string, direction: "out" | "in", partner: string, messageId: string): Promise<Exchange | undefined>;
  byAnswer(orgId: string, answerKey: string): Promise<Exchange | undefined>;
  ofTask(orgId: string, taskId: string): Promise<Exchange[]>;
  /** Ours that haven't ended. */
  open(orgId: string): Promise<Exchange[]>;
  /** Moves it on, but only from a state it may leave. False: somebody else moved it first. */
  move(orgId: string, id: string, from: readonly ExchangeState[], to: ExchangeState, more: Moved, at: string): Promise<boolean>;
  /** Writes theirs down, unless this partner has sent `most` since a time: every question counts, a rejected one too. */
  writeIn(orgId: string, x: NewExchange, since: string, most: number): Promise<"written" | "known" | "too-many">;
}
const iso = (t: unknown) => (t ? new Date(t as string).toISOString() : null);
const row = (r: any): Exchange => ({
  id: r.id, direction: r.direction, partner: r.partner, skill: r.skill, messageId: r.message_id, taskId: r.task_id, revision: r.revision, a2aTaskId: r.a2a_task_id, contextId: r.context_id, state: r.state,
  said: r.said, reply: r.reply, reason: r.reason, answerKey: r.answer_key, answer: r.answer, deadline: iso(r.deadline), at: iso(r.at)!, updatedAt: iso(r.updated_at)!,
});
export function createNeonExchanges(db: TenantDb): Exchanges {
  const many = (o: string, where: string, v: unknown[] = []) => db.withTenant(o, async (q) => (await q(`SELECT * FROM partner_exchanges WHERE ${where} ORDER BY seq`, v)).rows.map(row));
  const writeTx: Exchanges["writeTx"] = async (q, x) => (await q(
    `INSERT INTO partner_exchanges (org_id, id, direction, partner, skill, message_id, task_id, revision, a2a_task_id, context_id, state, said, reason, deadline, at, updated_at)
     VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $14) ON CONFLICT DO NOTHING RETURNING id`,
    [x.id, x.direction, x.partner, x.skill, x.messageId, x.taskId ?? null, x.revision ?? null, x.a2aTaskId ?? null, x.contextId ?? null, x.state ?? "writing", JSON.stringify(x.said), x.reason ?? null, x.deadline ?? null, x.at])).rows.length === 1;
  return {
    writeTx, write: (o, x) => db.withTenant(o, (q) => writeTx(q, x)),
    get: async (o, id) => (await many(o, "id = $1", [id]))[0],
    byMessage: async (o, d, p, m) => (await many(o, "direction = $1 AND partner = $2 AND message_id = $3", [d, p, m]))[0],
    byAnswer: async (o, k) => (await many(o, "answer_key = $1", [k]))[0],
    ofTask: (o, t) => many(o, "task_id = $1", [t]),
    open: (o) => many(o, "direction = 'out' AND state = ANY($1)", [[...OPEN_STATES]]),
    move: (o, id, from, to, m, at) => db.withTenant(o, async (q) => (await q(
      `UPDATE partner_exchanges SET state = $3, a2a_task_id = COALESCE($4, a2a_task_id), context_id = COALESCE($5, context_id), reply = COALESCE($6, reply), reason = COALESCE($7, reason),
         answer_key = COALESCE($8, answer_key), answer = COALESCE($9, answer), updated_at = $10 WHERE id = $1 AND state = ANY($2) RETURNING id`,
      [id, [...from], to, m.a2aTaskId ?? null, m.contextId ?? null, m.reply ? JSON.stringify(m.reply) : null, m.reason?.slice(0, 500) ?? null, m.answerKey ?? null, m.answer ? JSON.stringify(m.answer) : null, at])).rows.length === 1),
    writeIn: (o, x, since, most) => db.withTenant(o, async (q) => {
      await q(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`partner-in:${o}:${x.partner}`]); // two at once can't both be the last one
      if ((await q(`SELECT 1 FROM partner_exchanges WHERE direction = 'in' AND partner = $1 AND message_id = $2`, [x.partner, x.messageId])).rows.length) return "known";
      if (Number((await q(`SELECT count(*) AS n FROM partner_exchanges WHERE direction = 'in' AND partner = $1 AND at >= $2`, [x.partner, since])).rows[0].n) >= most) return "too-many";
      return (await writeTx(q, x)) ? "written" : "known";
    }),
  };
}
