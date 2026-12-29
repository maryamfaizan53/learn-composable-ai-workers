// What a partner's agent said about a date, put before the owner as an item with one option (step 17). It is a claim: nothing
// follows from it until she approves exactly what the item says, and code works that out again from the records when she does.
import { decideInterruption } from "../inbox/interrupt/decide.ts";
import { DUTY } from "../duties/bills.ts";
import type { DateProposal, Partner } from "../contracts/partner.ts";
import { pakistanDate, weekday } from "../money/index.ts";
import type { PartnerDateOption } from "../records/dsor/policy/actions.ts";
import type { Exchange } from "../records/ssor/partners.ts";
import { nameOf, type PartnerDeps } from "./deps.ts";

const rs = (n: number) => `Rs ${n.toLocaleString("en-US")}`;
export const claimTask = (x: Pick<Exchange, "id">) => `partner-${x.id.replace(/[^A-Za-z0-9-]/g, "-")}`;
export async function openClaim(d: PartnerDeps, org: string, p: Partner, x: Exchange, h: { a2aTaskId: string; asks: boolean }): Promise<void> {
  const s = x.said as unknown as DateProposal, id = claimTask(x), now = d.now(), duty = await d.duties.get(org, DUTY), day = pakistanDate(now);
  const option: PartnerDateOption = { id: `partner-${s.invoice.toLowerCase()}-${s.pay_on}`, kind: "partner_date", invoice: s.invoice, date: s.pay_on, amount_pkr: s.amount_pkr, supplier: p.supplier, partner: p.id, exchange: x.id, a2a_task: h.a2aTaskId, answer: h.asks };
  const said = h.asks ? `${nameOf(p)} asks you to confirm ${weekday(s.pay_on)} ${s.pay_on} for ${s.invoice}, ${rs(s.amount_pkr)}` : `${nameOf(p)} says it takes ${rs(s.amount_pkr)} for ${s.invoice} on ${weekday(s.pay_on)} ${s.pay_on}`;
  const text = `${said}. That is its word, and I have changed nothing. Shall I ${h.asks ? "confirm it, and " : ""}take ${s.invoice} out of the approved run? You make the payment yourself on that day. The emailed question to them is then no longer needed.`;
  const today = (await d.records.inbox(org)).filter((e) => e.kind === "notification" && pakistanDate(e.deliverAt) === day).length;
  const i = decideInterruption({ action: "notify-now", briefOnly: duty?.spec.notify === "brief-only", quietHours: duty?.spec.quiet_hours ?? { from: "22:00", to: "07:00" }, cantWait: false, today, dutyMax: duty?.spec.daily_cap.alerts ?? 10 }, await d.policyOf?.(org), now);
  await d.records.startTask(org, `${DUTY}/${id}`, { id, duty: DUTY, title: `${s.invoice}: ${p.supplier} and ${weekday(s.pay_on)} ${s.pay_on}`, ...(duty ? { dutyVersion: duty.currentVersion } : {}) },
    { reason: `${said} [A2A task ${h.a2aTaskId}].`, options: [option], rejected: [], flags: [], notify: true },
    (revision) => ({ drafts: [], entry: { taskId: id, revision, actionKey: `${id}:r1`, kind: i.decision === "interrupt" ? "notification" : "brief", text, deliverAt: i.deliverAt, why: i.reason } }));
}
