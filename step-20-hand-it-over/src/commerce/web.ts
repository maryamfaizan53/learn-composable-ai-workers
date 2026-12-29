// The page "Money" (step 19), test mode. The owner sees the switch, each payment and what stands behind it, the mandates, who is paid,
// and Ledger Desk's invoices. Nothing here moves the switch or signs anything: it asks for it, and the signature is given on the item.
// The one thing written here directly is how a supplier is paid, by the signed-in owner, because a person has to know that.
import { dropTx } from "../autonomy/ledger.ts";
import { tellMoves } from "../autonomy/run.ts";
import { actTx } from "../identity/activity.ts";
import { esc } from "../inbox/web.ts";
import { PAY_DUTY, rs, type CommerceDeps } from "./deps.ts";
import { MONEY, takes } from "./pay.ts";
import { invoicesTx, mandatesTx, payeesTx, paymentsTx, setPayeeTx, switchTx } from "./store.ts";

export type Person = { orgId: string; userId: string; role: string };
export type Said = { ok: boolean; say: string; task?: string };
const nothing = (why: string): Said => ({ ok: false, say: `${why} Nothing changed.` });
const owner = async (d: CommerceDeps, who: Person) => (await d.roleOf(who.orgId, who.userId)) === "owner";

/** Puts the question on an item. Whoever asks for it, only the owner's signature there moves anything. */
async function question(d: CommerceDeps, who: Person, kind: "pay-switch" | "open-mandate", title: string, option: Record<string, unknown>, text: string): Promise<Said> {
  if (!(await owner(d, who))) return nothing("Only the owner asks for this.");
  if (!(await takes(d, who.orgId, PAY_DUTY))) return nothing(`The duty "${PAY_DUTY}" isn't active here.`);
  for (const t of await d.records.openTasks(who.orgId)) if (t.id.startsWith(`${kind}-`)) await d.records.closeTask(who.orgId, t.id);
  const id = `${kind}-${crypto.randomUUID().slice(0, 8)}`;
  await d.records.startTask(who.orgId, `${PAY_DUTY}/${id}`, { id, duty: PAY_DUTY, title }, { reason: `${who.userId} asked for it on the page "Money"`, options: [option as never], rejected: [], flags: [], notify: false },
    (revision) => ({ drafts: [], entry: { taskId: id, revision, actionKey: `${id}:r${revision}`, kind: "brief", text, deliverAt: d.now(), why: "the owner asked for it a moment ago" } }));
  return { ok: true, say: "I put it on an item in your inbox. It happens when you sign it there.", task: id };
}
export const askSwitch = (d: CommerceDeps, who: Person, to: "on" | "off"): Promise<Said> => question(d, who, "pay-switch", `Turn the pay switch ${to}`, { id: "turn", kind: "pay_switch", to }, `You asked to turn the pay switch ${to}. Please sign it on this item.`);
export const askOpen = async (d: CommerceDeps, who: Person): Promise<Said> => d.book.get(who.orgId)?.pays.open ? question(d, who, "open-mandate", "A mandate for several payments", { id: "sign", kind: "open_mandate" }, "You asked for a mandate that covers several payments. Please read its limits and sign it on this item.") : nothing("This company allows no open mandate.");
export async function setPayee(d: CommerceDeps, who: Person, supplier: string, token: string): Promise<Said> {
  if (!(await owner(d, who))) return nothing("Only the owner writes down how a supplier is paid.");
  if (!/^[\p{L}\p{N} .,&'-]{2,80}$/u.test(supplier) || !/^payee_test_[A-Za-z0-9_]{1,80}$/.test(token)) return nothing("That isn't a supplier's name and a payee of the test provider.");
  const now = d.now(), v = await d.db.withTenant(who.orgId, async (q) => {
    const n = await setPayeeTx(q, supplier, token, who.userId, now);
    await actTx(q, { actionKey: `payee:${supplier}:${n}`, action: "set-payee", duty: PAY_DUTY, taskId: null, revision: null, spendKey: PAY_DUTY, detail: `${who.userId} wrote down how ${supplier} is paid (version ${n})` }, now);
    return n;
  });
  return { ok: true, say: `Written down (version ${v}). A signature given for the old details no longer counts.` };
}
/** "That payment was wrong": the money is a person's to get back, and the worker loses a rung at once. */
export async function wrongPayment(d: CommerceDeps, who: Person, id: string): Promise<Said> {
  if (!(await owner(d, who))) return nothing("Only the owner says this.");
  const p = (await d.db.withTenant(who.orgId, (q) => paymentsTx(q, "id = $1 AND paid_at IS NOT NULL", [id])))[0];
  if (!p) return nothing("I made no such payment.");
  const m = await d.db.withTenant(who.orgId, (q) => dropTx(d.autonomy, q, who.orgId, { duty: PAY_DUTY, type: MONEY, why: "correction", cause: `${p.id}:r${p.revision}`, detail: `the payment of ${p.invoice} was wrong`, at: d.now() }));
  if (m) await tellMoves(d.autonomy, who.orgId, [m]);
  return { ok: true, say: `Noted.${m ? " I go one step back, so I pay nothing until you let me again." : ""} Getting the money back is for you and the bank: I make no refund.` };
}

const HEADERS = { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'", "cache-control": "no-store" };
export async function handleMoney(req: Request, d: CommerceDeps, who: Person): Promise<Response> {
  const url = new URL(req.url), c = d.book.get(who.orgId);
  if (who.role !== "owner" && who.role !== "accountant") return new Response("Only the owner and the accountant see this page.", { status: 403 });
  if (!c) return new Response("This company has no commerce contract, so no money moves here.", { status: 404 });
  let said: Said | undefined;
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    const f = await req.formData(), s = (k: string) => String(f.get(k) ?? "").trim();
    said = f.has("switch") ? await askSwitch(d, who, s("switch") === "on" ? "on" : "off") : f.has("supplier") ? await setPayee(d, who, s("supplier"), s("token")) : f.has("wrong") ? await wrongPayment(d, who, s("wrong")) : f.has("open") ? await askOpen(d, who) : nothing("I don't know that button.");
  } else if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const x = await d.db.withTenant(who.orgId, async (q) => ({ on: await switchTx(q), payments: await paymentsTx(q), mandates: await mandatesTx(q), payees: await payeesTx(q), invoices: await invoicesTx(q) }));
  const mine = who.role === "owner", form = (inner: string) => (mine ? `<form method="post" action="/money">${inner}</form>` : ""), list = (xs: string[]) => (xs.length ? `<ul>${xs.map((i) => `<li>${i}</li>`).join("")}</ul>` : "<p>None.</p>");
  const WORDS: Record<string, string> = { staged: "prepared, not paid", paying: "being paid", unknown: "sent, and I don't know yet whether it was made", sent: "sent, and waiting for the provider's word", moved: "paid", failed: "failed, not paid", void: "not to be paid", missed: "not paid: its day passed" };
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Money</title><h1>Money</h1><p><strong>Test mode, with a stand-in provider: a simulation. No real money moves.</strong></p>${said ? `<p role="status">${esc(said.say)}${said.task ? ` <a href="/inbox/${encodeURIComponent(said.task)}">Open the item</a>` : ""}</p>` : ""}
<h2>The pay switch</h2><p>It is <strong>${x.on === "on" ? "on" : "off"}</strong>. While it is off, no payment leaves and no checkout is completed.</p>${form(`<input type="hidden" name="switch" value="${x.on === "on" ? "off" : "on"}"><button>Ask to turn it ${x.on === "on" ? "off" : "on"}</button>`)}
<h2>Payments to suppliers</h2>${list(x.payments.map((p) => `${esc(p.payOn)}: ${esc(p.supplier)}, ${esc(p.invoice)}, ${rs(p.amountPkr)}: ${WORDS[p.state]}${p.leftPkr === null ? "" : `; ${rs(p.leftPkr)} stayed`}${p.paidAt ? form(`<input type="hidden" name="wrong" value="${esc(p.id)}"><button>That payment was wrong</button>`) : ""}`))}
<h2>What you signed</h2>${list(x.mandates.map((m) => `${m.says.kind === "closed" ? `${esc(m.says.invoice)}, ${rs(m.says.amount_pkr)}, on ${esc(m.says.pay_on)}` : `up to ${rs(m.says.total_pkr)} until ${esc(m.says.expires_at.slice(0, 10))}: ${esc(m.says.payees.join(", "))}`}${m.ended ? ` (ended: ${esc(m.ended)})` : ""}`))}${c.pays.open ? form(`<input type="hidden" name="open" value="1"><button>Ask for a mandate that covers several payments</button>`) : ""}
<h2>How suppliers are paid</h2>${list(x.payees.map((p) => `${esc(p.supplier)}: ${esc(p.token)} (version ${p.version}, by ${esc(p.by)})`))}${form(`<label>Supplier <input name="supplier" required maxlength="80"></label> <label>Payee at the test provider <input name="token" required pattern="payee_test_[A-Za-z0-9_]+"></label> <button>Write it down</button>`)}
<h2>Ledger Desk's invoices</h2>${list(x.invoices.map((i) => `${esc(i.id)}, ${rs(i.amountPkr)}, due ${esc(i.dueOn)}: ${i.state === "paid" ? `paid ${rs(i.paidPkr!)}` : "open"}`))}</html>`, { headers: HEADERS });
}
