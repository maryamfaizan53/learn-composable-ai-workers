// What a person writes back (step 8). The number was linked by the person themselves, so the company and the person come from that
// link and never from the text. A reply is an event like any other and data like any other: it can stop our messages or answer a
// question we asked. It can't approve anything, whatever it says.
import type { WorkerEvent } from "../contracts/event.ts";
import type { Channel } from "../contracts/contact.ts";
import type { TenantDb } from "../records/db/types.ts";
import { LEASE_MS, type EventKeys } from "../intake/event-keys.ts";
import type { IntakeLog } from "../intake/log.ts";
import { receive } from "../intake/receive.ts";
import { saysStop, setOptOut } from "./contacts.ts";
import { messagesOf } from "./gateway.ts";

export type Reply = { org: string; userId: string; channel: Channel; messageId: string; text: string; at: string };
/** "other": it answers nothing of ours, so it is the person's own message and goes on to their conversation. */
export type Took = "stopped" | "answered" | "not-an-approval" | "duplicate" | "other";
export const SAY: Partial<Record<Took, string>> = {
  stopped: "Theek hai, ab main yahan paigham nahi bhejunga. Dobara shuru karne ke liye app mein sign in karein.",
  answered: "Shukriya, likh liya.",
  "not-an-approval": "Main chat mein manzoori nahi le sakta. Meherbani kar ke link khol kar manzoori dein; wahan poori tafseel hai. Abhi kuch nahi hua.",
};
/** Words people use for yes. They only choose the sentence we answer with. */
const YES = /^\s*(yes|ok(ay)?|approved?|haan|han|ji( haan)?|theek hai|kar do|manzoor)\b|^\s*👍/iu;

export async function takeReply(d: { db: TenantDb; keys: EventKeys; log: IntakeLog; now(): string }, r: Reply): Promise<Took> {
  const open = (await messagesOf(d.db, r.org)).filter((x) => x.userId === r.userId && x.status !== "failed");
  const question = open.filter((x) => x.intent === "COLLECT" && !x.answer).at(-1), approval = open.filter((x) => x.intent === "AUTHORIZE").at(-1);
  const e: WorkerEvent = { version: 1, orgId: r.org, source: "whatsapp", sender: { verified_by: "channel-signature", id: r.userId }, eventId: r.messageId, type: "reply", dutyId: (question ?? approval)?.duty ?? "conversation", occurredAt: r.at, receivedAt: d.now(), late: false, payload: { text: r.text } };
  const key = `reply/${r.channel}/${r.messageId}`;
  const x = await receive<Took>({ log: d.log }, e, {
    claim: async () => { const c = await d.keys.claim(r.org, key, e.dutyId, Date.parse(d.now()), LEASE_MS); return c.kind === "claimed" ? "new" : c.status === "processing" ? "busy" : "duplicate"; },
    wake: async () => {
      const done = async (value: Took, detail: string) => { if (value !== "other") await d.keys.done(r.org, key); return { value, detail, ...(value === "other" ? { decision: "unwanted" as const } : {}) }; };
      if (saysStop(r.text)) { await setOptOut(d.db, r.org, r.userId, r.channel, true, `wrote "${r.text.trim().slice(0, 40)}"`, d.now()); return done("stopped", "asked for no more messages"); }
      if (approval && YES.test(r.text)) return done("not-an-approval", "a yes in a chat approves nothing");
      if (question) {
        await d.db.withTenant(r.org, async (q) => { await q(`UPDATE person_messages SET answer = $2, answered_at = $3 WHERE id = $1 AND answer IS NULL`, [question.id, r.text.slice(0, 2000), d.now()]); });
        return done("answered", `answers ${question.id}`);
      }
      return done("other", "not an answer to anything I asked");
    },
  });
  // Its own conversation has it, and that keeps its own count of messages.
  return x.value ?? (x.claimed === "busy" ? "other" : "duplicate");
}
