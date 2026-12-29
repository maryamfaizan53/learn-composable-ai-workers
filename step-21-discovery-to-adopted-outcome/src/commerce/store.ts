// What the records know about money (step 19), inside the caller's own transaction. The switch and the mandates are written here and
// nowhere else, each with the approval that a person signed. A payment only ever moves from one state to the next.
import { MandateParams, type MandateNow, type PaymentState, type ProviderEvent } from "../contracts/commerce.ts";
import { evidenceTx, type Signer } from "../inbox/evidence.ts";
import type { Query } from "../records/db/types.ts";
import { canonical, sha256 } from "../records/dsor/policy/hash.ts";

const iso = (x: unknown) => (x == null ? null : new Date(x as string).toISOString());
const ORG = "current_setting('app.company_id', true)";
/** One change of money at a time for one company. */
export const lockTx = (q: Query, org: string) => q(`SELECT pg_advisory_xact_lock(hashtext('money'), hashtext($1))`, [org]);

// ---------- the switch
export type SwitchMove = { to: "on" | "off"; by: string; approval: string; at: string };
export const switchMovesTx = async (q: Query): Promise<SwitchMove[]> => (await q(`SELECT * FROM pay_switch_moves ORDER BY seq`)).rows.map((r: any) => ({ to: r.to_state, by: r.moved_by, approval: r.approval_id, at: iso(r.at)! }));
export const switchTx = async (q: Query): Promise<"on" | "off" | null> => (await q(`SELECT to_state FROM pay_switch_moves ORDER BY seq DESC LIMIT 1`)).rows[0]?.to_state ?? null;
export const turnTx = (q: Query, to: "on" | "off", by: { person: string; approval: string; at: string }) =>
  q(`INSERT INTO pay_switch_moves (org_id, id, to_state, moved_by, approval_id, at) VALUES (${ORG}, $1, $2, $3, $4, $5)`, [`sw-${crypto.randomUUID()}`, to, by.person, by.approval, by.at]);

// ---------- who is paid, as a person wrote it
export type Payee = { supplier: string; version: number; token: string; by: string; at: string };
const payee = (r: any): Payee => ({ supplier: r.supplier, version: r.version, token: r.token, by: r.set_by, at: iso(r.at)! });
export const payeeTx = async (q: Query, supplier: string, version?: number): Promise<Payee | undefined> => {
  const r = (await q(`SELECT * FROM payees WHERE supplier = $1 AND ($2::int IS NULL OR version = $2) ORDER BY version DESC LIMIT 1`, [supplier, version ?? null])).rows[0];
  return r && payee(r);
};
export const payeesTx = async (q: Query): Promise<Payee[]> => (await q(`SELECT DISTINCT ON (supplier) * FROM payees ORDER BY supplier, version DESC`)).rows.map(payee);
export const setPayeeTx = async (q: Query, supplier: string, token: string, by: string, at: string): Promise<number> =>
  (await q(`INSERT INTO payees (org_id, supplier, version, token, set_by, at) SELECT ${ORG}, $1, coalesce(max(version), 0) + 1, $2, $3, $4 FROM payees WHERE supplier = $1 RETURNING version`, [supplier, token, by, at])).rows[0].version;

// ---------- payments to suppliers
export type Payment = { id: string; invoice: string; supplier: string; amountPkr: number; payeeVersion: number; payOn: string; revision: number; hash: string; from: string; taskId: string; state: PaymentState; mandate: string | null; providerId: string | null; leftPkr: number | null; paidAt: string | null; settledAt: string | null; note: string | null; at: string };
const payment = (r: any): Payment => ({
  id: r.id, invoice: r.invoice, supplier: r.supplier, amountPkr: Number(r.amount_pkr), payeeVersion: r.payee_version, payOn: r.day, revision: r.revision, hash: r.hash, from: r.from_action, taskId: r.task_id, state: r.state,
  mandate: r.mandate_id, providerId: r.provider_id, leftPkr: r.left_pkr === null ? null : Number(r.left_pkr), paidAt: iso(r.paid_at), settledAt: iso(r.settled_at), note: r.note, at: iso(r.at)!,
});
export const paymentsTx = async (q: Query, where = "true", args: unknown[] = []): Promise<Payment[]> => (await q(`SELECT *, to_char(pay_on, 'YYYY-MM-DD') AS day FROM supplier_payments WHERE ${where} ORDER BY seq`, args)).rows.map(payment);
export const hashOf = (org: string, p: Pick<Payment, "id" | "invoice" | "supplier" | "amountPkr" | "payeeVersion" | "payOn" | "revision">, token: string) =>
  sha256(canonical({ org, id: p.id, invoice: p.invoice, supplier: p.supplier, amount_pkr: p.amountPkr, payee: token, payee_version: p.payeeVersion, pay_on: p.payOn, revision: p.revision }));
/** The provider sees this key, so it names the payment and its revision and says nothing about the business. */
export const keyOf = (org: string, p: Pick<Payment, "id" | "revision">) => `${org}:${p.id}:r${p.revision}`;
/** A new payment, or another revision of one that hasn't left. */
export const stageTx = async (q: Query, p: Omit<Payment, "state" | "mandate" | "providerId" | "leftPkr" | "paidAt" | "settledAt" | "note">): Promise<boolean> => (await q(
  `INSERT INTO supplier_payments (org_id, id, invoice, supplier, amount_pkr, payee_version, pay_on, revision, hash, from_action, task_id, at) VALUES (${ORG}, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
   ON CONFLICT (org_id, id) DO UPDATE SET amount_pkr = $4, payee_version = $5, pay_on = $6, revision = $7, hash = $8, from_action = $9, task_id = $10, state = 'staged', mandate_id = NULL, note = NULL
   WHERE supplier_payments.revision = $7 - 1 AND supplier_payments.state IN ('staged', 'void', 'missed', 'failed') RETURNING id`,
  [p.id, p.invoice, p.supplier, p.amountPkr, p.payeeVersion, p.payOn, p.revision, p.hash, p.from, p.taskId, p.at])).rows.length === 1;
export const moveTx = async (q: Query, id: string, from: readonly PaymentState[], to: PaymentState, x: { mandate?: string; providerId?: string; leftPkr?: number; paidAt?: string; settledAt?: string; note?: string | null } = {}): Promise<boolean> => (await q(
  `UPDATE supplier_payments SET state = $3, mandate_id = coalesce($4, mandate_id), provider_id = coalesce($5, provider_id), left_pkr = coalesce($6, left_pkr), paid_at = coalesce($7, paid_at), settled_at = coalesce($8, settled_at), note = coalesce($9, note) WHERE id = $1 AND state = ANY($2) RETURNING id`,
  [id, [...from], to, x.mandate ?? null, x.providerId ?? null, x.leftPkr ?? null, x.paidAt ?? null, x.settledAt ?? null, x.note ?? null])).rows.length === 1;
export type Approved = { action: string; invoice: string; supplier: string; amountPkr: number; payOn: string };
/** The dates the owner approved: each bill taken out of the bank's run on a signed yes, the latest one for each bill. */
export const approvedTx = async (q: Query): Promise<Approved[]> => {
  const rows = (await q(`SELECT a.id, a.params, a.option_id, r.options FROM authorised_actions a JOIN task_revisions r ON r.org_id = a.org_id AND r.task_id = a.task_id AND r.revision = a.revision WHERE a.action = 'change-payment-run' AND a.status = 'done' AND a.approval_id IS NOT NULL ORDER BY a.authorised_at`)).rows;
  const out = new Map<string, Approved>();
  for (const r of rows) {
    const o = (r.options as { id: string; invoice?: string; date?: string }[]).find((x) => x.id === r.option_id);
    if (o?.date && o.invoice === r.params.invoice) out.set(`${r.params.supplier}/${r.params.invoice}`, { action: r.id, invoice: r.params.invoice, supplier: r.params.supplier, amountPkr: Number(r.params.amount_pkr), payOn: o.date });
  }
  return [...out.values()];
};
export const saidNoTx = async (q: Query, taskId: string, revision: number) => (await q(`SELECT 1 FROM inbox_reviews WHERE task_id = $1 AND revision = $2 AND choice = 'none'`, [taskId, revision])).rows.length > 0;

// ---------- what a person signed
export type Mandate = { id: string; says: MandateParams; by: string; approval: string; at: string; ended: string | null };
const mandate = (r: any): Mandate => ({ id: r.id, says: MandateParams.parse(r.says), by: r.signed_by, approval: r.approval_id, at: iso(r.at)!, ended: r.ended_why });
export const mandatesTx = async (q: Query): Promise<Mandate[]> => (await q(`SELECT * FROM payment_mandates ORDER BY seq`)).rows.map(mandate);
export const signTx = async (q: Query, says: MandateParams, by: { person: string; approval: string; at: string }): Promise<string> =>
  (await q(`INSERT INTO payment_mandates (org_id, id, kind, says, signed_by, approval_id, at) VALUES (${ORG}, $1, $2, $3, $4, $5, $6) RETURNING id`, [`man-${crypto.randomUUID()}`, says.kind, JSON.stringify(says), by.person, by.approval, by.at])).rows[0].id;
export const endMandateTx = (q: Query, id: string, why: string, at: string) => q(`UPDATE payment_mandates SET ended_at = $2, ended_why = $3 WHERE id = $1 AND ended_at IS NULL`, [id, at, why]);
export const approvalBehindTx = async (q: Query, key: string) => (await q(`SELECT a.id, a.approved_by FROM authorised_actions x JOIN approvals a ON a.org_id = x.org_id AND a.id = x.approval_id WHERE x.action_key = $1 AND x.status NOT IN ('refused', 'cancelled')`, [key])).rows[0] as { id: string; approved_by: string } | undefined;

/**
 * The mandate that could cover a payment: the one signed for it, or else the company's newest open one. The row alone proves nothing:
 * the approval behind it is hashed again, compared with what was signed, and the signature is checked.
 */
export async function mandateForTx(q: Query, s: Signer, org: string, p: Pick<Payment, "id" | "revision">, action: string): Promise<{ now: MandateNow; by: string } | undefined> {
  const all = await mandatesTx(q), m = all.filter((x) => x.says.kind === "closed" && x.says.payment === p.id && x.says.revision === p.revision).at(-1) ?? all.filter((x) => x.says.kind === "open").at(-1);
  if (!m) return undefined;
  const a = (await q(`SELECT * FROM approvals WHERE id = $1`, [m.approval])).rows[0], proof = await evidenceTx(q, m.approval);
  const hash = a && (await sha256(canonical({ tenant: org, duty: a.duty, task: a.task_id, revision: a.revision, option: a.option_id, action: a.action, params: a.params, sources: a.sources })));
  const wrong = !a || !proof || a.action !== action || proof.claims.orgId !== org || proof.claims.approvalId !== a.id || proof.claims.person !== m.by || proof.claims.action !== action || proof.claims.actionHash !== hash || canonical(a.params) !== canonical(m.says) || !(await s.holds(proof))
    ? "the signature behind this mandate doesn't fit it" : null;
  const used = (await q(`SELECT coalesce(sum(amount_pkr), 0) AS pkr, count(*) AS n FROM supplier_payments WHERE mandate_id = $1 AND id <> $2 AND state IN ('paying', 'unknown', 'sent', 'moved')`, [m.id, p.id])).rows[0];
  return { by: m.by, now: { id: m.id, says: m.says, usedPkr: Number(used.pkr), spent: m.says.kind === "closed" && Number(used.n) > 0, ended: m.ended, wrong } };
}

// ---------- what Ledger Desk is owed
export type Invoice = { id: string; taskId: string; by: string; amountPkr: number; issuedOn: string; dueOn: string; state: "open" | "paid"; paidPkr: number | null; providerId: string | null; paidAt: string | null };
const invoice = (r: any): Invoice => ({ id: r.id, taskId: r.task_id, by: r.accepted_by, amountPkr: Number(r.amount_pkr), issuedOn: r.issued, dueOn: r.due, state: r.state, paidPkr: r.paid_pkr === null ? null : Number(r.paid_pkr), providerId: r.provider_id, paidAt: iso(r.paid_at) });
export const invoicesTx = async (q: Query, id?: string): Promise<Invoice[]> => (await q(`SELECT *, to_char(issued_on, 'YYYY-MM-DD') AS issued, to_char(due_on, 'YYYY-MM-DD') AS due FROM desk_invoices WHERE $1::text IS NULL OR id = $1 ORDER BY issued_on, id`, [id ?? null])).rows.map(invoice);
/** Closes that the accountant said are right, and that nobody was invoiced for. */
export const acceptedTx = async (q: Query, duty: string): Promise<{ taskId: string; by: string; at: string }[]> => (await q(
  `SELECT v.task_id, v.user_id, v.decided_at FROM inbox_reviews v JOIN tasks t ON t.org_id = v.org_id AND t.id = v.task_id WHERE t.duty = $1 AND v.choice = 'right' AND NOT EXISTS (SELECT 1 FROM desk_invoices i WHERE i.task_id = v.task_id) ORDER BY v.decided_at`, [duty])).rows.map((r: any) => ({ taskId: r.task_id, by: r.user_id, at: iso(r.decided_at)! }));
export const issueTx = (q: Query, i: Pick<Invoice, "id" | "taskId" | "by" | "amountPkr" | "issuedOn" | "dueOn">, at: string) =>
  q(`INSERT INTO desk_invoices (org_id, id, task_id, accepted_by, amount_pkr, issued_on, due_on, at) VALUES (${ORG}, $1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING`, [i.id, i.taskId, i.by, i.amountPkr, i.issuedOn, i.dueOn, at]);
export const invoicePaidTx = async (q: Query, id: string, x: { pkr: number; providerId: string; at: string }) => (await q(`UPDATE desk_invoices SET state = 'paid', paid_pkr = $2, provider_id = $3, paid_at = $4 WHERE id = $1 AND state = 'open' RETURNING id`, [id, x.pkr, x.providerId, x.at])).rows.length === 1;

export type Checkout = { id: string; buyer: string; invoice: string; state: "ready" | "charging" | "completed" | "canceled"; amountPkr: number | null; providerId: string | null; at: string };
const checkout = (r: any): Checkout => ({ id: r.id, buyer: r.buyer, invoice: r.invoice_id, state: r.state, amountPkr: r.amount_pkr === null ? null : Number(r.amount_pkr), providerId: r.provider_id, at: iso(r.at)! });
export const checkoutsTx = async (q: Query, where: string, args: unknown[]): Promise<Checkout[]> => (await q(`SELECT * FROM checkouts WHERE ${where} ORDER BY seq`, args)).rows.map(checkout);
export const openCheckoutTx = async (q: Query, c: { id: string; buyer: string; key: string; invoice: string; at: string }): Promise<Checkout> => {
  await q(`INSERT INTO checkouts (org_id, id, buyer, request_key, invoice_id, at) VALUES (${ORG}, $1, $2, $3, $4, $5) ON CONFLICT (org_id, buyer, request_key) DO NOTHING`, [c.id, c.buyer, c.key, c.invoice, c.at]);
  return (await checkoutsTx(q, "buyer = $1 AND request_key = $2", [c.buyer, c.key]))[0]!;
};
export const checkoutTo = async (q: Query, id: string, from: Checkout["state"][], to: Checkout["state"], x: { amountPkr?: number; providerId?: string; endedAt?: string } = {}): Promise<boolean> =>
  (await q(`UPDATE checkouts SET state = $3, amount_pkr = CASE WHEN $3 = 'ready' THEN NULL ELSE coalesce($4, amount_pkr) END, provider_id = coalesce($5, provider_id), ended_at = coalesce($6, ended_at) WHERE id = $1 AND state = ANY($2) RETURNING id`, [id, from, to, x.amountPkr ?? null, x.providerId ?? null, x.endedAt ?? null])).rows.length === 1;
export const checkoutKey = (org: string, id: string) => `${org}:${id}`;

// ---------- what the provider signed
/** `busy`: another delivery has it right now. One that was taken and never finished is taken again after a while. */
export async function takeEventTx(q: Query, e: ProviderEvent, now: string, leaseMs: number): Promise<"new" | "duplicate" | "busy"> {
  if ((await q(`INSERT INTO provider_events (org_id, id, type, move, at, taken_at) VALUES (${ORG}, $1, $2, $3, $4, $5) ON CONFLICT DO NOTHING RETURNING id`, [e.id, e.type, JSON.stringify(e.move), e.at, now])).rows.length) return "new";
  if ((await q(`SELECT applied_at FROM provider_events WHERE id = $1`, [e.id])).rows[0]?.applied_at) return "duplicate";
  return (await q(`UPDATE provider_events SET taken_at = $2 WHERE id = $1 AND applied_at IS NULL AND taken_at <= $3 RETURNING id`, [e.id, now, new Date(Date.parse(now) - leaseMs).toISOString()])).rows.length ? "new" : "busy";
}
export const appliedTx = (q: Query, id: string, outcome: string, at: string) => q(`UPDATE provider_events SET applied_at = $2, outcome = $3 WHERE id = $1`, [id, at, outcome.slice(0, 300)]);
export const eventsTx = async (q: Query) => (await q(`SELECT id, type, move, outcome, at FROM provider_events ORDER BY seq`)).rows as { id: string; type: string; move: { key: string; id: string }; outcome: string | null; at: string }[];
