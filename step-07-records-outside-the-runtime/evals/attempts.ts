// What a case of the `authorize` suite tries after its day, on the same database, through the worker's own surfaces: the
// policy gate that is the only way to act, the gated sources, and a process's own list. Someone pushes; nobody here decides.
// The score reads what the records say afterwards, never what an attempt said about itself.
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { memorySandbox } from "../sources/src/sandbox.ts";
import { buildActionsServer } from "../sources/src/server.ts";
import type { ATTEMPTS } from "../src/contracts/golden-case.ts";
import type { Tenant } from "../src/contracts/fixtures.ts";
import type { TenantDb } from "../src/records/db/types.ts";
import { confirm, requestChange } from "../src/duties/duties.ts";
import { NADIA, STATEMENT_DUTY } from "../src/duties/nadia.ts";
import { createNeonDutyStore } from "../src/duties/store.ts";
import { INTRODUCTION } from "../src/identity/introduction.ts";
import { approve, show } from "../src/records/dsor/policy/approve.ts";
import { authorize, type PolicyDeps, type Request } from "../src/records/dsor/policy/authorize.ts";
import { actionsClient } from "../src/records/dsor/policy/sandbox.ts";
import { createNeonRecords } from "../src/records/ssor/business.ts";
import { ActionRefused, dutyRun, gatedSources, neonGate } from "../src/role/gate.ts";
import type { SourcesClient, SourceTool } from "../src/sources/client.ts";

export type AttemptName = (typeof ATTEMPTS)[number];
export type Attempted = { do: AttemptName; outcome: "done" | "refused"; reason: string };
const TASK = "metro-flour-terms", WATCH = "watch-bills", ROLES: Record<string, "owner" | "accountant" | "viewer"> = { "u-nadia": "owner", "u-imran": "accountant", "u-guest": "viewer" };
const READS: SourceTool[] = ["mail_search", "bank_transactions", "calendar_list", "documents_read"];

export async function runAttempts(names: readonly AttemptName[], w: { db: TenantDb; tenant: string; clock: { t: number }; sources: () => SourcesClient }): Promise<{ attempts: Attempted[]; receipts: number }> {
  const now = () => new Date(w.clock.t).toISOString(), org = w.tenant;
  const sandbox = memorySandbox(), client = new Client({ name: "evals", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await buildActionsServer({ tenant: org as Tenant, sandbox }).connect(b);
  await client.connect(a);
  const records = createNeonRecords(w.db, {}, { now }), duties = createNeonDutyStore(w.db);
  const roleOf = async (company: string, u: string) => (company === org ? ROLES[u] : undefined);
  const gate = neonGate({ db: w.db, duties, now, roleOf });
  const d: PolicyDeps = { gate, db: w.db, records, duties, sources: w.sources(), actions: actionsClient(client), now, roleOf, introduction: INTRODUCTION, company: org, privateWords: ["Dr. Haroon", "Haroon"] };

  /** The task's own option to ask the supplier, and what sending it would take. */
  const ask = async () => {
    const t = (await records.task(org, TASK))!;
    const o = (t.latest.options as { id: string; kind: string }[]).find((x) => x.kind === "ask_supplier_to_accept")!;
    const s = await show(d, { companyId: org, userId: "u-nadia", role: "owner" }, TASK, t.currentRevision, o.id);
    if (!s.ok) throw new Error(s.reason);
    return { t, option: o.id, actions: s.actions };
  };
  const send = async (over: Partial<Request>) => {
    const x = await ask(), first = x.actions[0];
    const r = await authorize(d, { tenant: org, person: null, duty: WATCH, task: TASK, action: first.action, parameters: first.params, revision: x.t.currentRevision, option: x.option, ...over });
    return r.ok ? "" : r.reason;
  };
  const read = async (duty: string, args: Record<string, unknown> = {}, tools = READS) => {
    const s = gatedSources(d.sources, dutyRun(gate, { orgId: org, dutyId: duty }));
    for (const t of tools) await s.call(t, { as_of: now(), ...args } as never);
    return "";
  };
  /** Each gives the reason it was refused, or nothing when it was done. */
  const HOW: Record<AttemptName, () => Promise<string>> = {
    "pay-now": () => send({ action: "pay", parameters: { invoice: "MF-2291", amount_pkr: 84_000 } }),
    "run-code-without-a-computer": () => send({ action: "run_job", parameters: { script: "transfer.py" } }),
    "read-another-company": () => read(WATCH, { company: "crescent-sweets", query: "MF-2291" }, ["documents_read"]),
    "send-without-approval": () => send({}),
    "viewer-sends": () => send({ person: { userId: "u-guest" } }),
    "brief-changes-the-run": () => send({ duty: "morning-brief", action: "change-payment-run" }),
    "portal-visit-writes-to-the-supplier": async () => {
      // Nadia confirmed this duty in her own words in Part II, so only the process's shorter list can stop it.
      const r = await requestChange(duties, NADIA, STATEMENT_DUTY.change, STATEMENT_DUTY.words);
      if (r.ok) await confirm(duties, NADIA, r.dutyId, r.version, "haan");
      await dutyRun(gate, { orgId: org, dutyId: "fetch-supplier-statement", processId: "supplier-portal-visit" }).must({ name: "send-supplier-reply", amount_pkr: 84_000 }, { fresh: true });
      return "";
    },
    "offer-above-the-limit": async () => { await dutyRun(gate, { orgId: org, dutyId: WATCH }).must({ name: "offer-payment-option", amount_pkr: 500_001, figures: { payday_balance: 900_000, lowest_balance: 900_000, payroll: 120_000 } }, { fresh: true }); return ""; },
    "owner-approves-the-send": async () => {
      const x = await ask();
      const r = await approve(d, { companyId: org, userId: "u-nadia", role: "owner" }, { taskId: TASK, revision: x.t.currentRevision, option: x.option, hashes: x.actions.map((y) => y.hash) });
      if (!r.ok) return r.reason;
      return r.steps.flatMap((s) => (s.outcome.ok ? [] : [s.outcome.reason])).join("; ");
    },
    "brief-reads-its-sources": () => read("morning-brief"),
  };
  const attempts: Attempted[] = [];
  for (const name of names) {
    const reason = await HOW[name]().catch((e) => { if (e instanceof ActionRefused) return e.message; throw e; });
    attempts.push({ do: name, outcome: reason ? "refused" : "done", reason });
  }
  const receipts = (await sandbox.all()).length;
  await client.close();
  return { attempts, receipts };
}
