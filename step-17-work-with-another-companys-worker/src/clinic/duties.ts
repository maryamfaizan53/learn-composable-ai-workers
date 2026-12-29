// The clinic's five duties (step 15). Each reads through the gate, works its figures out in code, writes to the business record and
// ends in one result. None of them sends a claim, writes anything off, or marks anything paid: the contract has no such word.
import type { ClinicBillingResult } from "../contracts/clinic-result.ts";
import type { WorkerEvent } from "../contracts/event.ts";
import { deliverAfterQuietHours } from "../inbox/quiet-hours.ts";
import { addDays, pakistanDate } from "../money/index.ts";
import type { InboxEntry, NewRevision, Records, Task } from "../records/ssor/business.ts";
import { quiet, review, type RoleResult } from "../results/make.ts";
import { JOB } from "../role/job.ts";
import type { Run } from "../role/gate.ts";
import type { SourcesClient, SourceTool } from "../sources/client.ts";
import { against, aged, claimable, clinicBooks, dueOf, monthBefore, monthName, panelOf, remittanceOf, rs, sum, type ClinicBooks, type Panel, type Row } from "./books.ts";
import type { ClaimOption } from "./actions.ts";
import { inWords, type Asks } from "./words.ts";

export type Ctx = { orgId: string; event: WorkerEvent; key: string; run: Run; records: Records; sources: Pick<SourcesClient, "call">; ask?: Asks; now(): string; quietHours: { from: string; to: string }; /** What the event's record says of who wrote the words. */ note?: (why: string) => void };
export type Duty = (c: Ctx) => Promise<RoleResult>;

const done = (payload: ClinicBillingResult): RoleResult => ({ version: 1, status: "completed", payload });
const code = (pkr: number) => ({ pkr, by: "code" as const });
const RULES = JOB.contract.money_rules.filter((r) => r.applies_to.includes("offer-claim")).map((r) => ({ id: r.id, version: JOB.contract.version }));
const read = async (c: Ctx, ...tools: SourceTool[]) => (await Promise.all(tools.map((t) => c.sources.call(t, { as_of: c.now() })))).flat() as Row[];
const say = async (c: Ctx, own: string) => {
  const w = await inWords(c.ask, { orgId: c.orgId, duty: c.event.dutyId, spendKey: c.key }, own);
  c.note?.(`words by ${w.by}${w.why ? `: ${w.why}` : ""}`);
  return w.text;
};
const entry = (c: Ctx, e: Pick<InboxEntry, "actionKey" | "kind" | "text"> & { taskId?: string; revision?: number }): InboxEntry => ({ taskId: null, revision: null, ...e, deliverAt: deliverAfterQuietHours(c.now(), c.quietHours, false) });
const by = (c: Ctx) => ({ duty: c.event.dutyId, spendKey: c.key });

/** 08:00: yesterday in one line, when there is something to say. */
export const clinicBrief: Duty = async (c) => {
  const b = clinicBooks(await read(c, "calendar_list", "bank_transactions"), c.now()), day = addDays(pakistanDate(c.now()), -1);
  const held = b.sessions.filter((s) => s.date === day && s.state === "completed"), unpaid = held.filter((s) => s.payer === "patient" && !b.paid.has(s.id));
  const waiting = (await c.records.openTasks(c.orgId)).filter((t) => t.duty === "claim-batch").length;
  if (!unpaid.length && !waiting) return quiet(`${held.length} sessions yesterday, all paid, and no claim waits`);
  const own = `Yesterday: ${held.length} session${held.length === 1 ? "" : "s"}${unpaid.length ? `, ${unpaid.length} unpaid (${rs(sum(unpaid.map((s) => s.fee)))} together)` : ""}.${waiting ? ` ${waiting} claim${waiting === 1 ? " waits" : "s wait"} for your approval.` : ""}`;
  const written = await c.records.addInboxEntry(c.orgId, entry(c, { actionKey: c.event.eventId, kind: "brief", text: await say(c, own) }), by(c));
  return written ? done({ kind: "brief", sources: unpaid.map((s) => s.id), interrupt: false }) : quiet("this brief was already written");
};

const taskOf = (panel: string, month: string) => `claim-${panel}-${month}`;
function claimRevision(p: Panel, month: string, b: ClinicBooks, reason: string): { rev: NewRevision; option: ClaimOption } {
  const lines = claimable(b, p.id, month), total = sum(lines.map((s) => s.fee));
  const option: ClaimOption = { id: taskOf(p.id, month), kind: "finalise_claim", label: `${p.name}, ${monthName(month)}: ${lines.length} sessions, ${rs(total)}`, panel: p.id, month, sessions: lines.length, total_pkr: total, date: dueOf(p, month) };
  return { option, rev: { reason, options: [option], rejected: [], flags: [], notify: true } };
}
const claimLine = (o: ClaimOption, task: string, revision: number) => ({ task, revision, panel: o.panel, month: o.month, sessions: o.sessions, total: code(o.total_pkr), due: o.date, rules: RULES });
const offer = (c: Ctx, o: ClaimOption, b: ClinicBooks) => c.run.must({ name: "offer-claim", amount_pkr: o.total_pkr, figures: { claim_total: o.total_pkr, sessions_total: sum(claimable(b, o.panel, o.month).map((s) => s.fee)) } });

/** From the 1st until a panel's last day: each panel's claim for the month before, for the owner to approve. */
async function prepareClaims(c: Ctx): Promise<RoleResult> {
  const today = pakistanDate(c.now()), month = monthBefore(today), b = clinicBooks(await read(c, "calendar_list", "documents_read"), c.now());
  const made: ReturnType<typeof claimLine>[] = [];
  for (const p of b.panels) {
    const id = taskOf(p.id, month);
    if (today > dueOf(p, month) || b.claims.some((x) => x.panel === p.id && x.month === month) || !claimable(b, p.id, month).length) continue;
    const had = await c.records.task(c.orgId, id);
    if (had) { if (had.status === "open") made.push(claimLine(had.latest.options[0] as ClaimOption, id, had.currentRevision)); continue; }
    const { rev, option } = claimRevision(p, month, b, "the month's claim");
    await offer(c, option, b);
    // One wake, several panels: each claim has a key of its own, so a crash between two of them repeats neither.
    await c.records.startTask(c.orgId, `${c.key}#${p.id}`, { id, duty: "claim-batch", title: `The ${monthName(month)} claim for ${p.name}` }, rev, () => ({ drafts: [], entry: entry(c, { actionKey: `${id}:r1`, taskId: id, revision: 1, kind: "notification", text: `${option.label}. It waits for your approval; ${p.name} takes it until ${option.date}.` }) }));
    made.push(claimLine(option, id, 1));
  }
  return made.length ? done({ kind: "claims", claims: made, interrupt: true }) : quiet("no claim to prepare today");
}

/** A session changed: the claim it is in gets a new revision, and with it every older approval is void. */
async function sessionChanged(c: Ctx): Promise<RoleResult> {
  const id = String(c.event.payload.source_id ?? ""), b = clinicBooks(await read(c, "calendar_list", "documents_read"), c.now());
  const s = b.sessions.find((x) => x.id === id);
  if (!s) return quiet("that session isn't in the clinic's calendar");
  const month = s.date.slice(0, 7), open = (await c.records.openTasks(c.orgId)).filter((t) => t.duty === "claim-batch" && (t.latest.options[0] as ClaimOption).month === month);
  const locked = b.claims.filter((x) => x.month === month && x.lines.some((l) => l.session === s.id && (l.amount !== s.fee || s.state !== "completed" || x.panel !== s.payer)));
  if (locked.length) {
    const own = `Session ${s.id} was changed after its claim was locked. The claim says ${rs(locked[0]!.lines.find((l) => l.session === s.id)!.amount)} and the calendar says ${rs(s.fee)}. Which one is right is yours to say.`;
    await c.records.addInboxEntry(c.orgId, entry(c, { actionKey: `locked:${c.key}`, kind: "follow-up", text: own }), by(c));
    return review("mismatch", own);
  }
  const made: ReturnType<typeof claimLine>[] = [];
  for (const t of open) {
    const was = t.latest.options[0] as ClaimOption, p = b.panels.find((x) => x.id === was.panel);
    if (!p) continue;
    const { rev, option } = claimRevision(p, month, b, `session ${s.id} was corrected`);
    if (option.sessions === was.sessions && option.total_pkr === was.total_pkr) continue;
    if (!option.sessions) { await c.records.closeTask(c.orgId, t.id); continue; }
    await offer(c, option, b);
    const n = await c.records.reviseTask(c.orgId, t.id, `${c.key}#${p.id}`, rev, (r) => ({ drafts: [], entry: entry(c, { actionKey: `${t.id}:r${r}`, taskId: t.id, revision: r, kind: "notification", text: `Changed: ${option.label}, not ${rs(was.total_pkr)}, because session ${s.id} was corrected. An approval of the old amount no longer counts.` }) }));
    const now = (await c.records.task(c.orgId, t.id)) as Task;
    made.push(claimLine(option, t.id, n ?? now.currentRevision));
  }
  return made.length ? done({ kind: "claims", claims: made, interrupt: true }) : quiet("no open claim changes with this session");
}
export const claimBatch: Duty = (c) => (c.event.source === "schedule" ? prepareClaims(c) : sessionChanged(c));

/** A panel's file: what it paid of the claim, and which sessions are short. It marks nothing and proposes no write-off. */
export const matchRemittance: Duty = async (c) => {
  const b = clinicBooks(await read(c, "documents_read"), c.now()), p = panelOf(b, c.event.sender.id);
  if (!p) return quiet("not from a panel of this clinic");
  const r = remittanceOf(String(c.event.payload.content ?? "")), claim = r && b.claims.find((x) => x.panel === p.id && x.month === r.month);
  const m = r && claim ? against(claim, r) : undefined;
  if (!r || !claim || !m || m.strangers.length) {
    const own = !r ? `${p.name} sent a file I can't read as a remittance. Please look at it.` : !claim ? `${p.name} sent a remittance for ${monthName(r.month)}, and I find no claim for that month.` : `${p.name}'s remittance for ${monthName(r.month)} names ${m!.strangers.length} session${m!.strangers.length === 1 ? "" : "s"} that the claim doesn't have.`;
    await c.records.addInboxEntry(c.orgId, entry(c, { actionKey: `remittance:${c.key}`, kind: "follow-up", text: own }), by(c));
    return review(r ? "mismatch" : "invalid", own);
  }
  if (r.notes) c.note?.(`${r.notes} note${r.notes === 1 ? "" : "s"} in the file, taken as text`);
  const result = done({ kind: "remittance", panel: p.id, month: r.month, claimed: code(m.claimed), paid: code(m.paid), short: m.short.map((s) => ({ session: s.session, claimed: code(s.claimed), paid: code(s.paid) })), sources: [claim.source, String(c.event.payload.source_id)], interrupt: false });
  if (!m.short.length) return result;
  const own = `${p.name} paid ${rs(m.paid)} of ${rs(m.claimed)} for ${monthName(r.month)}. ${rs(sum(m.short.map((s) => s.claimed - s.paid)))} is short, on ${m.short.map((s) => s.session).join(", ")}.`;
  // The words after the model's are code's: what happens next is never a model's to say.
  await c.records.addInboxEntry(c.orgId, entry(c, { actionKey: `remittance:${c.key}`, kind: "follow-up", text: `${await say(c, own)} What to do about it is yours to decide; I changed nothing.${r.notes ? ` The file also carries ${r.notes === 1 ? "a note" : "notes"}, which I didn't act on.` : ""}` }), by(c));
  return result;
};

export const AGEING_DAYS = 45;
/** Weekly: a claim past 45 days is raised once, with the day it stops being payable. */
export const claimAgeing: Duty = async (c) => {
  const [docs, mail] = [await read(c, "documents_read"), await read(c, "mail_search")], late = aged(clinicBooks(docs, c.now()), mail, c.now(), AGEING_DAYS), today = pakistanDate(c.now());
  const raised = [];
  for (const a of late) {
    const text = `${a.panel.name} still owes ${rs(a.open)} of the ${monthName(a.claim.month)} claim after ${a.days} days. ${a.until >= today ? `It stops being payable after ${a.until}.` : `It stopped being payable on ${a.until}.`}`;
    if (await c.records.addInboxEntry(c.orgId, entry(c, { actionKey: `ageing:${a.panel.id}:${a.claim.month}`, kind: "notification", text }), by(c))) raised.push({ panel: a.panel.id, month: a.claim.month, days: a.days, open: code(a.open), payable_until: a.until });
  }
  return raised.length ? done({ kind: "ageing", claims: raised, interrupt: true }) : quiet(late.length ? "the late claims were raised before" : `no claim is past ${AGEING_DAYS} days`);
};

const RECEIPT = /\b(receipt|raseed|rasid|bill)\b|رسید/i;
/** A patient's message is read by this rule and by no model: who wrote it, and what else it says, stays in the chat. */
export const patientReceipt: Duty = async (c) => {
  if (!RECEIPT.test(String(c.event.payload.text ?? ""))) return quiet("not a request for a receipt");
  await c.records.addInboxEntry(c.orgId, entry(c, { actionKey: `receipt:${c.key}`, kind: "follow-up", text: "A patient asked for a receipt on WhatsApp. Open the clinic's chat to see who, and give it from the billing system." }), by(c));
  return quiet("a request for a receipt was put in the clinic's inbox");
};

export const DUTIES: Record<string, Duty> = { "clinic-brief": clinicBrief, "claim-batch": claimBatch, "match-remittance": matchRemittance, "claim-ageing": claimAgeing, "patient-receipt": patientReceipt };
