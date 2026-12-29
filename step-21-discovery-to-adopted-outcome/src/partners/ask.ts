// Asking a supplier's own agent for a later date (step 17), and following its answer until it ends. In order: is the partner in the
// company's file; may this run ask at all; is asking all that is left on the task; the limits the worker may ask within alone; each
// field's class; then, through the door, the exchange is written with its message ID, and only after that is it sent.
// The worker sleeps between two looks: every tick goes on from the record, so a restart changes nothing.
import { ConfirmQuestion, DateAnswer, mayLeave, MayNotLeave, OPEN_STATES, type DateProposal, type ExchangeState, type Partner } from "../contracts/partner.ts";
import { DUTY } from "../duties/bills.ts";
import { deliverAfterQuietHours } from "../inbox/quiet-hours.ts";
import type { Books } from "../money/ledger.ts";
import { addDays, pakistanDate, weekday } from "../money/index.ts";
import { act, command } from "../records/dsor/door.ts";
import { createNeonDoorLog } from "../records/dsor/log.ts";
import type { PartnerDateOption } from "../records/dsor/policy/actions.ts";
import type { Receipt } from "../records/dsor/policy/sandbox.ts";
import { createNeonKsor } from "../records/ksor/ksor.ts";
import { BY_WORKER } from "../records/made-by.ts";
import type { Task } from "../records/ssor/business.ts";
import type { Exchange } from "../records/ssor/partners.ts";
import type { Run } from "../role/gate.ts";
import { NotCalled, type Heard } from "./a2a/client.ts";
import { partnerFor, partnerOf } from "./company-file.ts";
import { nameOf, type PartnerDeps } from "./deps.ts";
import { openClaim } from "./offer.ts";

const SKILL = "propose-payment-date", HOUR = 3_600_000;
type Offered = { kind: string; invoice: string; date: string };
const proposal = (x: Exchange) => x.said as unknown as DateProposal;
/** The day to ask for: only when the options hold one ask for the bill and no way to pay it without asking. */
export function onlyAsk(t: Task): Offered | undefined {
  const os = t.latest.options as Offered[], asks = os.filter((o) => o.kind === "ask_supplier_to_accept");
  return t.status === "open" && t.duty === DUTY && asks.length === 1 && !os.some((o) => o.kind === "pay_on" && o.invoice === asks[0]!.invoice) ? asks[0] : undefined;
}
export const exchangeId = (task: string, o: Offered) => `px:${`${task}:${o.invoice}:${o.date}`.replace(/[^A-Za-z0-9:._-]/g, "-").slice(0, 180)}`;

/** Returns why nothing was asked, or the exchange. What it doesn't ask stays the owner's: her draft to the supplier is there. */
export async function askPartner(d: PartnerDeps, run: Run, taskId: string, books: Books): Promise<Exchange | string> {
  const org = run.envelope.orgId, t = await d.records.task(org, taskId), o = t && onlyAsk(t);
  if (!o) return "asking isn't all that is left";
  const bill = books.bills.find((b) => b.invoice === o.invoice), p = bill && partnerFor(d.book, org, bill.supplier);
  if (!bill || !p || !p.calls.skills.includes(SKILL)) return "this supplier has no agent I may call";
  const id = exchangeId(taskId, o), before = await d.record.get(org, id);
  if (before) return before;
  const may = await run.check({ name: "ask-partner" }, { fresh: true }); // a refusal is written down by the gate
  if (may.decision !== "allow") return may.reason;
  const amount = bill.amount.minor / 100, now = d.now();
  if (bill.amount.currency !== "PKR" || !Number.isInteger(amount) || amount > p.alone.max_amount_pkr || o.date <= bill.due || o.date > addDays(bill.due, p.alone.later_days)) return "it is more than I may ask alone";
  const said: DateProposal = { invoice: bill.invoice, amount_pkr: amount, due: bill.due, pay_on: o.date };
  try { mayLeave(p, said); } catch (e) { if (!(e instanceof MayNotLeave)) throw e; await run.refuse("ask-partner", "partner-data", e.message); return e.message; }
  const x = { id, direction: "out" as const, partner: p.id, skill: SKILL, messageId: `ld-${await uuidOf(`${org}/${id}`)}`, taskId, revision: t!.currentRevision, said: { ...said }, at: now, deadline: new Date(Date.parse(now) + p.alone.answer_within_hours * HOUR).toISOString() };
  const r = await act<Exchange>({ log: createNeonDoorLog(d.db), relied: createNeonKsor(d.db).relied, now: d.now, by: BY_WORKER }, run.envelope,
    command({ action: "ask-partner", arguments: { partner: p.id, ...said }, key: id, context: run.envelope, subject: `task:${taskId}`, revision: t!.currentRevision }), {
      revisionNow: async () => (await d.records.task(org, taskId))?.currentRevision,
      first: async (go) => {
        await d.db.withTenant(org, async (q) => { await d.record.writeTx(q, x); await go(q); });
        await sendIt(d, org, p, (await d.record.get(org, id))!);
        const now_ = (await d.record.get(org, id))!;
        return now_.state === "writing" ? { status: "OUTCOME_UNKNOWN", reason: "no clear answer yet", data: now_ } : now_.state === "not-called" ? { status: "nothing_happened", reason: now_.reason!, data: now_ } : { status: "done", reason: `A2A task ${now_.a2aTaskId}`, data: now_ };
      },
      again: async () => ({ status: "already_done", reason: "it was asked before", data: (await d.record.get(org, id))! }),
    });
  d.trace?.note({ "bricks.partner.id": p.id, ...(r.data?.a2aTaskId ? { "bricks.partner.a2a_task": r.data.a2aTaskId } : {}), "bricks.acted": r.status === "done" });
  return r.data ?? r.reason;
}
/** The same exchange always has the same message ID, so a retry is the same message to the partner. */
async function uuidOf(s: string): Promise<string> {
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/** Sends the message that is on the record. A lost answer leaves it as it is, and the next tick sends the same message again. */
async function sendIt(d: PartnerDeps, org: string, p: Partner, x: Exchange): Promise<void> {
  try {
    await hear(d, org, p, x, await d.agent.say(p, () => d.key(org, p.calls.key), { messageId: x.messageId, skill: x.skill, kind: "proposal", data: mayLeave(p, { ...x.said }) }));
  } catch (e) {
    if (e instanceof NotCalled) await end(d, org, p, x, "not-called", e.message);
    else if (e instanceof MayNotLeave) await end(d, org, p, x, "not-called", e.message);
    else log({ at: "partner", exchange: x.id, sent: false, error: e instanceof Error ? e.name : "error" });
  }
}
const log = (l: Record<string, unknown>) => console.log(JSON.stringify(l));

const SAY: Partial<Record<ExchangeState, string>> = {
  declined: "it said no", failed: "it says that it failed", canceled: "it cancelled the question", "auth-required": "it wants another sign-in, which I don't have", "no-answer": "it gave no answer in time",
  "not-called": "I didn't call it", unusable: "I can't use its answer, because it isn't what I asked for",
};
/** An end the owner must know of: on the record, and in her inbox once. No word of the partner's is in it. */
async function end(d: PartnerDeps, org: string, p: Partner, x: Exchange, state: ExchangeState, why?: string, more: { a2aTaskId?: string; contextId?: string } = {}): Promise<void> {
  const now = d.now(), s = proposal(x);
  if (!(await d.record.move(org, x.id, OPEN_STATES, state, { ...more, reason: why ?? SAY[state]! }, now))) return;
  await d.records.addInboxEntry(org, {
    actionKey: `${x.id}:ended`, taskId: x.taskId, revision: null, kind: "warning", deliverAt: deliverAfterQuietHours(now, { from: "22:00", to: "07:00" }, false),
    text: `I asked ${nameOf(p)} to take ${s.invoice} on ${weekday(s.pay_on)} ${s.pay_on}: ${SAY[state]}${why ? ` (${why})` : ""}. Nothing changed. ${state === "not-called" ? "Please check with them, through the contact you already had, that their agent is still theirs. " : ""}The draft email to them is still in the item.`,
  });
}

/** One answer of theirs, onto the record. What isn't exactly the bill, the amount and the day we asked for is no agreement. */
async function hear(d: PartnerDeps, org: string, p: Partner, x: Exchange, h: Heard): Promise<void> {
  const ids = { a2aTaskId: h.taskId, contextId: h.contextId }, s = proposal(x), now = d.now();
  if (x.a2aTaskId && x.a2aTaskId !== h.taskId) throw new Error("the partner answered about another task");
  const same = (a: { invoice: string; pay_on: string; amount_pkr?: number }) => a.invoice === s.invoice && a.pay_on === s.pay_on && (a.amount_pkr ?? s.amount_pkr) === s.amount_pkr;
  if (h.state === "working") { await d.record.move(org, x.id, ["writing", "sent", "answering"], "sent", ids, now); return; }
  if (h.state === "asks") {
    const q = ConfirmQuestion.safeParse(h.data);
    if (!q.success || !same(q.data)) return end(d, org, p, x, "unusable", undefined, ids);
    if (x.state === "asks-us" || x.answerKey) return;
    await openClaim(d, org, p, x, { a2aTaskId: h.taskId, asks: true });
    await d.record.move(org, x.id, ["writing", "sent"], "asks-us", { ...ids, reply: q.data }, now);
    return;
  }
  if (h.state !== "completed") return end(d, org, p, x, h.state === "rejected" ? "declined" : h.state === "auth" ? "auth-required" : h.state, undefined, ids);
  const a = DateAnswer.safeParse(h.data);
  if (!a.success || !same(a.data)) return end(d, org, p, x, "unusable", undefined, ids);
  if (a.data.decision === "declined") return end(d, org, p, x, "declined", undefined, ids);
  if (!x.answerKey) await openClaim(d, org, p, x, { a2aTaskId: h.taskId, asks: false });
  await d.record.move(org, x.id, OPEN_STATES, "agreed", { ...ids, reply: a.data }, now);
}

/** On every tick: go on with what is under way at one company. */
export async function followPartners(d: PartnerDeps, org: string): Promise<{ looked: number; ended: number }> {
  const out = { looked: 0, ended: 0 };
  for (const x of await d.record.open(org)) {
    const p = partnerOf(d.book, org, x.partner), now = d.now();
    if (!p) { await d.record.move(org, x.id, OPEN_STATES, "not-called", { reason: "the partner isn't in the company's file any more" }, now); out.ended++; continue; }
    if (x.state === "asks-us") {
      if (pakistanDate(now) > proposal(x).pay_on) { await d.record.move(org, x.id, ["asks-us"], "no-answer", { reason: "the day passed and nobody here chose" }, now); out.ended++; }
      continue; // it waits for the owner, not for them
    }
    if (x.state === "answering") continue; // the approved action settles itself, from its receipt (carry-on.ts)
    // The clock starts again when we answered their question.
    const until = x.answerKey ? Date.parse(x.updatedAt) + p.alone.answer_within_hours * HOUR : Date.parse(x.deadline!);
    if (Date.parse(now) >= until) { await end(d, org, p, x, "no-answer"); out.ended++; continue; }
    out.looked++;
    if (x.state === "writing") { await sendIt(d, org, p, x); continue; }
    try { await hear(d, org, p, x, await d.agent.look(p, () => d.key(org, p.calls.key), x.skill, x.a2aTaskId!)); } catch (e) {
      if (e instanceof NotCalled) { await end(d, org, p, x, "not-called", e.message); out.ended++; } else log({ at: "partner", exchange: x.id, looked: false, error: e instanceof Error ? e.name : "error" });
    }
  }
  return out;
}

export type PartnerActions = {
  answer(a: { action_key: string; params: Record<string, unknown> }): Promise<{ receipt: Receipt } | { refused: string }>;
  receipt(actionKey: string): Promise<Receipt | undefined>;
};
/** The owner's yes to their question, sent on the same A2A task. The policy calls it, after her approval and through the door. */
export function partnerActions(d: PartnerDeps, org: string): PartnerActions {
  const receiptOf = (x: Exchange, action_key: string, params: Record<string, unknown>): Receipt => ({ receipt_id: `a2a:${x.a2aTaskId}`, tenant: org, action_key, action: "answer-partner", params, done_at: d.now() });
  const settled = async (p: Partner, x: Exchange, h: Heard, key: string, params: Record<string, unknown>) => {
    const receipt = receiptOf(x, key, params);
    await d.record.move(org, x.id, ["answering"], "sent", { answer: receipt }, d.now());
    await hear(d, org, p, (await d.record.get(org, x.id))!, h).catch((e) => log({ at: "partner", exchange: x.id, heard: false, error: e instanceof Error ? e.name : "error" }));
    return receipt;
  };
  return {
    async answer({ action_key, params }) {
      const a = params as { exchange: string; partner: string; invoice: string; pay_on: string }, x = await d.record.get(org, a.exchange), p = x && partnerOf(d.book, org, x.partner);
      if (!x || !p || p.id !== a.partner || proposal(x).invoice !== a.invoice || proposal(x).pay_on !== a.pay_on) return { refused: "there is no such question on the record" };
      if (x.state !== "asks-us" && !(x.state === "answering" && x.answerKey === action_key)) return { refused: "the partner's question isn't open any more" };
      const data = mayLeave(p, { invoice: a.invoice, pay_on: a.pay_on }), key = () => d.key(org, p.calls.key);
      try {
        const h = await d.agent.look(p, key, x.skill, x.a2aTaskId!);
        if (h.state !== "asks") { await end(d, org, p, x, h.state === "canceled" ? "canceled" : h.state === "failed" ? "failed" : "unusable"); return { refused: "the partner's question isn't open any more" }; }
        await d.record.move(org, x.id, ["asks-us", "answering"], "answering", { answerKey: action_key }, d.now()); // before it is sent
        return { receipt: await settled(p, x, await d.agent.say(p, key, { messageId: `${x.messageId}-yes`, skill: x.skill, kind: "confirmation", data, taskId: x.a2aTaskId!, contextId: x.contextId! }), action_key, params) };
      } catch (e) {
        if (!(e instanceof NotCalled)) throw e;
        await end(d, org, p, x, "not-called", e.message);
        return { refused: e.message };
      }
    },
    async receipt(actionKey) {
      const x = await d.record.byAnswer(org, actionKey), p = x && partnerOf(d.book, org, x.partner);
      if (!x || !p) return undefined;
      if (x.answer) return x.answer as Receipt;
      const params = answerParams({ ...proposal(x), exchange: x.id, partner: x.partner, a2a_task: x.a2aTaskId! });
      const h = await d.agent.look(p, () => d.key(org, p.calls.key), x.skill, x.a2aTaskId!);
      return h.state === "asks" ? undefined : settled(p, x, h, actionKey, params); // still asking: our yes never arrived
    },
  };
}
export const answerParams = (o: Pick<PartnerDateOption, "exchange" | "partner" | "a2a_task" | "invoice" | "amount_pkr"> & { pay_on: string }) =>
  ({ exchange: o.exchange, partner: o.partner, a2a_task: o.a2a_task, invoice: o.invoice, amount_pkr: o.amount_pkr, pay_on: o.pay_on, answer: "confirmed" as const });

/** On every tick: asks for each task where asking is all that is left. The books are read only when there is something to ask. */
export async function askPartners(d: PartnerDeps, org: string, run: (taskId: string) => Run, booksOf: (run: Run) => Promise<Books>): Promise<number> {
  const all = d.book.get(org) ?? [];
  if (!all.some((p) => p.calls.skills.includes(SKILL)) || (await d.duties.get(org, DUTY))?.status !== "active") return 0;
  const decided = new Set((await d.records.reviews(org)).filter((r) => r.decidedAt).map((r) => `${r.taskId}#${r.revision}`));
  let asked = 0;
  for (const t of await d.records.openTasks(org)) {
    const o = onlyAsk(t);
    if (decided.has(`${t.id}#${t.currentRevision}`)) continue; // she has chosen already
    if (!o || (await d.record.get(org, exchangeId(t.id, o)))) continue;
    const r = run(t.id), go = async () => typeof (await askPartner(d, r, t.id, await booksOf(r))) !== "string";
    if (await (d.trace ? d.trace.run({ org, wake: "event", dutyId: DUTY, eventId: exchangeId(t.id, o), requestId: r.envelope.requestId }, go, () => ({ "bricks.case_id": t.id })) : go())) asked++;
  }
  return asked;
}
