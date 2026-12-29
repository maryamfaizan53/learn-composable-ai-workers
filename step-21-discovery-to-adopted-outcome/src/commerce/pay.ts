// Supplier payments (step 19). The model proposed a date and a person approved it; from there on it is code. A payment is prepared from
// the approved bill, signed for by the owner, and made on its day only while every fact she signed still holds. When one doesn't, the
// mandate is void: she is asked again where she can sign what is true now, and told once where only a person can help.
import { START } from "../contracts/authorize.ts";
import { atLeast } from "../contracts/autonomy.ts";
import { whyNoPayment, type No, type PaymentFacts } from "../contracts/commerce.ts";
import { heldTx } from "../autonomy/ledger.ts";
import { AUTONOMY } from "../autonomy/company-file.ts";
import { midnightOf, nextList } from "../autonomy/run.ts";
import type { Query } from "../records/db/types.ts";
import { act, command, Refused } from "../records/dsor/door.ts";
import { createNeonDoorLog } from "../records/dsor/log.ts";
import { createNeonKsor } from "../records/ksor/ksor.ts";
import { BY_WORKER } from "../records/made-by.ts";
import { quiet, review, type RoleResult } from "../results/make.ts";
import { dutyRun, gatedSources, type Run } from "../role/gate.ts";
import { activeStops, lostSince, whyStopped } from "../stops/stops.ts";
import { haltedSince, whyHalted } from "../stop/switch.ts";
import { local } from "../wake/schedule.ts";
import { billOf, leftAfter, seen, type Seen } from "./books.ts";
import { contractOf, PAY, PAY_DUTY, PROPOSE, rs, SIGN, tell, type CommerceDeps } from "./deps.ts";
import { approvedTx, endMandateTx, hashOf, keyOf, lockTx, mandateForTx, moveTx, payeeTx, paymentsTx, saidNoTx, stageTx, switchTx, type Payment } from "./store.ts";

const LEASE_MS = 2 * 60_000;
export const MONEY = "payment.propose";
const when = (now: string) => local(Date.parse(now), "Asia/Karachi");
export const paymentId = (invoice: string, supplier: string) => `pay-${invoice}-${supplier}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80);
/** She can still be asked, or told that it won't happen: the payment hasn't left. */
const OPEN = "state = 'staged'";

/** Everything the payment stands on, now. The signature behind the mandate is checked again, and so is the right of who gave it. */
export async function factsTx(d: CommerceDeps, q: Query, org: string, p: Payment, s: Seen, now: string, whyNot: (user: string, since: string) => string | null): Promise<PaymentFacts> {
  const all = await paymentsTx(q), paid = all.filter((x) => x.id !== p.id && x.paidAt && Date.parse(x.paidAt) >= Date.parse(midnightOf(now)) && ["paying", "unknown", "sent", "moved"].includes(x.state));
  const at = when(now), who = await payeeTx(q, p.supplier), m = await mandateForTx(q, d.signer(org), org, p, SIGN), sum = (xs: Payment[]) => xs.reduce((n, x) => n + x.amountPkr, 0);
  const signed = m && (await q(`SELECT approved_at FROM approvals WHERE id = (SELECT approval_id FROM payment_mandates WHERE id = $1)`, [m.now.id])).rows[0];
  return {
    id: p.id, revision: p.revision, hash: p.hash, invoice: p.invoice, supplier: p.supplier, amount_pkr: p.amountPkr, pay_on: p.payOn, bill_pkr: billOf(s, p), payee: who ? { version: who.version } : null, payee_version: p.payeeVersion,
    left_pkr: leftAfter(s, p, all), paid_today_pkr: sum(paid), payee_today_pkr: sum(paid.filter((x) => x.supplier === p.supplier)), today: at.date, hhmm: at.hhmm, now,
    mandate: m ? { ...m.now, wrong: m.now.wrong ?? whyNot(m.by, new Date(signed!.approved_at).toISOString()) } : null,
  };
}
/** Who may still stand behind a signature: read before the transaction, for everybody who ever signed. */
export async function signersNow(d: CommerceDeps, org: string): Promise<(user: string, since: string) => string | null> {
  const users = (await d.db.withTenant(org, (q) => q(`SELECT DISTINCT signed_by FROM payment_mandates`))).rows.map((r: any) => r.signed_by as string);
  const roles = new Map(await Promise.all(users.map(async (u) => [u, await d.roleOf(org, u)] as const))), stops = await activeStops(d.db, org, d.now());
  const halted = await haltedSince(d.db, org);
  return (u, since) => (roles.get(u) !== "owner" || lostSince(stops, u, since) ? "the person who signed the mandate may no longer do that" : halted(since) ? "I was stopped after it was signed" : null);
}
export type Ready = { p: Payment; facts: PaymentFacts; no: No | undefined };
export async function look(d: CommerceDeps, org: string, s: Seen, id?: string): Promise<Ready[]> {
  const c = contractOf(d, org), may = await signersNow(d, org), now = d.now();
  return d.db.withTenant(org, async (q) => {
    const out: Ready[] = [];
    for (const p of await paymentsTx(q, id ? "id = $1" : OPEN, id ? [id] : [])) { const facts = await factsTx(d, q, org, p, s, now, may); out.push({ p, facts, no: whyNoPayment(c, facts) }); }
    return out;
  });
}

const startOf = (d: CommerceDeps, org: string, requestId: string) => dutyRun(d.gate, { orgId: org, dutyId: PAY_DUTY, requestId });
const stopped = async (d: CommerceDeps, org: string, duty = PAY_DUTY) => (await whyHalted(d.db, org)) ?? whyStopped(await activeStops(d.db, org, d.now()), duty, duty);
export const takes = async (d: CommerceDeps, org: string, duty: string) => d.book.has(org) && (await d.duties.get(org, duty))?.status === "active" && !(await stopped(d, org, duty));

/** Her question about one payment, on its own item: what is paid, to whom, when, and what stays. The item's option holds no figure. */
async function ask(d: CommerceDeps, org: string, r: Ready, why?: string): Promise<void> {
  const { p, facts } = r, now = d.now(), t = await d.records.task(org, p.taskId), today = p.payOn === facts.today;
  const text = `${why ? `I haven't paid ${p.invoice}, and your signature for it no longer counts: ${why}.\n` : ""}Shall I pay ${p.supplier} ${rs(p.amountPkr)} for ${p.invoice} on ${p.payOn}, as you approved? ${facts.left_pkr === null ? "I can't work out now what would stay in the account" : `${rs(facts.left_pkr)} would stay after it and everything else that is planned`}.\nI pay only with your signature for exactly this, and only while all of it still holds.`;
  const rev = { reason: why ? `asked again: ${why}` : `${p.invoice} is approved for ${p.payOn}`, options: [{ id: "sign", kind: "mandate", payment: p.id, revision: p.revision }], rejected: [], flags: [], notify: today || !!why };
  const outputs = (revision: number) => ({ drafts: [], entry: { taskId: p.taskId, revision, actionKey: `${p.taskId}:p${p.revision}`, kind: today || why ? "notification" as const : "brief" as const, text, deliverAt: today || why ? now : nextList(now, AUTONOMY.get(org)!.lists_at), why: "a payment needs a signature" } });
  const key = `${PAY_DUTY}/${p.id}/${p.revision}`, duty = await d.duties.get(org, PAY_DUTY);
  if (!t) await d.records.startTask(org, key, { id: p.taskId, duty: PAY_DUTY, title: `Pay ${p.supplier} for ${p.invoice}`, ...(duty ? { dutyVersion: duty.currentVersion } : {}) }, rev, outputs);
  else await d.records.reviseTask(org, p.taskId, key, rev, outputs);
}
/** Which revision of the payment the item asks about. */
const askedFor = (t: { latest: { options: unknown[] } } | undefined) => (t?.latest.options[0] as { revision?: number } | undefined)?.revision ?? 0;

/** Prepares what was approved, and keeps every question true. It pays nothing. */
export async function prepareAll(d: CommerceDeps, org: string, s: Seen, run: Run): Promise<number> {
  const today = when(d.now()).date;
  const { approved, have } = await d.db.withTenant(org, async (q) => ({ approved: await approvedTx(q), have: await paymentsTx(q) }));
  let n = 0;
  for (const a of approved) {
    const old = have.find((x) => x.invoice === a.invoice && x.supplier === a.supplier);
    // The same yes is never two payments. Another date that she approved later replaces one that hasn't left.
    if (a.payOn < today || (old && (old.from === a.action || !["staged", "void", "missed", "failed"].includes(old.state)))) continue;
    const may = await run.check({ name: PROPOSE, amount_pkr: a.amountPkr }, { fresh: true });
    if (may.decision !== "allow") { await tell(d, org, PAY_DUTY, `${a.action}:no`, `I can't prepare the payment of ${a.invoice} to ${a.supplier}: ${may.reason}.`); continue; }
    const id = paymentId(a.invoice, a.supplier), who = await d.db.withTenant(org, (q) => payeeTx(q, a.supplier));
    if (!who) { await tell(d, org, PAY_DUTY, `${id}:payee`, `I can't prepare the payment of ${a.invoice}: nobody has written down how ${a.supplier} is paid. You can do that on the page "Money". I take payment details from no email and no document.`); continue; }
    if (await staged(d, org, { ...a, id, revision: (old?.revision ?? 0) + 1, payeeVersion: who.version, taskId: id }, who.token)) n++;
  }
  for (const r of await look(d, org, s)) await keep(d, org, r, s);
  return n;
}
const staged = (d: CommerceDeps, org: string, x: { id: string; invoice: string; supplier: string; amountPkr: number; payOn: string; revision: number; payeeVersion: number; taskId: string; action: string }, token: string) => d.db.withTenant(org, async (q) => {
  await lockTx(q, org);
  return stageTx(q, { id: x.id, invoice: x.invoice, supplier: x.supplier, amountPkr: x.amountPkr, payOn: x.payOn, revision: x.revision, payeeVersion: x.payeeVersion, taskId: x.taskId, from: x.action, at: d.now(), hash: await hashOf(org, x, token) });
});

/** One payment that hasn't left: is what she signed, or was asked to sign, still true? */
async function keep(d: CommerceDeps, org: string, r: Ready, s: Seen): Promise<void> {
  const { p, facts, no } = r, t = await d.records.task(org, p.taskId), end = async (to: "void" | "missed", note: string) => { await d.db.withTenant(org, (q) => moveTx(q, p.id, ["staged"], to, { note })); await d.records.closeTask(org, p.taskId); };
  if (facts.today > p.payOn || (facts.today === p.payOn && no?.rule === "cut-off")) {
    await end("missed", "its day passed");
    return void (await tell(d, org, PAY_DUTY, `${p.id}:r${p.revision}:not-paid`, `I did not pay ${p.invoice} (${p.supplier}, ${rs(p.amountPkr)}) on ${p.payOn}, and the bank's time for it has passed. Please pay it yourself, or approve another date.`));
  }
  if (facts.today === p.payOn && facts.hhmm >= contractOf(d, org).pays.cut_off) return void (await keep(d, org, { ...r, no: { rule: "cut-off", reason: "the cut-off has passed", then: "wait" } }, s));
  if (t && (await d.db.withTenant(org, (q) => saidNoTx(q, p.taskId, t.currentRevision)))) return end("void", "she said no");
  if (!no || no.then === "wait") return;
  if (no.then === "person") return void (await tell(d, org, PAY_DUTY, `${p.id}:r${p.revision}:not-paid`, `I won't pay ${p.invoice} (${p.supplier}, ${rs(p.amountPkr)}) as things are: ${no.reason}. If that changes before ${contractOf(d, org).pays.cut_off} on ${p.payOn}, I pay it as you signed; otherwise it stays unpaid.`));
  // `again`: she signed something that is no longer true, or was asked about it.
  if (facts.mandate?.says.kind !== "closed" && no.rule === "mandate") { if (askedFor(t) < p.revision) await ask(d, org, r); return; }
  await d.db.withTenant(org, async (q) => { if (facts.mandate?.says.kind === "closed") await endMandateTx(q, facts.mandate.id, no.reason, d.now()); });
  const who = await d.db.withTenant(org, (q) => payeeTx(q, p.supplier));
  if (!(await staged(d, org, { ...p, amountPkr: facts.bill_pkr!, payeeVersion: who!.version, revision: p.revision + 1, action: p.from }, who!.token))) return;
  const next = (await look(d, org, s, p.id))[0]!;
  // What is new may itself be something only a person can put right.
  if (next.no?.then === "person") return keep(d, org, next, s);
  await ask(d, org, next, no.reason);
}

export type Paid = { id: string; state: "sent" | "refused" | "failed" | "unknown" | "busy" | "already"; reason: string };
/** Makes one payment, or finds out what became of it. The switch, the rung, the mandate and every fact are read again inside. */
export async function pay(d: CommerceDeps, org: string, run: Run, p: Payment, s: Seen, facts: PaymentFacts): Promise<Paid> {
  const c = contractOf(d, org), key = keyOf(org, p), may = await signersNow(d, org), log = createNeonDoorLog(d.db), over = await log.last(org, key), begun = p.state !== "staged";
  if (!begun) {
    const x = await run.check({ name: PAY, amount_pkr: p.amountPkr, payment: facts }, { fresh: true });
    if (x.decision !== "allow") return { id: p.id, state: "refused", reason: x.reason };
  }
  const token = (await d.db.withTenant(org, (q) => payeeTx(q, p.supplier, p.payeeVersion)))!.token;
  const provider = () => d.provider(org).pay({ key, amount_pkr: p.amountPkr, payee: token, reference: p.invoice });
  const fits = (m: { amount_pkr: number; payee: string | null; direction: string }) => m.amount_pkr === p.amountPkr && m.payee === token && m.direction === "out";
  const isOn = async () => (await d.db.withTenant(org, switchTx)) === "on", old = async () => Date.parse(d.now()) - Date.parse((await d.db.withTenant(org, (q) => paymentsTx(q, "id = $1", [p.id])))[0]!.paidAt!) >= LEASE_MS;
  /** With no answer it looks first, and only then asks once more. The same key is the same payment at the provider, whatever happens. */
  const send = async (first: boolean): Promise<{ status: "done" | "already_done" | "nothing_happened" | "OUTCOME_UNKNOWN"; reason: string }> => {
    let m: Awaited<ReturnType<typeof provider>> | undefined;
    if (first) m = await provider().catch(() => undefined);
    if (!m) try {
      m = await d.provider(org).find(key);
      if (!m && first && (await isOn())) m = await provider();
      // Taken up again later, and the provider never had it: it goes back in the row and passes every check anew.
      if (!m && !first && (await old())) { await d.db.withTenant(org, (q) => moveTx(q, p.id, ["paying", "unknown"], "staged", { note: "the provider never had it" })); return { status: "nothing_happened", reason: "the provider never had it" }; }
    } catch { m = undefined; }
    if (!m) { await d.db.withTenant(org, (q) => moveTx(q, p.id, ["paying"], "unknown", { note: "the provider didn't answer" })); return { status: "OUTCOME_UNKNOWN", reason: "the provider didn't answer, so I don't know yet" }; }
    if ("refused" in m) { await d.db.withTenant(org, (q) => moveTx(q, p.id, ["paying", "unknown"], "failed", { note: `the provider refused: ${m.refused}` })); return { status: "nothing_happened", reason: `the provider refused: ${m.refused}` }; }
    const move = m;
    await d.db.withTenant(org, (q) => moveTx(q, p.id, ["paying", "unknown"], "sent", { providerId: move.id, note: fits(move) ? null : "the provider's record says something else" }));
    if (!fits(move)) await tell(d, org, PAY_DUTY, `${key}:differs`, `Please look: the provider's record of my payment of ${p.invoice} doesn't say what I sent (${rs(move.amount_pkr)}).`);
    return { status: first ? "done" : "already_done", reason: `sent as ${move.id}` };
  };
  let r;
  try {
    r = await act<true>({ log, relied: createNeonKsor(d.db).relied, now: d.now, by: BY_WORKER }, run.envelope,
      command({ action: PAY, arguments: { payment: p.id, invoice: p.invoice, supplier: p.supplier, amount_pkr: p.amountPkr, hash: p.hash }, key, context: run.envelope, subject: `payment:${p.id}`, revision: p.revision }), {
        revisionNow: async () => (await d.db.withTenant(org, (q) => paymentsTx(q, "id = $1", [p.id])))[0]?.revision,
        stale: () => "the payment was changed a moment ago",
        first: async (go) => {
          const at = d.now();
          try {
            await d.db.withTenant(org, async (q) => {
              await lockTx(q, org);
              const now = (await paymentsTx(q, "id = $1", [p.id]))[0];
              if (now?.state !== "staged" || now.hash !== p.hash) throw new Refused("it was paid or changed a moment ago");
              if ((await switchTx(q)) !== "on") throw new Refused("the pay switch was turned off a moment ago");
              const f = await factsTx(d, q, org, now, s, at, may), no = whyNoPayment(c, f), rung = (await heldTx(d.autonomy, q, org, PAY_DUTY)).find((h) => h.type === MONEY)?.rung ?? "observe";
              if (no) throw new Refused(no.reason);
              if (!atLeast(rung, "execute_with_approval")) throw new Refused("the rung was taken away a moment ago");
              await go(q);
              await moveTx(q, p.id, ["staged"], "paying", { mandate: f.mandate!.id, leftPkr: f.left_pkr!, paidAt: at });
            });
          } catch (e) { if (e instanceof Refused) return { status: "refused", reason: e.message }; throw e; }
          await d.before?.pay?.();
          return { ...(await send(true)), data: true };
        },
        again: async (go) => {
          const now = (await d.db.withTenant(org, (q) => paymentsTx(q, "id = $1", [p.id])))[0]!;
          if (!["paying", "unknown"].includes(now.state)) return { status: "already_done", reason: now.providerId ?? now.state, data: true };
          if (now.state === "paying" && Date.parse(d.now()) - Date.parse(now.paidAt!) < LEASE_MS) return { status: "in_progress", reason: "it is being paid right now" };
          await go();
          return { ...(await send(false)), data: true };
        },
      });
  } catch (e) { if (e instanceof Refused) return { id: p.id, state: "refused", reason: e.message }; throw e; }
  const state = r.status === "done" ? "sent" : r.status === "already_done" ? (over || begun ? "already" : "sent") : r.status === "OUTCOME_UNKNOWN" ? "unknown" : r.status === "in_progress" ? "busy" : r.status === "nothing_happened" ? "failed" : "refused";
  if (state === "failed" && r.reason !== "the provider never had it") await tell(d, org, PAY_DUTY, `${key}:failed`, `${p.invoice} was not paid: ${r.reason}. I won't try it again by myself. Please pay it, or approve another date.`);
  if (state === "unknown") await tell(d, org, PAY_DUTY, `${key}:unknown`, `I sent the payment of ${p.invoice} and got no answer, so I don't know yet whether it was made. Please don't pay it yourself now. I look first, and I can't pay it twice.`);
  return { id: p.id, state, reason: r.reason };
}

export type PayRun = { prepared: number; paid: Paid[]; result: RoleResult };
/** The duty's run at its time, and every tick after it until the cut-off. `due` false: prepare and look only. */
export async function payApproved(d: CommerceDeps, org: string, due: boolean, requestId: string = crypto.randomUUID()): Promise<PayRun> {
  const run = startOf(d, org, requestId), none = (result: RoleResult): PayRun => ({ prepared: 0, paid: [], result }), stop = await stopped(d, org);
  if (stop) return none({ version: 1, status: "refused", code: "not-allowed", reason: stop });
  if (due) { const x = await run.check({ name: START }, { fresh: true }); if (x.decision !== "allow") return none({ version: 1, status: "refused", code: "not-allowed", reason: x.reason }); }
  if (!d.book.has(org)) return none(quiet("this company has no commerce contract"));
  // What may have left comes first, whatever the switch says now: finding out moves no money that wasn't sent.
  const open = await d.db.withTenant(org, (q) => paymentsTx(q, "state IN ('paying', 'unknown')")), paid: Paid[] = [];
  const on = await d.db.withTenant(org, switchTx).catch(() => null);
  if (!open.length && on !== "on") return none(quiet(on === "off" ? "the pay switch is off, so I pay nothing" : "the pay switch was never turned on here, or I can't read it, so I pay nothing"));
  const s = await seen(gatedSources(await d.sources(org), run), d.now());
  for (const p of open) paid.push(await pay(d, org, run, p, s, (await look(d, org, s, p.id))[0]!.facts));
  if (on !== "on") return { prepared: 0, paid, result: quiet("the pay switch is off, so I only looked at what had left") };
  const prepared = await prepareAll(d, org, s, run), at = when(d.now());
  if (due || at.hhmm >= contractOf(d, org).pays.pay_at) for (const r of await look(d, org, s)) if (!r.no && r.p.payOn === at.date) {
    const x = await pay(d, org, run.with({ caseId: r.p.taskId }), r.p, s, r.facts);
    paid.push(x);
    if (x.state === "refused") for (const again of await look(d, org, s, r.p.id)) if (again.p.state === "staged") await keep(d, org, again, s);
  }
  const did = paid.filter((x) => x.state !== "already" && x.state !== "busy");
  d.trace?.note({ "bricks.outcome": did.length ? "paid" : "quiet", "bricks.acted": did.length > 0 });
  return { prepared, paid, result: did.length ? review("unsure", did.map((x) => `${x.id}: ${x.state}`).join("; ")) : quiet("no payment was due") };
}
