// The clinic's simulated world (step 15): the real migrations with forced row-level security, the shared bricks, the clinic's rows
// behind a source client, and a stand-in billing system for its one action. No model and no network.
import { contactFiles } from "../../scripts/contact-files.ts";
import { CLINIC_BOOK, FINALISE } from "../../src/clinic/actions.ts";
import { fromQueue, takeIn, tick, type ClinicDeps } from "../../src/clinic/intake.ts";
import type { Asks } from "../../src/clinic/words.ts";
import type { DutyChange } from "../../src/contracts/duty.ts";
import type { WorkerEvent } from "../../src/contracts/event.ts";
import { confirm, requestChange } from "../../src/duties/duties.ts";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import { STARTING_LIMITS } from "../../src/identity/introduction.ts";
import { savePrincipal } from "../../src/identity/principals.ts";
import { saveContacts } from "../../src/inbox/contacts.ts";
import { signer } from "../../src/inbox/evidence.ts";
import type { InboxRole } from "../../src/inbox/views.ts";
import { sign, type Envelope } from "../../src/intake/envelope.ts";
import { createNeonIntakeLog } from "../../src/intake/log.ts";
import { createNeonRecords } from "../../src/records/ssor/business.ts";
import { approve, show } from "../../src/records/dsor/policy/approve.ts";
import type { PolicyDeps } from "../../src/records/dsor/policy/authorize.ts";
import type { ActionsClient, Receipt } from "../../src/records/dsor/policy/sandbox.ts";
import { createNeonResults } from "../../src/results/store.ts";
import { neonGate } from "../../src/role/gate.ts";
import type { SourceItem, SourcesClient } from "../../src/sources/client.ts";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileStorage, openHold } from "../../src/runtime/pi-durable/storage.ts";
import { runsFor } from "../../src/wake/runs.ts";
import { clinicDay, type Item } from "../../fixtures/shifa-physio/day.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { TEST_INTRODUCTION } from "../identity/harness.ts";

export const SP = "shifa-physio", KR = "kohsar-rehab";
export const AYESHA = { companyId: SP, userId: "u-ayesha", role: "owner" as const }, USMAN = { companyId: SP, userId: "u-usman", role: "viewer" as const }, HINA = { companyId: KR, userId: "u-hina", role: "owner" as const };
export const SIGNING = "clinic-test-only-signing-key-" + "k".repeat(12); // built here, never a real secret
export const at = (hm: string, day = "2027-03-01") => `${day}T${hm}:00+05:00`;

const DUTIES: [id: string, title: string, sources: ("mail" | "bank" | "calendar" | "documents")[], events: ("supplier-email" | "calendar-change" | "schedule")[], schedule: { days: "every-day" | "mondays"; at: string } | null, may: string][] = [
  ["clinic-brief", "Morning brief", ["bank", "calendar", "documents"], ["schedule"], { days: "every-day", at: "08:00" }, "Every morning at 08:00: yesterday's sessions, what is unpaid, and which claims wait."],
  ["claim-batch", "The panels' claims", ["calendar", "documents"], ["schedule", "calendar-change"], { days: "every-day", at: "09:00" }, "On the 1st, prepare each panel's claim for my approval. Never send one."],
  ["match-remittance", "Match what a panel paid", ["mail", "documents"], ["supplier-email"], null, "When a panel's file comes, match it to the claim and tell me what is short."],
  ["claim-ageing", "Claims that get old", ["mail", "documents"], ["schedule"], { days: "mondays", at: "10:00" }, "Every week, tell me once about a claim past 45 days, and when it stops being payable."],
  ["patient-receipt", "Requests for a receipt", ["calendar"], ["supplier-email"], null, "When a patient asks for a receipt, tell the desk."],
];

export async function clinicWorld(o: { rows?: Partial<Record<string, Item[]>>; ask?: Asks; db?: Awaited<ReturnType<typeof pgliteTenantDb>>; clock?: { t: number }; /** The file its runs sleep in: a new process opens the same one. */ file?: string } = {}) {
  const db = o.db ?? (await pgliteTenantDb({ empty: true })), fresh = !o.db, clock = o.clock ?? { t: Date.parse(at("07:00")) }, now = () => new Date(clock.t).toISOString();
  const rows: Record<string, Item[]> = { [SP]: o.rows?.[SP] ?? clinicDay("sp"), [KR]: o.rows?.[KR] ?? clinicDay("kr") };
  const roles: Record<string, InboxRole | undefined> = { [`${SP}/u-ayesha`]: "owner", [`${SP}/u-usman`]: "viewer", [`${KR}/u-hina`]: "owner" };
  const records = createNeonRecords(db, {}, { now }), duties = createNeonDutyStore(db);
  if (fresh) {
    const q = (t: string, v?: unknown[]) => db.raw.query(t, v as any[]) as any;
    for (const [orgId, userId, name, email] of [[SP, "u-ayesha", "Dr Ayesha Raza", "ayesha@shifa-physio.example.com"], [KR, "u-hina", "Hina Shah", "hina@kohsar-rehab.example.com"]] as const)
      await savePrincipal(q, { orgId, id: `worker:${orgId}`, name: "Ledger Desk billing desk worker", accountable: { userId, name, email }, address: `worker@${orgId}.example.com`, recipients: [email], keyRefs: {}, limits: { ...STARTING_LIMITS }, status: "on" });
    for (const c of contactFiles(new URL("../../clinic/contacts/", import.meta.url))) await saveContacts(q, c, "2027-02-22T09:00:00+05:00");
    for (const [orgId, userId] of [[SP, "u-ayesha"], [KR, "u-hina"]] as const) for (const [id, title, sources, events, schedule, words] of DUTIES) {
      const who = { orgId, userId, role: "owner" as const };
      const change: DutyChange = { op: "create", duty_id: id, unmapped: [], fields: { kind: id, title, instruction: words, sources, events, schedule } };
      const r = await requestChange(duties, who, change, words);
      if (!r.ok) throw new Error(`${id}: ${r.reason}`);
      const y = await confirm(duties, who, r.dutyId, r.version, "haan", now());
      if (!y.ok) throw new Error(`${id}: ${y.reason}`);
    }
  }
  const asked: { orgId: string; tool: string }[] = [];
  const sourcesFor = (orgId: string): SourcesClient => ({
    async call(tool, a) { asked.push({ orgId, tool }); return rows[orgId]!.filter((r) => r.tool === tool && Date.parse(r.at) <= Date.parse(a.as_of)).map(({ tool: _t, ...r }) => structuredClone(r) as SourceItem); },
    close: async () => {},
  });
  // The billing system: it locks a claim once for each action key, whatever happens to the answer.
  const receipts = new Map<string, Receipt>(), faults: ("lost" | "never")[] = [];
  const billing = (orgId: string): ActionsClient => ({
    async perform(action, a) {
      const f = faults.shift();
      if (f === "never") throw new Error("connection refused");
      if (action !== FINALISE) return { refused: "the billing system has no such action" };
      const key = `${orgId}/${a.action_key}`;
      if (!receipts.has(key)) {
        receipts.set(key, { receipt_id: `lock-${receipts.size + 1}`, tenant: orgId, action_key: a.action_key, action, params: a.params, done_at: a.as_of });
        rows[orgId]!.push({ tool: "documents_read", source_id: `${orgId === SP ? "sp" : "kr"}-claim-${a.params.panel}-${a.params.month}`, at: a.as_of, kind: "claim", summary: "Locked, not sent", panel: a.params.panel, month: a.params.month, sent_on: null, lines: a.params.lines });
      }
      if (f === "lost") throw new Error("timed out");
      return { receipt: receipts.get(key)! };
    },
    receipt: async (k) => receipts.get(`${orgId}/${k}`),
    close: async () => {},
  });
  const roleOf = async (org: string, u: string) => roles[`${org}/${u}`], gate = neonGate({ db, duties, now, roleOf });
  const file = o.file ?? join(mkdtempSync(join(tmpdir(), "clinic-")), "runs.sqlite"), hold = await openHold({ storage: await fileStorage(file), setTimer: (() => () => {}) as never, now: () => clock.t });
  const runs = runsFor({ db, records, now, hold }), arrivals = createNeonIntakeLog(db, "clinic-billing-desk"), results = createNeonResults(db);
  const d: ClinicDeps = { db, records, duties, gate, runs, arrivals, results, now, sourcesFor, ...(o.ask ? { ask: o.ask } : {}) };
  const policy = (orgId: string): PolicyDeps => ({ gate, db, records, duties, sources: sourcesFor(orgId), actions: billing(orgId), now, introduction: TEST_INTRODUCTION, signer: signer("clinic-test-only-evidence-key-0001"), company: orgId === SP ? "Shifa Physio" : "Kohsar Rehab", roleOf, runs, book: CLINIC_BOOK });
  const envelope = async (orgId: string, item: Item, over: Partial<Envelope> = {}, key = SIGNING) => {
    const { tool: _t, ...rest } = item, kind = item.kind === "session" ? "calendar_change" : item.kind === "bank_row" ? "bank_row" : item.kind === "message" ? "message" : "document_change";
    return { ...(await sign({ v: 1, tenant: orgId, duty: null, source_event_id: `${item.source_id}@${item.at}`, kind, arrived_at: item.at, request_id: "req-clinic-1", item: rest }, key)), ...over };
  };
  return {
    file, hold, db, clock, rows, roles, records, duties, d, policy, receipts, faults, asked, gate, arrivals,
    until: (hm: string, day?: string) => { clock.t = Date.parse(at(hm, day)); },
    tick: (orgId = SP) => tick(d, orgId),
    /** A source's own signed delivery, and what became of it. The row is in the records first, as in a real source. */
    async deliver(orgId: string, item: Item, o: { again?: boolean; key?: string } = {}) {
      if (!o.again) rows[orgId]!.push(item);
      clock.t = Math.max(clock.t, Date.parse(item.at));
      return fromQueue(d, await envelope(orgId, item, {}, o.key), SIGNING, (t) => t === SP || t === KR);
    },
    envelope,
    whatsapp: (orgId: string, id: string, text: string) => takeIn(d, { version: 1, orgId, source: "whatsapp", sender: { verified_by: "channel-signature", id: "+920000000000" }, eventId: id, type: "chat", dutyId: "patient-receipt", occurredAt: now(), receivedAt: now(), late: false, payload: { text } } satisfies WorkerEvent),
    async shown(taskId: string, who: { companyId: string; userId: string; role: InboxRole } = AYESHA) {
      const t = (await records.task(who.companyId, taskId))!, r = await show(policy(who.companyId), who, taskId, t.currentRevision, taskId);
      if (!r.ok) throw new Error(r.reason);
      return { revision: t.currentRevision, actions: r.actions };
    },
    async yes(taskId: string, who: { companyId: string; userId: string; role: InboxRole } = AYESHA) {
      const s = await this.shown(taskId, AYESHA.companyId === who.companyId ? AYESHA : who);
      return approve(policy(who.companyId), who, { taskId, revision: s.revision, option: taskId, hashes: s.actions.map((a) => a.hash) });
    },
    inbox: async (orgId = SP) => records.inbox(orgId),
  };
}
export type ClinicWorld = Awaited<ReturnType<typeof clinicWorld>>;
