// What the payment provider signed (step 19). The signature is over the bytes and their time, with the company's own key. Then it is an
// event like any other: written down, taken once, and only then believed. This is the only place where a payment becomes "moved" or an
// invoice becomes "paid". It starts no payment.
import { EVENT_VERSION, intakeKey } from "../contracts/event.ts";
import { ProviderEvent } from "../contracts/commerce.ts";
import { receive, type Woken } from "../intake/receive.ts";
import { quiet, review, type RoleResult } from "../results/make.ts";
import type { ResultStore } from "../results/store.ts";
import { PAY_DUTY, RECONCILE_DUTY, rs, SETTLE_DUTY, tell, type CommerceDeps } from "./deps.ts";
import { appliedTx, checkoutKey, checkoutsTx, checkoutTo, invoicePaidTx, keyOf, lockTx, moveTx, paymentsTx, takeEventTx } from "./store.ts";

export const TOLERANCE_MS = 300_000, LEASE_MS = 60_000;
const enc = new TextEncoder(), hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const keyFor = (secret: string, use: "sign" | "verify") => crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [use]);
export async function signHook(secret: string, body: string, at: number): Promise<string> {
  const t = Math.floor(at / 1000);
  return `t=${t},v1=${hex(await crypto.subtle.sign("HMAC", await keyFor(secret, "sign"), enc.encode(`${t}.${body}`)))}`;
}
export async function hookHolds(secret: string, header: string | null, body: string, now: number): Promise<boolean> {
  const m = /^t=(\d{1,12}),v1=([0-9a-f]{64})$/.exec(header ?? "");
  if (!m || secret.length < 32 || Math.abs(now - Number(m[1]) * 1000) > TOLERANCE_MS) return false;
  return crypto.subtle.verify("HMAC", await keyFor(secret, "verify"), Uint8Array.from(m[2]!.match(/../g)!, (h) => parseInt(h, 16)), enc.encode(`${m[1]}.${body}`));
}

/** What one signed event changes. An event that fits nothing here changes nothing, and a person hears it. */
async function apply(d: CommerceDeps, org: string, e: ProviderEvent): Promise<{ outcome: string; tell?: string; close?: string }> {
  const m = e.move, now = d.now();
  return d.db.withTenant(org, async (q) => {
    await lockTx(q, org);
    const p = (await paymentsTx(q)).find((x) => keyOf(org, x) === m.key), c = (await checkoutsTx(q, "true", [])).find((x) => checkoutKey(org, x.id) === m.key);
    const out = await (async () => {
      if (e.type === "payment.refunded") return { outcome: `refunded ${m.id}`, tell: `The provider says that ${rs(m.amount_pkr)} came back or went back (${m.reference}, ${m.id}). I changed nothing: a refund is yours to look at.` };
      if (p && m.direction === "out") {
        if (m.amount_pkr !== p.amountPkr) return { outcome: "another amount", tell: `The provider's event about ${p.invoice} says ${rs(m.amount_pkr)}, and I sent ${rs(p.amountPkr)}. Please look; I changed nothing.` };
        if (e.type === "payment.paid") return (await moveTx(q, p.id, ["paying", "unknown", "sent"], "moved", { providerId: m.id, settledAt: now })) ? { outcome: `${p.id} moved`, close: p.taskId } : { outcome: `${p.id} was ${p.state} already` };
        if (e.type === "payment.failed") return (await moveTx(q, p.id, ["paying", "unknown", "sent"], "failed", { note: "the provider says that it failed" })) ? { outcome: `${p.id} failed`, tell: `The payment of ${p.invoice} (${p.supplier}, ${rs(p.amountPkr)}) failed at the bank. Nothing was paid, and I won't try it again by myself.` } : { outcome: `${p.id} was ${p.state} already` };
      }
      if (c && m.direction === "in") {
        if (e.type === "payment.failed") return (await checkoutTo(q, c.id, ["charging"], "ready")) ? { outcome: `${c.id} can be tried again` } : { outcome: `${c.id} was ${c.state} already` };
        if (e.type === "payment.received" && m.amount_pkr !== c.amountPkr) return { outcome: "another amount", tell: `The provider says that ${rs(m.amount_pkr)} came in for ${c.invoice}, and the checkout was for ${rs(c.amountPkr ?? 0)}. Please look; the invoice stays open.` };
        if (e.type === "payment.received" && (await checkoutTo(q, c.id, ["charging"], "completed", { providerId: m.id, endedAt: now }))) { await invoicePaidTx(q, c.invoice, { pkr: m.amount_pkr, providerId: m.id, at: now }); return { outcome: `${c.invoice} paid` }; }
        if (e.type === "payment.received") return { outcome: `${c.id} was ${c.state} already` };
      }
      return { outcome: "nothing of ours", tell: `The provider signed an event that fits nothing in my records: ${e.type}, ${rs(m.amount_pkr)}, ${m.reference || "no reference"} (${m.id}). I changed nothing.` };
    })();
    await appliedTx(q, e.id, out.outcome, now);
    return out;
  });
}

/** One delivery. The company is the address's, and the signature and the account have to agree with it. */
export async function arrive(d: CommerceDeps & { results: ResultStore }, org: string, secret: string | undefined, header: string | null, body: string): Promise<{ status: number; say: string }> {
  const c = d.book.get(org), no = { status: 401, say: "not a signed event of this company" };
  if (!c || !secret || body.length > 20_000 || !(await hookHolds(secret, header, body, Date.parse(d.now())))) return no;
  let raw: unknown;
  try { raw = JSON.parse(body); } catch { return { status: 400, say: "not an event" }; }
  const p = ProviderEvent.safeParse(raw);
  if (!p.success) return { status: 400, say: "not an event" };
  return p.data.account === c.provider.account ? take(d, org, p.data) : no;
}
/** From here on it is known to be the provider's. Step 20 takes up again here what a stop held. */
export async function take(d: CommerceDeps & { results: ResultStore }, org: string, e: ProviderEvent): Promise<{ status: number; say: string }> {
  const c = d.book.get(org)!;
  const duty = e.move.direction === "in" ? SETTLE_DUTY : RECONCILE_DUTY;
  const go = async () => {
    const r = await receive<string>({ log: d.log, note: (i) => d.trace?.note({ "bricks.intake": i }) }, {
      version: EVENT_VERSION, orgId: org, source: "provider", sender: { verified_by: "provider-signature", id: c.provider.account }, eventId: e.id, type: "provider-event", dutyId: duty,
      occurredAt: e.at, receivedAt: d.now(), late: false, payload: { type: e.type, move: e.move.id, reference: e.move.reference },
    }, {
      raw: e,
      claim: () => d.db.withTenant(org, (q) => takeEventTx(q, e, d.now(), LEASE_MS)),
      wake: async () => {
        const x = await apply(d, org, e);
        if (x.close) await d.records.closeTask(org, x.close);
        if (x.tell) await tell(d, org, e.move.direction === "out" ? PAY_DUTY : duty, `provider:${e.id}`, x.tell);
        const result: RoleResult = x.tell ? review("unsure", x.outcome) : quiet(x.outcome);
        await d.results.save(org, { duty, wake: "provider", eventId: e.id, caseId: null, result }, d.now());
        d.trace?.note({ "bricks.outcome": x.outcome, "bricks.acted": true });
        return { value: x.outcome, detail: x.outcome };
      },
    });
    return r.claimed === "busy" ? { status: 503, say: "try again in a minute" } : { status: 200, say: r.claimed === "duplicate" ? "had it" : r.claimed === "held" ? "kept for a person" : "taken" };
  };
  return d.trace ? d.trace.run({ org, wake: "provider", dutyId: duty, eventId: e.id, arrivedAt: e.at }, go) : go();
}

/** A buying agent's request to pay, known by the key it showed. The same request twice is one event. */
export async function arriveBuyer<T>(d: CommerceDeps, x: { orgId: string; buyer: string; checkout: string; invoice: string; requestKey: string }, wake: (key: string) => Promise<Woken<T>>): Promise<{ value?: T; busy: boolean }> {
  const event = {
    version: EVENT_VERSION, orgId: x.orgId, source: "buyer" as const, sender: { verified_by: "buyer-credential" as const, id: x.buyer }, eventId: `${x.checkout}:${x.requestKey}`, type: "buyer-checkout", dutyId: SETTLE_DUTY,
    occurredAt: d.now(), receivedAt: d.now(), late: false, payload: { checkout: x.checkout, invoice: x.invoice },
  }, key = intakeKey(event as Parameters<typeof intakeKey>[0]);
  const r = await receive<T>({ log: d.log, note: (i) => d.trace?.note({ "bricks.intake": i }) }, event, {
    claim: async () => { const c = await d.records.events.claim(x.orgId, key, SETTLE_DUTY, Date.parse(d.now()), LEASE_MS); return c.kind === "claimed" ? "new" : c.status === "done" ? "duplicate" : "busy"; },
    wake: () => wake(key),
  });
  return { ...(r.value !== undefined ? { value: r.value } : {}), busy: r.claimed === "busy" };
}
