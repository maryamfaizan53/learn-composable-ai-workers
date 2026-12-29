// Ledger Desk's own checkout (step 19): a client's buying agent settles an invoice of its own company. The agent says which invoice, and
// nothing else it says is used: the price, the discount and its last day come from the company's file and the invoice's row, worked out
// again at the moment of payment. The invoice counts as paid when the provider's signed event says so, and never because the agent did.
import { z } from "zod";
import { START } from "../contracts/authorize.ts";
import { amountDue, InvoiceId } from "../contracts/commerce.ts";
import { act, command, Refused } from "../records/dsor/door.ts";
import { createNeonDoorLog } from "../records/dsor/log.ts";
import { createNeonKsor } from "../records/ksor/ksor.ts";
import { BY_WORKER } from "../records/made-by.ts";
import { quiet } from "../results/make.ts";
import type { ResultStore } from "../results/store.ts";
import { dutyRun } from "../role/gate.ts";
import { local } from "../wake/schedule.ts";
import { arriveBuyer } from "./arrive.ts";
import { COMPLETE, contractOf, SETTLE_DUTY, type CommerceDeps } from "./deps.ts";
import { takes } from "./pay.ts";
import { checkoutKey, checkoutsTx, checkoutTo, invoicesTx, lockTx, openCheckoutTx, switchTx, type Checkout, type Invoice } from "./store.ts";

export type Client = { orgId: string; buyer: string };
export type SettleDeps = CommerceDeps & { results: ResultStore };
export type Due = ReturnType<typeof amountDue>;
export type Shown = { checkout: Checkout; invoice: Invoice; due: Due };
const today = (d: SettleDeps) => local(Date.parse(d.now()), "Asia/Karachi").date;
const due = (d: SettleDeps, org: string, i: Invoice): Due => amountDue(contractOf(d, org).earns, { amount_pkr: i.amountPkr, issued_on: i.issuedOn }, today(d));
const shown = (d: SettleDeps, org: string, c: Checkout, i: Invoice): Shown => {
  const x = due(d, org, i);
  // Once it is being paid, what is shown is what was charged.
  return { checkout: c, invoice: i, due: c.amountPkr === null ? x : { ...x, total_pkr: c.amountPkr, discount_pkr: i.amountPkr - c.amountPkr } };
};

export const openInvoices = async (d: SettleDeps, who: Client): Promise<{ id: string; due: Due; due_on: string }[]> =>
  (await d.db.withTenant(who.orgId, (q) => invoicesTx(q))).filter((i) => i.state === "open").map((i) => ({ id: i.id, due: due(d, who.orgId, i), due_on: i.dueOn }));

/** Undefined for every invoice this client can't settle: another company's, one that doesn't exist, one that is paid. The words are the same. */
export async function open(d: SettleDeps, who: Client, invoice: string, key: string): Promise<Shown | "conflict" | undefined> {
  if (!InvoiceId.safeParse(invoice).success) return undefined;
  return d.db.withTenant(who.orgId, async (q) => {
    const i = (await invoicesTx(q, invoice))[0];
    if (!i || i.state !== "open") return undefined;
    const c = await openCheckoutTx(q, { id: `cs_${crypto.randomUUID().replaceAll("-", "")}`, buyer: who.buyer, key, invoice, at: d.now() });
    return c.invoice === invoice ? shown(d, who.orgId, c, i) : "conflict";
  });
}
export const read = (d: SettleDeps, who: Client, id: string): Promise<Shown | undefined> => d.db.withTenant(who.orgId, async (q) => {
  const c = (await checkoutsTx(q, "id = $1 AND buyer = $2", [id, who.buyer]))[0], i = c && (await invoicesTx(q, c.invoice))[0];
  return c && i ? shown(d, who.orgId, c, i) : undefined;
});
export async function cancel(d: SettleDeps, who: Client, id: string): Promise<Shown | undefined | "too-late"> {
  const x = await read(d, who, id);
  if (!x) return undefined;
  if (x.checkout.state === "ready") await d.db.withTenant(who.orgId, (q) => checkoutTo(q, id, ["ready"], "canceled", { endedAt: d.now() }));
  const y = (await read(d, who, id))!;
  return y.checkout.state === "canceled" ? y : "too-late";
}

export type Settled = { ok: true; shown: Shown } | { ok: false; why: "not-found" | "busy" | "closed" | "declined" | "unknown"; say: string };
const Token = z.string().regex(/^dtok_test_[A-Za-z0-9]{16,}$/);
/** The one step that takes money. It is an event for the duty, known by the key the agent showed, and it goes through the door. */
export async function complete(d: SettleDeps, who: Client, id: string, token: string, requestKey: string): Promise<Settled> {
  const org = who.orgId, x = await read(d, who, id), no = (why: Extract<Settled, { ok: false }>["why"], say: string): Settled => ({ ok: false, why, say });
  if (!x) return no("not-found", "there is no such checkout");
  if (!Token.safeParse(token).success) return no("declined", "that isn't a token this checkout takes");
  if (x.checkout.state === "charging" || x.checkout.state === "completed") return { ok: true, shown: x };
  if (x.checkout.state !== "ready" || !(await takes(d, org, SETTLE_DUTY))) return no("closed", "this checkout can't be completed now");
  const requestId = crypto.randomUUID();
  const go = async (): Promise<Settled> => {
    const r = await arriveBuyer<Settled>(d, { orgId: org, buyer: who.buyer, checkout: id, invoice: x.invoice.id, requestKey }, async (key) => {
      const out = await charge(d, who, x, token, requestId), say = out.ok ? `${x.invoice.id}: being paid` : `${x.invoice.id}: ${out.say}`;
      await d.records.events.decide(org, key, { sourceId: id, summary: `a checkout of ${x.invoice.id}`, arrivedAt: d.now(), decidedAt: d.now(), class: null, by: "code", action: "never", reasons: [say] });
      await d.results.save(org, { duty: SETTLE_DUTY, wake: "buyer", eventId: id, caseId: x.invoice.id, result: quiet(say) }, d.now());
      await d.records.events.done(org, key);
      d.trace?.note({ "bricks.outcome": say, "bricks.acted": out.ok });
      return { value: out, ...(out.ok ? {} : { decision: "refused" as const, detail: out.say }) };
    });
    if (r.value) return r.value;
    const now = (await read(d, who, id))!;
    return now.checkout.state === "charging" || now.checkout.state === "completed" ? { ok: true, shown: now } : r.busy ? no("busy", "the same request is being worked on") : no("closed", "that request was answered already; send a new one");
  };
  return d.trace ? d.trace.run({ org, wake: "buyer", dutyId: SETTLE_DUTY, eventId: `${id}:${requestKey}`, requestId }, go) : go();
}

async function charge(d: SettleDeps, who: Client, x: Shown, token: string, requestId: string): Promise<Settled> {
  const org = who.orgId, id = x.checkout.id, run = dutyRun(d.gate, { orgId: org, dutyId: SETTLE_DUTY, eventId: id, caseId: x.invoice.id, requestId });
  const no = (why: Extract<Settled, { ok: false }>["why"], say: string): Settled => ({ ok: false, why, say });
  // The agent hears that it can't, and never why: a reason could say something about this company.
  for (const name of [START, COMPLETE]) if ((await run.check({ name, ...(name === COMPLETE ? { amount_pkr: x.due.total_pkr } : {}) }, { fresh: true })).decision !== "allow") return no("closed", "this checkout can't be completed now");
  let amount = 0;
  const key = checkoutKey(org, id);
  const settle = async (first: boolean): Promise<{ status: "done" | "already_done" | "nothing_happened" | "OUTCOME_UNKNOWN"; reason: string }> => {
    let m: Awaited<ReturnType<ReturnType<typeof d.provider>["charge"]>> | undefined;
    if (first) m = await d.provider(org).charge({ key, amount_pkr: amount, token, reference: x.invoice.id }).catch(() => undefined);
    if (!m) try { m = await d.provider(org).find(key); } catch { m = undefined; }
    if (m && "refused" in m) { await d.db.withTenant(org, (q) => checkoutTo(q, id, ["charging"], "ready")); return { status: "nothing_happened", reason: `the provider refused: ${m.refused}` }; }
    if (!m) return { status: "OUTCOME_UNKNOWN", reason: "the provider didn't answer, so its signed event will say" };
    const move = m;
    await d.db.withTenant(org, (q) => checkoutTo(q, id, ["charging"], "charging", { providerId: move.id }));
    return { status: "done", reason: `charged as ${move.id}` };
  };
  const ended = await act<true>({ log: createNeonDoorLog(d.db), relied: createNeonKsor(d.db).relied, now: d.now, by: BY_WORKER }, run.envelope,
    command({ action: COMPLETE, arguments: { checkout: id, invoice: x.invoice.id, buyer: who.buyer }, key, context: run.envelope, subject: `checkout:${id}`, revision: 1 }), {
      revisionNow: async () => 1,
      first: async (go) => {
        try {
          await d.db.withTenant(org, async (q) => {
            await lockTx(q, org);
            const i = (await invoicesTx(q, x.invoice.id))[0], c = (await checkoutsTx(q, "id = $1", [id]))[0];
            if ((await switchTx(q)) !== "on") throw new Refused("the pay switch was turned off a moment ago");
            if (i?.state !== "open" || c?.state !== "ready" || (await checkoutsTx(q, "invoice_id = $1 AND state IN ('charging', 'completed')", [x.invoice.id])).length) throw new Refused("it is paid, or being paid, already");
            amount = due(d, org, i).total_pkr; // today's, whatever was shown when the checkout was opened
            await go(q);
            await checkoutTo(q, id, ["ready"], "charging", { amountPkr: amount });
          });
        } catch (e) { if (e instanceof Refused) return { status: "refused", reason: e.message }; throw e; }
        return { ...(await settle(true)), data: true };
      },
      again: async () => ({ ...(await settle(false)), data: true }),
    });
  if (ended.status === "refused") return no("closed", "this checkout can't be completed now");
  if (ended.status === "nothing_happened") return no("declined", "the payment was declined");
  return { ok: true, shown: (await read(d, who, id))! };
}
