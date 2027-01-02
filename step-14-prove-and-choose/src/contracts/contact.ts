// The contact contract, version 1 (step 8): whom the worker may reach at one company, for what, how, and what proof each may
// give. Shaped on A2H (agent to human) 1.0, which is a proposal and not a standard: the names are ours to change here.
// No number or address stands in it. A channel names where the address is kept: the person's own linked WhatsApp number, or the
// verified address on the company's principal.
import { z } from "zod";
import { InterruptionPolicy } from "./interruption.ts";
import { Org } from "./tenant-envelope.ts";

export const CONTACT_VERSION = 1;
export const INTENTS = ["INFORM", "COLLECT", "AUTHORIZE", "ESCALATE", "RESULT"] as const;
export const CHANNELS = ["whatsapp", "email"] as const;
/** What a message may hold. "notice" says only that something waits, and where. */
export const DATA_CLASSES = ["notice", "task-summary", "amount"] as const;
/** From weakest to strongest. A chat message is on no list: it proves nothing. */
export const PROOFS = ["signed-in", "passkey"] as const;
export type Intent = (typeof INTENTS)[number]; export type Channel = (typeof CHANNELS)[number]; export type DataClass = (typeof DATA_CLASSES)[number]; export type Proof = (typeof PROOFS)[number];

const some = <const T extends readonly [string, ...string[]]>(x: T) => z.array(z.enum(x)).min(1).refine((a) => new Set(a).size === a.length, "named twice");
export const Contact = z.strictObject({
  user_id: z.string().min(1).max(64),
  name: z.string().min(1).max(80),
  role: z.enum(["owner", "accountant", "viewer"]),
  /** When and how they agreed to be contacted. Without it nobody is. */
  consent: z.strictObject({ at: z.iso.date(), how: z.string().min(3).max(200) }),
  intents: some(INTENTS),
  /** In order: the next is tried when one fails. */
  channels: z.array(z.strictObject({ channel: z.enum(CHANNELS), may_hold: some(DATA_CLASSES) })).min(1),
  time_zone: z.string().refine((z0) => { try { new Intl.DateTimeFormat("en", { timeZone: z0 }); return true; } catch { return false; } }, "not a time zone"),
  interruption: InterruptionPolicy,
  /** The proof needed up to each amount. Above the last, this person can't approve it. */
  approves: z.array(z.strictObject({ up_to_pkr: z.number().int().positive(), proof: z.enum(PROOFS) })),
}).superRefine((c, ctx) => {
  if (c.intents.includes("AUTHORIZE") !== c.approves.length > 0) ctx.addIssue({ code: "custom", path: ["approves"], message: "AUTHORIZE needs the proof for each amount, and only AUTHORIZE has one" });
  c.approves.forEach((b, i) => {
    const before = c.approves[i - 1];
    if (before && (b.up_to_pkr <= before.up_to_pkr || PROOFS.indexOf(b.proof) < PROOFS.indexOf(before.proof))) ctx.addIssue({ code: "custom", path: ["approves", i], message: "a larger amount can't need less proof" });
  });
});
export type Contact = z.infer<typeof Contact>;

export const ContactContract = z.strictObject({
  version: z.literal(CONTACT_VERSION),
  org: Org,
  people: z.array(Contact).min(1),
  /** Who is asked when nobody answers, in order. After the last, the work stops. */
  ladder: z.array(z.string()).min(1),
  /** The duties that may start those reminders. A duty that isn't named asks once and waits. */
  ladder_from: z.array(z.string().min(1).max(60)).max(20).default([]),
  remind_after_minutes: z.number().int().min(5).max(7 * 24 * 60),
  next_person_after_minutes: z.number().int().min(5).max(7 * 24 * 60),
  link_minutes: z.number().int().min(5).max(24 * 60),
}).superRefine((c, ctx) => {
  const ids = c.people.map((p) => p.user_id);
  if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", path: ["people"], message: "a person is there twice" });
  for (const id of c.ladder) if (!c.people.find((p) => p.user_id === id)?.intents.includes("AUTHORIZE")) ctx.addIssue({ code: "custom", path: ["ladder"], message: `${id} can't authorize anything here` });
});
export type ContactContract = z.infer<typeof ContactContract>;

/** The proof this person must give for this amount, or why they can't. */
export function proofFor(c: ContactContract | undefined, userId: string, amountPkr: number): { ok: true; proof: Proof } | { ok: false; reason: string } {
  const p = c?.people.find((x) => x.user_id === userId);
  if (!c) return { ok: false, reason: "this company hasn't said yet who may approve what, so nothing can be approved" };
  if (!p) return { ok: false, reason: "that person isn't among this company's contacts" };
  const band = p.approves.find((b) => amountPkr <= b.up_to_pkr);
  return band ? { ok: true, proof: band.proof } : { ok: false, reason: `Rs ${amountPkr.toLocaleString("en-US")} is more than ${p.name} may approve through me` };
}
export const enough = (given: Proof, needed: Proof) => PROOFS.indexOf(given) >= PROOFS.indexOf(needed);
