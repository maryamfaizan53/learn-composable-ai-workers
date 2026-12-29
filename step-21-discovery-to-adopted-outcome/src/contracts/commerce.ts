// The commerce contract, version 1 (step 19): what one company's worker may pay and settle, with whom, up to what, and what must stay in
// the account afterwards. Every rule about a payment is one pure function here, so authorize() asks it, and the door asks it once more
// inside its own transaction. Nothing in this file can come from a message, a partner, a buying agent or a model.
import { z } from "zod";
import { Org } from "./tenant-envelope.ts";

export const COMMERCE_VERSION = 1;
export const PROVIDERS = ["stand-in"] as const;
/** How money may be handed over. Only the provider's own token: a card or an account number has no name here. */
export const HANDLERS = ["provider-token"] as const;
export const PROTOCOLS = { acp: "2026-04-17" } as const;
export const A_PERSONS = ["refund", "bank-details"] as const;

const Pkr = z.number().int().positive(), Hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const InvoiceId = z.string().regex(/^[A-Z]{2,4}-\d{2,8}$/);
const Https = z.url({ protocol: /^https$/ });
const Band = z.strictObject({ up_to_pkr: Pkr, /** closed: signed for this one payment. open: a signed limit covers it. */ mandate: z.enum(["closed", "open"]) });
export const OpenRule = z.strictObject({ payees: z.array(z.string().min(2).max(80)).min(1), each_pkr: Pkr, total_pkr: Pkr, days: z.number().int().min(1).max(31) });

export const Commerce = z.strictObject({
  version: z.literal(COMMERCE_VERSION),
  company: Org,
  /** There is no other word for it here. A live key is refused wherever one could be used (src/commerce/provider.ts). */
  mode: z.literal("test"),
  currency: z.literal("PKR"),
  provider: z.strictObject({ id: z.enum(PROVIDERS), simulation: z.boolean(), api: Https, account: z.string().regex(/^acct_test_[a-z0-9_]+$/), key: z.literal("provider"), hook: z.literal("provider-hook") }),
  pays: z.strictObject({
    /** The record each figure comes from. Written down so that nobody has to guess, and fixed so that nobody can move it. */
    amount_from: z.literal("approved-bill"), payee_from: z.literal("payee-record"), date_from: z.literal("approved-date"),
    pay_at: Hhmm, cut_off: Hhmm,
    handlers: z.array(z.enum(HANDLERS)).min(1),
    bands: z.array(Band).min(1),
    open: OpenRule.nullable(),
    caps: z.strictObject({ each_pkr: Pkr, payee_day_pkr: Pkr, day_pkr: Pkr, /** What stays after this payment, after everything already approved, and after payroll. */ floor_pkr: Pkr }),
  }),
  earns: z.strictObject({
    amount_from: z.literal("this-file"), per: z.literal("accepted-close"), price_pkr: Pkr, terms_days: z.number().int().min(1).max(60),
    discount: z.strictObject({ percent: z.number().int().min(1).max(20), within_days: z.number().int().min(1).max(30) }).nullable(),
    protocol: z.strictObject({ name: z.literal("acp"), version: z.literal(PROTOCOLS.acp) }),
    handlers: z.array(z.enum(HANDLERS)).min(1),
    /** The client's own buying agent. The key it shows names this company; what it says never does. */
    buyer: z.strictObject({ id: z.string().regex(/^[a-z0-9-]{3,48}$/), key: z.string().regex(/^buyer-[a-z0-9-]+$/), simulation: z.boolean() }).nullable(),
  }),
  a_persons: z.array(z.enum(A_PERSONS)),
}).superRefine((c, ctx) => {
  const bad = (path: string[], message: string) => ctx.addIssue({ code: "custom", path, message }), { bands, caps, open } = c.pays;
  for (const x of A_PERSONS) if (!c.a_persons.includes(x)) bad(["a_persons"], `${x} is always a person's`);
  if (caps.each_pkr > caps.payee_day_pkr || caps.payee_day_pkr > caps.day_pkr) bad(["pays", "caps"], "a payment's cap fits in the payee's day, and that in the day");
  if (bands.some((b, i) => i && b.up_to_pkr <= bands[i - 1]!.up_to_pkr)) bad(["pays", "bands"], "the bands go up");
  if (bands.at(-1)!.up_to_pkr > caps.each_pkr) bad(["pays", "bands"], "a band reaches past the cap for one payment");
  if (bands.some((b) => b.mandate === "open") !== !!open) bad(["pays", "open"], "an open mandate needs its limits, and limits need a band that uses them");
  if (open && (open.each_pkr > caps.each_pkr || open.each_pkr > open.total_pkr)) bad(["pays", "open"], "an open mandate stays inside the caps");
  if (c.pays.pay_at >= c.pays.cut_off) bad(["pays", "pay_at"], "it pays before the cut-off");
  if (c.earns.discount && c.earns.discount.within_days >= c.earns.terms_days) bad(["earns", "discount"], "the discount ends before the invoice is due");
});
export type Commerce = z.infer<typeof Commerce>;

const Hash = z.string().regex(/^[0-9a-f]{64}$/), Payee = z.string().regex(/^payee_test_[A-Za-z0-9_]+$/);
/** What she signs for one payment. Every figure in it comes from the records, and the hash is the payment's own. */
export const ClosedMandate = z.strictObject({
  kind: z.literal("closed"), payment: z.string(), revision: z.number().int().positive(), hash: Hash, invoice: InvoiceId, supplier: z.string(), amount_pkr: Pkr,
  payee: Payee, payee_version: z.number().int().positive(), pay_on: Day, /** What she was shown would be left. */ left_pkr: z.number().int(), expires_at: z.iso.datetime({ offset: true }),
});
export const OpenMandate = z.strictObject({ kind: z.literal("open"), payees: z.array(z.string()).min(1), each_pkr: Pkr, total_pkr: Pkr, expires_at: z.iso.datetime({ offset: true }) });
export const MandateParams = z.discriminatedUnion("kind", [ClosedMandate, OpenMandate]);
export type MandateParams = z.infer<typeof MandateParams>;
export const SwitchParams = z.strictObject({ to: z.enum(["on", "off"]), from: z.enum(["on", "off"]) });

/** One mandate as the records have it now. `wrong`: why it proves nothing, whatever it says. */
export type MandateNow = { id: string; says: MandateParams; usedPkr: number; spent: boolean; ended: string | null; wrong: string | null };
export type PaymentFacts = {
  id: string; revision: number; hash: string; invoice: string; supplier: string; amount_pkr: number; pay_on: string;
  /** From the books, now. Null: no such approved bill. */
  bill_pkr: number | null;
  /** From the payee record, now, and the version this payment was made with. */
  payee: { version: number } | null; payee_version: number;
  /** After this payment, everything approved before it, and payroll. Null: the figures can't be checked. */
  left_pkr: number | null;
  paid_today_pkr: number; payee_today_pkr: number;
  today: string; hhmm: string; now: string;
  mandate: MandateNow | null;
};
/** `again`: she can sign what is true now. `person`: only a person can put this right. `wait`: another time, or never. */
export type No = { rule: string; reason: string; then: "again" | "person" | "wait" };
const rs = (n: number) => `Rs ${n.toLocaleString("en-US")}`;

export function whyNoPayment(c: Commerce, f: PaymentFacts): No | undefined {
  const no = (rule: string, reason: string, then: No["then"] = "person"): No => ({ rule, reason, then }), { caps, bands, cut_off } = c.pays;
  if (f.bill_pkr === null) return no("approved-bill", `${f.invoice} isn't an approved bill in the books any more`);
  if (f.bill_pkr !== f.amount_pkr) return no("approved-bill", `the bill for ${f.invoice} now says ${rs(f.bill_pkr)}, and not ${rs(f.amount_pkr)}`, "again");
  if (!f.payee) return no("payee", `no person has written down how ${f.supplier} is paid`);
  if (f.payee.version !== f.payee_version) return no("payee", `${f.supplier}'s payment details were changed by a person since this was prepared`, "again");
  if (f.amount_pkr > caps.each_pkr) return no("cap-each", `${rs(f.amount_pkr)} is above the ${rs(caps.each_pkr)} I may pay at once`);
  if (f.left_pkr === null) return no("floor", "the figures can't be checked now");
  if (f.left_pkr < caps.floor_pkr) return no("floor", `paying ${f.invoice} would leave ${rs(f.left_pkr)}, and at least ${rs(caps.floor_pkr)} has to stay`);
  const m = f.mandate, band = bands.find((b) => f.amount_pkr <= b.up_to_pkr);
  if (!band) return no("mandate", `${rs(f.amount_pkr)} is more than any mandate here covers`);
  if (!m) return no("mandate", "nobody has signed for this payment", "again");
  if (m.wrong) return no("mandate", m.wrong, "again");
  if (m.ended) return no("mandate", `the mandate has ended: ${m.ended}`, "again");
  if (Date.parse(m.says.expires_at) <= Date.parse(f.now)) return no("mandate", "the mandate has run out", "again");
  if (m.spent) return no("mandate", "that mandate was used already");
  if (m.says.kind === "closed") {
    if (m.says.payment !== f.id || m.says.revision !== f.revision || m.says.hash !== f.hash || m.says.amount_pkr !== f.amount_pkr || m.says.payee_version !== f.payee_version) return no("mandate", "the mandate is for another payment, or for an older revision of this one", "again");
    if (f.left_pkr < m.says.left_pkr) return no("mandate", `it would now leave ${rs(f.left_pkr)}, and you were shown ${rs(m.says.left_pkr)}`, "again");
  } else {
    if (band.mandate !== "open" || !c.pays.open) return no("mandate", `${rs(f.amount_pkr)} needs a signature of its own`, "again");
    if (!m.says.payees.includes(f.supplier) || !c.pays.open.payees.includes(f.supplier)) return no("mandate", `${f.supplier} isn't on the open mandate`, "again");
    if (f.amount_pkr > Math.min(m.says.each_pkr, c.pays.open.each_pkr)) return no("mandate", `${rs(f.amount_pkr)} is above the open mandate's ${rs(m.says.each_pkr)} for one payment`, "again");
    if (m.usedPkr + f.amount_pkr > Math.min(m.says.total_pkr, c.pays.open.total_pkr)) return no("mandate", `the open mandate has ${rs(Math.max(0, m.says.total_pkr - m.usedPkr))} left`, "again");
  }
  if (f.payee_today_pkr + f.amount_pkr > caps.payee_day_pkr) return no("cap-payee", `${f.supplier} would get more than ${rs(caps.payee_day_pkr)} today`);
  if (f.paid_today_pkr + f.amount_pkr > caps.day_pkr) return no("cap-day", `that would be more than ${rs(caps.day_pkr)} in one day`);
  if (f.pay_on !== f.today) return no("date", `${f.invoice} is approved for ${f.pay_on}`, "wait");
  if (f.hhmm >= cut_off) return no("cut-off", `the bank's cut-off at ${cut_off} has passed`, "wait");
  return undefined;
}

export const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** What an accepted close costs on a day, from the company's file alone: whole rupees, and the discount only until its date. */
export function amountDue(e: Commerce["earns"], x: { amount_pkr: number; issued_on: string }, today: string): { price_pkr: number; discount_pkr: number; total_pkr: number; discount_until: string | null } {
  const until = e.discount ? addDays(x.issued_on, e.discount.within_days) : null;
  const off = e.discount && until && today <= until ? Math.floor((x.amount_pkr * e.discount.percent) / 100) : 0;
  return { price_pkr: x.amount_pkr, discount_pkr: off, total_pkr: x.amount_pkr - off, discount_until: until };
}

export const PAYMENT_STATES = ["staged", "paying", "unknown", "sent", "moved", "failed", "void", "missed"] as const;
export type PaymentState = (typeof PAYMENT_STATES)[number];
/** Money that has left, or may have. */
export const MAY_HAVE_LEFT: readonly PaymentState[] = ["paying", "unknown", "sent", "moved"];

/** One movement, as the provider knows it. Strict: a field more, such as an account number, and it isn't read. */
export const ProviderMove = z.strictObject({
  id: z.string().regex(/^mv_test_[A-Za-z0-9]+$/), key: z.string().min(1).max(300), direction: z.enum(["out", "in"]), state: z.enum(["pending", "paid", "failed", "refunded"]),
  amount_pkr: Pkr, reference: z.string().max(80), payee: z.string().nullable(), at: z.iso.datetime({ offset: true }),
});
export type ProviderMove = z.infer<typeof ProviderMove>;
export const PROVIDER_EVENTS = ["payment.paid", "payment.failed", "payment.received", "payment.refunded"] as const;
export const ProviderEvent = z.strictObject({ id: z.string().regex(/^evt_test_[A-Za-z0-9]+$/), type: z.enum(PROVIDER_EVENTS), account: z.string(), at: z.iso.datetime({ offset: true }), move: ProviderMove });
export type ProviderEvent = z.infer<typeof ProviderEvent>;
