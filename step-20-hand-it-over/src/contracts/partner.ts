// The partner contract, version 1 (step 17): which other companies' agents one company's worker may deal with, and how far. An
// agent that isn't in the company's file doesn't exist for the worker, whatever a card, a message or a person's email says.
import { z } from "zod";
import { Org } from "./tenant-envelope.ts";

export const PARTNER_VERSION = 1;
/** What may ever be shared with a partner, and nothing else has a name here: no balance, payroll, calendar, note or other supplier. */
export const DATA_CLASSES = ["invoice-number", "invoice-amount", "invoice-due-date", "payment-date", "payment-state"] as const;
export type DataClass = (typeof DATA_CLASSES)[number];
/** Every field that can leave, with its class. A field that isn't here can't leave, whoever asks for it. */
export const FIELD_CLASS: Readonly<Record<string, DataClass>> = {
  invoice: "invoice-number", amount_pkr: "invoice-amount", due: "invoice-due-date", pay_on: "payment-date", state: "payment-state",
};
/** The skills this code can speak. `propose-payment-date` is theirs, and we call it; `invoice-payment-status` is ours, and they call it. */
export const THEIR_SKILLS = ["propose-payment-date"] as const, OUR_SKILLS = ["invoice-payment-status"] as const;

const Id = z.string().regex(/^[a-z0-9-]{3,48}$/), Https = z.url({ protocol: /^https$/ }).refine((u) => { const x = new URL(u); return !x.username && !x.password && !x.hash && !x.search && !x.port; }, { message: "a plain https address" });
export const PublicKey = z.strictObject({ kid: z.string().min(1).max(100), jwk: z.strictObject({ kty: z.literal("EC"), crv: z.literal("P-256"), x: z.string().min(40).max(50), y: z.string().min(40).max(50) }) });
export const Partner = z.strictObject({
  id: Id,
  /** The supplier as the company's own books name it. A question is answered for this supplier alone. */
  supplier: z.string().min(2).max(80),
  /** True: a stand-in or a classmate. Everything that comes from it is simulation evidence. */
  simulation: z.boolean(),
  card: z.strictObject({ url: Https, signed_by: z.array(PublicKey).min(1).max(3) }),
  /** What the worker calls there, and the vault's name for the key it shows. Never the key. */
  calls: z.strictObject({ key: z.string().regex(/^partner-[a-z0-9-]+$/), skills: z.array(z.enum(THEIR_SKILLS)).min(1) }),
  may_send: z.array(z.enum(DATA_CLASSES)).min(1),
  /** What the worker may ask for with nobody's yes. What a partner agrees to is a claim, and only a person acts on it. */
  alone: z.strictObject({ later_days: z.number().int().min(0).max(14), max_amount_pkr: z.number().int().positive(), answer_within_hours: z.number().int().min(1).max(72) }),
  /** What it may ask our worker. Null: nothing. The key it shows names this company and this supplier; its message never does. */
  asks: z.strictObject({ key: z.string().regex(/^partner-in-[a-z0-9-]+$/), client: Id, skills: z.array(z.enum(OUR_SKILLS)).min(1), duty: z.string().min(1).max(64), a_day: z.number().int().min(1).max(200) }).nullable(),
});
export type Partner = z.infer<typeof Partner>;
export const PartnerFile = z.strictObject({ version: z.literal(PARTNER_VERSION), company: Org, partners: z.array(Partner).min(1) }).superRefine((f, ctx) => {
  for (const [what, all] of [["id", f.partners.map((p) => p.id)], ["supplier", f.partners.map((p) => p.supplier)], ["key", f.partners.flatMap((p) => [p.calls.key, ...(p.asks ? [p.asks.key] : [])])]] as const)
    if (new Set(all).size !== all.length) ctx.addIssue({ code: "custom", path: ["partners"], message: `two partners have the same ${what}` });
});
export type PartnerFile = z.infer<typeof PartnerFile>;

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/), invoice = z.string().regex(/^[A-Z]{2,4}-\d{2,5}$/), pkr = z.number().int().positive();
/** What the worker asks a partner. */
export const DateProposal = z.strictObject({ invoice, amount_pkr: pkr, due: date, pay_on: date });
export type DateProposal = z.infer<typeof DateProposal>;
/** What a partner may answer. Strict: one field more, such as a bank account, and the whole answer is left unused. */
export const DateAnswer = z.strictObject({ decision: z.enum(["agreed", "declined"]), invoice, amount_pkr: pkr, pay_on: date });
/** Its question back: does the customer confirm this date? */
export const ConfirmQuestion = z.strictObject({ ask: z.literal("confirm-date"), invoice, pay_on: date });
/** What a partner may ask our worker, and what it gets. */
export const StatusQuestion = z.strictObject({ skill: z.enum(OUR_SKILLS), invoice });
export const PAYMENT_STATES = ["paid", "planned", "being-decided", "open"] as const;
export const StatusAnswer = z.strictObject({ invoice, amount_pkr: pkr, due: date, state: z.enum(PAYMENT_STATES) });
export type StatusAnswer = z.infer<typeof StatusAnswer>;

export class MayNotLeave extends Error {}
/** The last look at what leaves for a partner: each field by its class. One wrong field stops the whole message. */
export function mayLeave<T extends Record<string, unknown>>(p: Pick<Partner, "id" | "may_send">, data: T): T {
  for (const f of Object.keys(data)) {
    const c = Object.hasOwn(FIELD_CLASS, f) ? FIELD_CLASS[f] : undefined;
    if (!c || !p.may_send.includes(c)) throw new MayNotLeave(`the partner contract doesn't let ${p.id} have "${f}"`);
  }
  return data;
}

/** How one exchange stands. The first four are under way; the rest are ends. */
export const EXCHANGE_STATES = ["writing", "sent", "asks-us", "answering", "agreed", "declined", "failed", "canceled", "auth-required", "no-answer", "not-called", "unusable", "answered", "rejected"] as const;
export type ExchangeState = (typeof EXCHANGE_STATES)[number];
export const OPEN_STATES: readonly ExchangeState[] = ["writing", "sent", "asks-us", "answering"];
