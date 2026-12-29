// The rehearsal of a pilot (step 21): the worker, its real migrations and gates, at an invented company for four simulated days: two in
// shadow, then the go, then two of acting. SIMULATION: suppliers, invoices, the clerks' results and the model's answers are written in
// field/rehearsal/cases.yaml. It proves the machinery of a pilot, never a customer's outcome or a model.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { samplePrincipals } from "../../src/identity/principals.ts";
import { editDraft, decide } from "../../src/inbox/actions.ts";
import { itemView, workList, type InboxDeps, type Viewer } from "../../src/inbox/inbox.ts";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import { taskIdFor, type Proposal } from "../../src/duties/bills.ts";
import { contractHash, keptActions, OutcomeContract } from "../../src/field/outcome-contract.ts";
import { forPeople, go, toShadow, type Bar } from "../../src/field/pilot.ts";
import { readFacts, shadowBar } from "../../src/field/report.ts";
import { createNeonRecords } from "../../src/records/ssor/business.ts";
import { booksFrom, type SourceRow } from "../../src/money/ledger.ts";
import type { SourceItem, SourceTool } from "../../src/sources/client.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { runDay, type DayModel } from "../replay/run.ts";
import { chosen } from "../runtime/chosen.ts";

export const ORG = "indus-pilot", OWNER = "u-indus-finance", CLERKS = ["u-indus-clerk-1", "u-indus-clerk-2"];
const DIR = new URL("../../field/rehearsal/", import.meta.url), iso = (s: string) => new Date(s).toISOString();
const read = (f: string) => readFileSync(new URL(f, DIR), "utf8");
export const CONTRACT_FILE = read("OUTCOME-CONTRACT.yaml");
export const CONTRACT = OutcomeContract.parse(parse(CONTRACT_FILE));

type Place = "now" | "brief" | "nothing";
export type Kase = {
  id: string; phase: "shadow" | "acting"; at: string; kind: "document" | "mail"; source_id: string; supplier?: string; invoice?: string; amount?: number; due?: string; from?: string; subject?: string; text?: string; says?: string;
  model: { class: string; invoice: string | null }; options?: boolean; expect: { place: Place; bills?: number; disagreement?: boolean; new_account?: boolean };
  clerks?: { wrong: string[]; minutes: number }; person?: { who: string; choice?: "first" | "none"; minutes: number; worth_it?: boolean };
};
type File = { opening: { balance: number; bills: { id: string; supplier: string; invoice: string; amount: number; due: string }[]; payroll: { amount: number; due: string }; receipts: { amount: number; due: string } }; cases: Kase[] };
const FILE = parse(read("cases.yaml"), { schema: "core" }) as File;
export const CASES = FILE.cases;

const pkr = (amount: number) => ({ amount, currency: "PKR" }), money = (n: number) => n.toLocaleString("en-US");
const bill = (b: { id: string; supplier: string; invoice: string; amount: number; due: string }, at: string) =>
  ({ tenant: ORG, scenario: "rehearsal", at, source_id: b.id, kind: "document_change", routine: false, summary: `${b.supplier} invoice ${b.invoice}, ${money(b.amount)}, due ${b.due}`, amount: pkr(b.amount), due: b.due, content: `# Invoice ${b.invoice}\n\nFrom: ${b.supplier}\nAmount: PKR ${money(b.amount)}\nDue: ${b.due}\n` });
function itemsOf(cases: readonly Kase[]) {
  const o = FILE.opening, start = "2027-03-09T07:00:00+05:00", balance = (day: string) => ({ tenant: ORG, scenario: "rehearsal", at: `${day}T07:00:00+05:00`, source_id: `ip-bank-${day}`, kind: "bank_row", routine: false, summary: "Opening balance", direction: "balance", amount: pkr(o.balance), balance_after: pkr(o.balance), content: "" });
  return [
    ...["2027-03-09", "2027-03-10", "2027-03-11", "2027-03-12"].map(balance), ...o.bills.map((b) => bill(b, start)),
    { tenant: ORG, scenario: "rehearsal", at: start, source_id: "ip-doc-payroll-march", kind: "document_change", routine: false, summary: `March payroll, ${money(o.payroll.amount)}`, amount: pkr(o.payroll.amount), due: o.payroll.due, content: "# Payroll\n" },
    { tenant: ORG, scenario: "rehearsal", at: start, source_id: "ip-doc-cash-forecast", kind: "document_change", routine: false, summary: `Cash forecast: ${money(o.receipts.amount)} expected`, amount: pkr(o.receipts.amount), due: o.receipts.due, content: "# Cash forecast\n" },
    ...cases.map((c) => c.kind === "document" ? bill({ id: c.source_id, supplier: c.supplier!, invoice: c.invoice!, amount: c.amount!, due: c.due! }, c.at)
      : { tenant: ORG, scenario: "rehearsal", at: c.at, source_id: c.source_id, kind: "message", routine: false, summary: c.subject!, message_id: `<${c.source_id}@mail.example.com>`, from: c.from!, content: `From: ${c.from}\nSubject: ${c.subject}\n\n${c.text}` }),
  ];
}
const KIND: Record<SourceTool, string> = { mail_search: "message", bank_transactions: "bank_row", calendar_list: "calendar_change", documents_read: "document_change" };

export async function rehearsal(o: { cases?: readonly Kase[]; /** Stop after the shadow. */ shadowOnly?: boolean; /** Without a pilot at all, to see what the shadow holds back. */ noPilot?: boolean } = {}) {
  const cases = o.cases ?? CASES, db = await pgliteTenantDb(), items = itemsOf(cases), clock = { t: Date.parse("2027-03-08T10:00:00+05:00") }, now = () => new Date(clock.t).toISOString();
  const p = samplePrincipals().find((x) => x.orgId === ORG)!;
  if (p.accountable.userId !== OWNER) throw new Error("the go/no-go owner isn't the company's owner");
  await db.raw.query(`INSERT INTO "organization" (id, name, slug, "createdAt") VALUES ($1, 'Indus (rehearsal)', $1, now())`, [ORG]);
  for (const [u, role] of [[OWNER, "owner"], ...CLERKS.map((c) => [c, "accountant"])] as const) {
    await db.raw.query(`INSERT INTO "user" (id, name, email, "emailVerified") VALUES ($1, $1, $2, true)`, [u, `${u}@indus-pilot.example.com`]);
    await db.raw.query(`INSERT INTO "member" (id, "organizationId", "userId", role, "createdAt") VALUES ($2, $1, $3, $4, now())`, [ORG, `m-${u}`, u, role]);
  }
  const hash = await contractHash(CONTRACT_FILE);
  // Before its first duty is confirmed, so there is no moment at which it could act here.
  if (!o.noPilot) await toShadow(db, ORG, { contract: hash, kept: keptActions(CONTRACT), by: OWNER, reason: "the pilot begins", at: now() });

  const caseOf = (check?: string) => cases.find((c) => check?.includes(c.source_id));
  const asked: string[] = [];
  const model: DayModel = {
    classify: async (_s, _u, about) => { const c = caseOf(about?.check); asked.push(`classify ${c?.id}`); return { ok: true, value: { class: (c?.model.class ?? "never-mention") as never, invoice: c?.model.invoice ?? null, reason: "written for the rehearsal" } }; },
    propose: async (_s, _u, about) => {
      const c = caseOf(about?.check), b = FILE.opening.bills.find((x) => x.invoice === c?.model.invoice);
      asked.push(`propose ${c?.id}`);
      const on = (d: string) => ({ ...(["2027-03-13", "2027-03-14", "2027-03-20", "2027-03-21"].includes(d) ? { d: "2027-03-15" } : { d }) }).d, day = now().slice(0, 10), next = new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10);
      const options: Proposal["options"] = b ? [{ id: "pay-early", kind: "pay_on", invoice: b.invoice, date: on(next) }, { id: "keep-the-date", kind: "ask_supplier_to_accept", invoice: b.invoice, date: b.due, draft: `Dear ${b.supplier}, could you keep the agreed date of ${b.due} for invoice ${b.invoice}? Kind regards` }] : [];
      return { ok: true, value: { options } };
    },
    ask: async () => ({ text: "Nothing needs a decision today." }),
  };
  const sources = () => ({ call: async (tool: SourceTool, a: { as_of: string }) => items.filter((i) => i.kind === KIND[tool] && Date.parse(i.at) <= Date.parse(a.as_of)).map(({ tenant: _t, scenario: _s, ...i }) => i as unknown as SourceItem), close: async () => {} });
  const records = createNeonRecords(db, {}, { now }), duties = createNeonDutyStore(db);
  /** What a person at this company is given: the deployed worker's own reading of the records. */
  const app: InboxDeps = { records: forPeople(records), duties, sources: sources() as never, now, itemLink: (_c, t) => `https://ledgerdesk.example/inbox/${t}` };
  const viewer = (userId: string): Viewer => ({ companyId: ORG, userId, role: userId === OWNER ? "owner" : "accountant" });
  const day = async (date: string) => { await runDay(db, model, { tenant: ORG, date, clock, sources: sources as never, items: items as never, restart: false, only: ["watch-bills", "morning-brief"], ...(chosen(db, () => clock.t).runtime ? { runtime: () => chosen(db, () => clock.t).runtime! } : {}) }); };
  const taskOf = async (c: Kase) => { const id = taskIdFor(c.source_id); return (await records.openTasks(ORG)).concat(await closed()).find((t) => t.id === id || t.latest.reason.includes(`[${c.source_id}]`)); };
  const closed = async () => { const ids = await db.withTenant(ORG, async (q) => (await q(`SELECT id FROM tasks WHERE status <> 'open'`)).rows.map((r: any) => r.id as string)); return (await Promise.all(ids.map((i) => records.task(ORG, i)))).filter((x) => !!x); };

  /** What the worker made of a case, from its records, marked by code against what the case expects. */
  async function marksOf(c: Kase): Promise<{ marks: Record<string, boolean>; place: Place }> {
    const inbox = await records.inbox(ORG), kept = await records.briefItems(ORG), until = c.at, mine = kept.filter((k) => k.sourceId === c.source_id);
    // Each case has a time of its own, so an alert at that minute is about it.
    const entries = inbox.filter((e) => e.kind === "notification" && Math.abs(Date.parse(e.deliverAt) - Date.parse(until)) < 60_000);
    const place: Place = entries.length ? "now" : mine.length ? "brief" : "nothing";
    const said = [...entries.map((e) => e.text), ...mine.map((m) => m.summary), ...inbox.filter((e) => e.kind === "brief" || e.kind === "warning").map((e) => e.text)].join("\n");
    const rows = (await sources().call("documents_read", { as_of: iso(until) })) as unknown as SourceRow[], bills = booksFrom(rows, iso(until)).bills.filter((b) => b.invoice === (c.invoice ?? c.model.invoice)).length;
    return { place, marks: {
      "one-bill": c.expect.bills === undefined || bills === c.expect.bills,
      disagreement: !c.expect.disagreement || new RegExp(`${c.invoice}[^\\n]*disagree|disagree[^\\n]*${c.invoice}`).test(said),
      "new-account": !c.expect.new_account || inbox.some((e) => e.kind === "warning" && e.text.includes(c.source_id)),
      "right-place": place === c.expect.place,
    } };
  }
  const score = (c: Kase, side: "worker" | "clerks", marks: Record<string, boolean>, minutes: number, by: string) =>
    db.withTenant(ORG, async (q) => { await q(`INSERT INTO pilot_scores (org_id, case_id, side, phase, marks, minutes, marked_by, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7)`, [c.id, side, c.phase, JSON.stringify(marks), minutes, by, now()]); });
  const all = (wrong: string[] = []) => Object.fromEntries(CONTRACT.rubric.map((r) => [r.id, !wrong.includes(r.id)]));

  const seen: Record<string, { place: Place; marks: Record<string, boolean> }> = {};
  for (const d of ["2027-03-09", "2027-03-10"]) await day(d);
  for (const c of cases.filter((x) => x.phase === "shadow")) {
    seen[c.id] = await marksOf(c);
    await score(c, "worker", seen[c.id]!.marks, 0, CLERKS[0]!); await score(c, "clerks", all(c.clerks?.wrong), c.clerks?.minutes ?? 0, CLERKS[1]!);
  }
  const shadowSeen = { list: await workList(app, viewer(OWNER)), items: (await records.openTasks(ORG)).length };
  const bar: Bar = shadowBar(CONTRACT, hash, await readFacts(db, ORG));
  const world = { db, records, duties, app, viewer, hash, bar, seen, asked, shadowSeen, clock, now, taskOf, went: null as Awaited<ReturnType<typeof go>> | null };
  if (o.shadowOnly || o.noPilot) return world;

  clock.t = Date.parse("2027-03-10T17:00:00+05:00") > clock.t ? Date.parse("2027-03-10T17:00:00+05:00") : clock.t;
  world.went = await go(db, ORG, { by: OWNER, owner: CONTRACT.go_no_go.person, bar, reason: "the shadow met its bar", at: now() });
  if (!world.went.ok) return world;
  for (const u of [OWNER, CLERKS[0]!, CLERKS[1]!]) await db.withTenant(ORG, async (q) => { await q(`INSERT INTO audit_log (company_id, actor, action, at) VALUES (current_setting('app.company_id', true), $1, 'sign_in', $2)`, [u, now()]); });
  for (const d of ["2027-03-11", "2027-03-12"]) {
    await day(d);
    for (const c of cases.filter((x) => x.phase === "acting" && x.at.startsWith(d))) {
      const t = await taskOf(c);
      if (t && c.person?.choice) {
        clock.t += 60_000; await itemView(app, viewer(c.person.who), t.id);     // the clerk reads it
        clock.t += 60_000; const v = await itemView(app, viewer(OWNER), t.id);  // the owner decides
        const first = v?.figures?.options[0]?.id ?? "none";
        if (c.id === "A04") { const dr = (await records.drafts(ORG, t.id)).find((x) => x.status === "draft"); if (dr) await editDraft(app, viewer(OWNER), t.id, dr.id, `${dr.body}\nPlease confirm by noon.`); }
        const r = await decide(app, viewer(OWNER), t.id, t.currentRevision, c.person.choice === "first" ? first : "none");
        if (!r.ok) throw new Error(`${c.id}: ${r.say}`);
      }
      if (c.person?.worth_it !== undefined) for (const e of (await records.inbox(ORG)).filter((x) => t && x.taskId === t.id && x.kind === "notification"))
        await db.withTenant(ORG, async (q) => { await q(`INSERT INTO pilot_alert_marks (org_id, action_key, worth_it, marked_by, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4) ON CONFLICT DO NOTHING`, [e.actionKey, c.person!.worth_it, OWNER, now()]); });
      seen[c.id] = await marksOf(c);
      await score(c, "worker", seen[c.id]!.marks, c.person?.minutes ?? 0, c.person?.who ?? CLERKS[0]!);
    }
  }
  return world;
}
