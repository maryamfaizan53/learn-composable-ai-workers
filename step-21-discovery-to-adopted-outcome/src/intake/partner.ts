// A question from a partner's agent at the door (step 17). By here a key has said which company and which partner it is. In order:
// the shape of the question, a duty of this company that takes it, the day's cap, one row under the partner's own message ID, and
// only then the queue. A question that isn't taken is `rejected`, and wakes nothing. No source is read and no model asked here.
import { StatusAnswer, StatusQuestion, type Partner } from "../contracts/partner.ts";
import type { Exchange, Exchanges } from "../records/ssor/partners.ts";

export type PartnerEvent = { version: 1; orgId: string; id: string };
export type AskedDeps = {
  record: Exchanges; partnerOf(orgId: string, id: string): Partner | undefined; now(): string; midnight(now: string): string;
  /** Is there an active duty at this company that takes a partner's message? */
  takes(orgId: string, dutyId: string): Promise<boolean>;
  publish(e: PartnerEvent): Promise<unknown>;
  /** The day's cap is reached: a person hears it, once a day. */
  tooMany(orgId: string, p: Partner): Promise<void>;
};
export type ShownRow = { taskId: string; contextId: string; state: "working" | "completed" | "rejected" | "failed"; answer?: StatusAnswer; at: string };
const PRE = "pq:";
export function shownRow(x: Exchange): ShownRow {
  const s = { taskId: x.a2aTaskId!, contextId: x.contextId!, at: x.updatedAt }, a = x.state === "answered" ? StatusAnswer.safeParse(x.reply) : undefined;
  return a?.success ? { ...s, state: "completed", answer: a.data } : { ...s, state: x.state === "writing" ? "working" : x.state === "rejected" ? "rejected" : "failed" };
}

export async function askedByPartner(d: AskedDeps, c: { orgId: string; partner: string }, q: { messageId: string; data: unknown }): Promise<ShownRow> {
  const p = d.partnerOf(c.orgId, c.partner), now = d.now(), ids = { a2aTaskId: crypto.randomUUID(), contextId: crypto.randomUUID() };
  const rejected: ShownRow = { taskId: ids.a2aTaskId, contextId: ids.contextId, state: "rejected", at: now };
  if (!p?.asks) return rejected;
  const asked = StatusQuestion.safeParse(q.data), ok = asked.success && p.asks.skills.includes(asked.data.skill) && (await d.takes(c.orgId, p.asks.duty));
  const w = await d.record.writeIn(c.orgId, {
    id: PRE + ids.a2aTaskId, direction: "in", partner: p.id, skill: asked.success ? asked.data.skill : "none", messageId: q.messageId, ...ids, at: now,
    // Of a question that doesn't fit, only that it didn't is kept.
    said: asked.success ? { ...asked.data } : {}, state: ok ? "writing" : "rejected", ...(ok ? {} : { reason: asked.success ? "no duty here takes it" : "not a question this worker takes" }),
  }, d.midnight(now), p.asks.a_day);
  if (w === "too-many") { await d.tooMany(c.orgId, p); return rejected; }
  const row = w === "known" ? await d.record.byMessage(c.orgId, "in", p.id, q.messageId) : await d.record.get(c.orgId, PRE + ids.a2aTaskId);
  if (!row) return rejected;
  // A copy that comes while the first is waiting may be here because the queue failed, so the event is sent again. Intake takes it once.
  if (row.state === "writing") await d.publish({ version: 1, orgId: c.orgId, id: row.id });
  return shownRow(row);
}
/** What a partner may see: its own question, by the ID we gave it. */
export async function askedAgain(d: Pick<AskedDeps, "record">, c: { orgId: string; partner: string }, taskId: string): Promise<ShownRow | undefined> {
  const x = await d.record.get(c.orgId, PRE + taskId);
  return x && x.direction === "in" && x.partner === c.partner ? shownRow(x) : undefined;
}
