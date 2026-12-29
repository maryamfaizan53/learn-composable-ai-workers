// The one way the worker reaches a person (step 8), shaped on A2H's five intents. Every message asks authorize(), goes through
// the door, and is written down before it is sent. Code decides who, on which channel and what it may hold; a model can only
// offer the words. What leaves by a chat is a notice; the figures stay on our own page.
import { workerEnvelope } from "../contracts/tenant-envelope.ts";
import type { Channel, Contact, ContactContract, DataClass, Intent } from "../contracts/contact.ts";
import { actTx } from "../identity/activity.ts";
import { ActionRefused, type Run } from "../role/gate.ts";
import type { TenantDb } from "../records/db/types.ts";
import { act, command, type Ended, type Go } from "../records/dsor/door.ts";
import { createNeonDoorLog } from "../records/dsor/log.ts";
import { createNeonKsor } from "../records/ksor/ksor.ts";
import { BY_WORKER } from "../records/made-by.ts";
import { pakistanDate } from "../money/index.ts";
import { sha256 } from "../records/dsor/policy/hash.ts";
import { contactsOf, optedOutTx, personOf } from "./contacts.ts";
import { deliverAfterQuietHours } from "./quiet-hours.ts";

export const CONTACT = "contact-person";
/** The channel says that nothing was sent. Any other error may mean that it was, and is never tried again. */
export class NotSent extends Error {}
/** A channel finds the person's address itself, from where they or the owner put it. No caller gives one. */
export type Send = (to: { org: string; userId: string }, m: { key: string; text: string; duty: string; taskId: string | null; revision: number | null }) => Promise<{ id: string }>;
export type GatewayDeps = {
  db: TenantDb; run: Run; now(): string;
  channels: Partial<Record<Channel, Send>>;
  /** What no chat may hold: names from outside the company, and words that leave for nobody. */
  outside: string[]; privateWords: string[];
  /** Our own pages: the inbox, and the approval page for a new link. */
  inboxUrl: string; approvalUrl(token: string): string;
};
export type Message = { intent: Intent; userId: string; key: string; text: string; taskId: string | null; revision: number | null; /** Waiting until morning would cost the choice; worked out by code. */ cantWait?: boolean };
export type Reached = { status: "sent"; id: string; channel: Channel; at: string } | { status: "already"; id: string } | { status: "waits"; until: string; reason: string } | { status: "unknown" | "failed" | "refused"; reason: string };

/** What a text holds, read by code. Undefined: something that leaves for nobody. */
export function classOf(text: string, d: Pick<GatewayDeps, "outside" | "privateWords">): DataClass | undefined {
  const t = text.toLowerCase(), has = (words: string[]) => words.some((w) => w && t.includes(w.toLowerCase()));
  if (has(d.privateWords) || /\bKEY_[A-Z0-9_]{4,}|\b(iban|account (number|no\.?)|password|otp|pin)\b|\bPK\d{2}[A-Z]{4}/i.test(text)) return undefined;
  if (/\d{1,3}(,\d{3})+|\b\d{4,}\b|\b(rs|pkr|aed|usd)\b\.?\s*\d/i.test(text)) return "amount";
  return has(d.outside) || /@/.test(text) ? "task-summary" : "notice";
}
const NOTICE: Record<Intent, string> = {
  INFORM: "there is news for you in your inbox", COLLECT: "I have a question for you in your inbox", AUTHORIZE: "something needs your approval",
  ESCALATE: "something needs you and nobody has answered yet", RESULT: "what you asked for is finished",
};
const ORDER = ["notice", "task-summary", "amount"];

export async function contactPerson(d: GatewayDeps, m: Message): Promise<Reached> {
  const e = d.run.envelope, org = e.orgId, refuse = async (rule: string, reason: string): Promise<Reached> => { await d.run.refuse(CONTACT, rule, reason); return { status: "refused", reason }; };
  if (!e.dutyId) return refuse("a-duty-asks", "only a duty of mine writes to a person first");
  const may = await d.run.check({ name: CONTACT }, { fresh: true });
  if (may.decision !== "allow") throw new ActionRefused(CONTACT, may);
  const c = await contactsOf(d.db, org), p = personOf(c, m.userId);
  if (!c || !p) return refuse("contact-list", "that person isn't among this company's contacts");
  if (!p.intents.includes(m.intent)) return refuse("contact-intent", `${p.name} hasn't agreed to a message of the kind ${m.intent}`);
  const cls = classOf(m.text, d);
  if (!cls) return refuse("contact-data", "that text holds something that may never leave in a message");
  if (m.taskId && !(await stillThere(d.db, org, m.taskId, m.revision))) return refuse("contact-task", "that task changed or closed since");
  const wait = await notNow(d, p, m);
  if (wait) return wait;

  const key = `contact:${m.key}`, context = workerEnvelope({ orgId: org, dutyId: e.dutyId, caseId: m.taskId, eventId: e.eventId, requestId: e.requestId });
  const x = await act<Reached>({ log: createNeonDoorLog(d.db), relied: createNeonKsor(d.db).relied, now: d.now, by: BY_WORKER }, context,
    command({ action: CONTACT, arguments: { person: m.userId, intent: m.intent, text: await sha256(m.text) }, key, context, subject: m.taskId ? `task:${m.taskId}` : key, revision: m.revision ?? 0 }), {
      revisionNow: async () => (m.taskId ? ((await stillThere(d.db, org, m.taskId, m.revision)) ? (m.revision ?? 0) : undefined) : undefined),
      first: (go) => send(d, c, p, m, cls, go),
      again: async () => { const r = await messageBy(d.db, org, m.key); return r?.status === "sent" ? ended({ status: "already", id: r.id }) : ended({ status: "unknown", reason: "I don't know whether that message arrived, so I won't send it twice" }); },
    });
  return x.data ?? { status: "refused", reason: x.reason };
}
const ended = (r: Reached): Ended<Reached> => ({ data: r, reason: "reason" in r ? r.reason : r.status, status: r.status === "sent" ? "done" : r.status === "already" ? "already_done" : r.status === "unknown" ? "OUTCOME_UNKNOWN" : r.status === "failed" ? "nothing_happened" : "refused" });

/** Quiet hours and the day's most. A result she asked for is no interruption, and neither is the one message that can't wait. */
async function notNow(d: GatewayDeps, p: Contact, m: Message): Promise<Reached | undefined> {
  if (m.intent === "RESULT") return undefined;
  const now = d.now(), q = p.interruption, until = deliverAfterQuietHours(now, q.quiet_hours, !!m.cantWait && q.breaks_quiet_hours !== "never");
  if (Date.parse(until) > Date.parse(now)) return { status: "waits", until, reason: "these are your quiet hours" };
  const today = (await messagesOf(d.db, d.run.envelope.orgId)).filter((x) => x.userId === p.user_id && x.key !== m.key && x.intent !== "RESULT" && x.status !== "failed" && pakistanDate(x.at) === pakistanDate(now)).length;
  if (today < q.max_a_day) return undefined;
  const t = new Date(Date.parse(`${pakistanDate(now)}T00:00:00+05:00`) + 86_400_000).toISOString();
  return { status: "waits", until: deliverAfterQuietHours(t, q.quiet_hours, false), reason: `${p.name} had ${q.max_a_day} messages from me today, which is the most` };
}

async function send(d: GatewayDeps, c: ContactContract, p: Contact, m: Message, cls: DataClass, go: Go): Promise<Ended<Reached>> {
  const org = d.run.envelope.orgId, duty = d.run.envelope.dutyId!, id = `msg-${crypto.randomUUID()}`, at = d.now();
  const out = await d.db.withTenant(org, (q) => optedOutTx(q, p.user_id));
  const ways = p.channels.filter((x) => d.channels[x.channel] && !out.includes(x.channel));
  if (!ways.length) return ended({ status: "refused", reason: out.length ? `${p.name} said stop, so I don't write to them` : `there is no way to reach ${p.name} yet` });
  let url = d.inboxUrl;
  if (m.intent === "AUTHORIZE") {
    if (!m.taskId || m.revision === null) return ended({ status: "refused", reason: "an approval is for one revision of one task" });
    url = d.approvalUrl(await makeLink(d.db, org, { userId: p.user_id, taskId: m.taskId, revision: m.revision, at, minutes: c.link_minutes }));
  }
  await d.db.withTenant(org, async (q) => {
    await q(`INSERT INTO person_messages (org_id, id, message_key, user_id, intent, data_class, duty, task_id, revision, body, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`, [id, m.key, p.user_id, m.intent, cls, duty, m.taskId, m.revision, m.text, at]);
    await go(q);
    await actTx(q, { actionKey: `contact:${m.key}`, action: CONTACT, duty, taskId: m.taskId, revision: m.revision, spendKey: m.taskId, detail: `${m.intent} to ${p.name}` }, at);
  });
  const tried: { channel: Channel; ended: string }[] = [];
  const settle = (status: "sent" | "unknown" | "failed", channel: Channel | null, provider: string | null) =>
    d.db.withTenant(org, async (q) => { await q(`UPDATE person_messages SET status = $2, channel = $3, provider_id = $4, tried = $5 WHERE id = $1`, [id, status, channel, provider, JSON.stringify(tried)]); });
  for (const { channel, may_hold } of ways) {
    // The words themselves only where the channel may hold them; a chat gets a notice and the way to our page.
    const words = may_hold.some((x) => ORDER.indexOf(x) >= ORDER.indexOf(cls)) ? m.text : `${NOTICE[m.intent]}`;
    try {
      const r = await d.channels[channel]!({ org, userId: p.user_id }, { key: `${m.key}:${channel}`, text: `Ledger Desk (the shop's AI worker): ${words}. ${url}`.replace(/([.?!])\. /, "$1 "), duty, taskId: m.taskId, revision: m.revision });
      tried.push({ channel, ended: "sent" });
      await settle("sent", channel, r.id);
      return ended({ status: "sent", id, channel, at });
    } catch (e) {
      tried.push({ channel, ended: e instanceof NotSent ? `not sent: ${e.message}`.slice(0, 120) : "unknown" });
      if (!(e instanceof NotSent)) { await settle("unknown", channel, null); return ended({ status: "unknown", reason: "I got no clear answer, so I don't know whether it arrived" }); }
    }
  }
  await settle("failed", null, null);
  return ended({ status: "failed", reason: `no channel to ${p.name} worked` });
}

const stillThere = (db: TenantDb, org: string, id: string, revision: number | null) => db.withTenant(org, async (q) => {
  const t = (await q(`SELECT status, current_revision FROM tasks WHERE id = $1`, [id])).rows[0];
  return t?.status === "open" && (revision === null || t.current_revision === revision);
});

export type MessageRow = { id: string; key: string; userId: string; intent: Intent; dataClass: DataClass; duty: string; taskId: string | null; revision: number | null; text: string; channel: Channel | null; tried: { channel: Channel; ended: string }[]; status: "writing" | "sent" | "unknown" | "failed"; at: string; answer: string | null; answeredAt: string | null };
const row = (r: any): MessageRow => ({ id: r.id, key: r.message_key, userId: r.user_id, intent: r.intent, dataClass: r.data_class, duty: r.duty, taskId: r.task_id, revision: r.revision, text: r.body, channel: r.channel, tried: r.tried, status: r.status, at: new Date(r.at).toISOString(), answer: r.answer, answeredAt: r.answered_at ? new Date(r.answered_at).toISOString() : null });
export const messagesOf = (db: TenantDb, org: string): Promise<MessageRow[]> => db.withTenant(org, async (q) => (await q(`SELECT * FROM person_messages ORDER BY seq`)).rows.map(row));
const messageBy = async (db: TenantDb, org: string, key: string) => (await messagesOf(db, org)).find((x) => x.key === key);

// The link of a request for approval: it opens our page for one person, one task and one revision, once. It approves nothing.
export type Link = { userId: string; taskId: string; revision: number; expiresAt: string; usedAt: string | null };
export async function makeLink(db: TenantDb, org: string, l: { userId: string; taskId: string; revision: number; at: string; minutes: number }): Promise<string> {
  const token = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  await db.withTenant(org, async (q) => { await q(`INSERT INTO approval_links (org_id, token_hash, user_id, task_id, revision, made_at, expires_at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6)`, [await sha256(token), l.userId, l.taskId, l.revision, l.at, new Date(Date.parse(l.at) + l.minutes * 60_000).toISOString()]); });
  return token;
}
export const linkOf = (db: TenantDb, org: string, token: string): Promise<Link | undefined> => db.withTenant(org, async (q) => {
  const r = (await q(`SELECT * FROM approval_links WHERE token_hash = $1`, [await sha256(token)])).rows[0];
  return r && { userId: r.user_id, taskId: r.task_id, revision: r.revision, expiresAt: new Date(r.expires_at).toISOString(), usedAt: r.used_at ? new Date(r.used_at).toISOString() : null };
});
/** True for one caller only, however many press at once. */
export const useLink = (db: TenantDb, org: string, token: string, at: string): Promise<boolean> => db.withTenant(org, async (q) =>
  (await q(`UPDATE approval_links SET used_at = $2 WHERE token_hash = $1 AND used_at IS NULL AND expires_at > $2 RETURNING token_hash`, [await sha256(token), at])).rows.length === 1);
