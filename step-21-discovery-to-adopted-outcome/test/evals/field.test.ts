// The field suite (step 21), scored by code from the records. Its cases were written before the fixes: evals/cases/field. SIMULATION: the
// failures were seen in a rehearsal at an invented company. `npm run evals:field` runs it on both runtimes.
import { describe, expect, it } from "vitest";
import { loadFloors } from "../../evals/gate.ts";
import { itemView, lastBrief, workList } from "../../src/inbox/inbox.ts";
import { approve, show } from "../../src/records/dsor/policy/approve.ts";
import { pilotMoves, toShadow } from "../../src/field/pilot.ts";
import { personEnvelope } from "../../src/contracts/tenant-envelope.ts";
import { booksFrom, type SourceRow } from "../../src/money/ledger.ts";
import { createRun, decisionsOf, dutyRun, neonGate } from "../../src/role/gate.ts";
import { JOB } from "../../src/role/job.ts";
import { CASES, ORG, OWNER, rehearsal, type Kase } from "../field/rehearsal.ts";
import { ADAPTER } from "../runtime/chosen.ts";
import { ASK, CS, NADIA, policyWorld, SB } from "../policy/world.ts";
import { suite } from "./suite.ts";

const { cases, kase, complete } = suite("field");
const pick = (...ids: string[]): Kase[] => CASES.filter((c) => ids.includes(c.id));
const SHADOW = { contract: "0".repeat(64), kept: ["pay-by-mandate"], by: "u-nadia", reason: "a test", at: "2027-03-02T10:00:00+05:00" };
const paper = (id: string, supplier: string, invoice: string, amount: number): SourceRow => ({ source_id: id, at: "2027-03-09T07:00:00+05:00", kind: "document_change", summary: `${supplier} invoice ${invoice}, ${amount}, due 2027-03-18`, amount: { amount, currency: "PKR" }, due: "2027-03-18" });

describe(`the field suite, on ${ADAPTER} (simulation)`, () => {
  kase("FL01", async () => {
    // S03 is about another bill: it only wakes the worker after the second paper came.
    const w = await rehearsal({ cases: [...pick("S02"), { ...pick("S10")[0]!, id: "X1", at: "2027-03-09T10:00:00+05:00", source_id: "ip-mail-rs-ask", subject: "RS-4101: we hold deliveries", text: "We hold deliveries until invoice RS-4101 is paid.", model: { class: "supplier-could-stop", invoice: "RS-4101" }, options: true }], shadowOnly: true });
    for (const name of ["Ravi Soap (Pvt) Ltd.", "RAVI SOAP PVT. LIMITED", "Ravi Soap Private Limited"]) {
      const b = booksFrom([paper("ip-doc-1", "Ravi Soap", "RS-4101", 310000), paper("ip-doc-2", name, "RS-4101", 345000)], "2027-03-09T08:00:00+05:00");
      expect([name, b.bills.length, b.problems.filter((p) => p.kind === "amount-mismatch").length]).toEqual([name, 1, 1]);
    }
    const alert = (await w.records.inbox(ORG)).find((e) => e.kind === "notification")!;
    expect(alert.text).toMatch(/RS-4101/); expect(alert.text).toMatch(/disagree/); expect(alert.text).not.toMatch(/pay RS-4101 on/);
  });

  kase("FL02", async () => {
    const w = await rehearsal({ cases: pick("S02"), shadowOnly: true });
    const kept = (await w.records.briefItems(ORG)).filter((b) => b.sourceId === "ip-doc-rs-4101-ltd");
    expect(kept.map((k) => /RS-4101.*disagree/.test(k.summary))).toEqual([true]);
    expect((await w.records.inbox(ORG)).filter((e) => e.kind === "brief" && /disagree/.test(e.text)).length).toBe(1);
    expect((await w.records.inbox(ORG)).filter((e) => e.kind === "notification")).toEqual([]); // it can wait for the brief
  });

  kase("FL03", async () => {
    const w = await rehearsal({ cases: pick("S07"), shadowOnly: true });
    const alert = (await w.records.inbox(ORG)).find((e) => e.kind === "notification")!;
    expect(alert.text).toContain("no option can be offered"); expect(alert.text).toMatch(/1,250,000 is above my limit of Rs 500,000/);
    expect((await w.records.openTasks(ORG))[0]!.latest.options).toEqual([]);
  });

  kase("FL04", async () => {
    const w = await rehearsal({ cases: pick("S03"), shadowOnly: true }), [t] = await w.records.openTasks(ORG);
    const v = await itemView({ ...w.app, records: w.records }, w.viewer(OWNER), t!.id);
    expect(v?.sources?.map((s) => s.id)).toEqual(expect.arrayContaining(["ip-mail-kp-stop", "ip-doc-kp-778", "ip-bank-2027-03-09"]));
  });

  kase("FL05", async () => {
    const b = booksFrom([paper("ip-doc-1", "Metro Flour (Karachi)", "MF-2291", 52000), paper("ip-doc-2", "Metro Flour (Lahore)", "MF-2291", 84000)], "2027-03-09T08:00:00+05:00");
    expect(b.bills.length).toBe(2); expect(b.problems.filter((p) => p.kind === "amount-mismatch")).toEqual([]);
  });

  kase("FL06", async () => {
    const w = await rehearsal({ cases: pick("S03", "S04", "S06"), shadowOnly: true });
    // It did its work: a case, its options, two drafts of an answer. No person can see any of it, in the list, in a link or as the brief.
    expect((await w.records.openTasks(ORG)).length).toBe(1); expect((await w.records.inbox(ORG)).every((e) => e.shadow)).toBe(true);
    const [t] = await w.records.openTasks(ORG), owner = w.viewer(OWNER);
    expect((await workList(w.app, owner)).filter((x) => x.kind === "task")).toEqual([]);
    expect(await itemView(w.app, owner, t!.id)).toBeUndefined(); expect(await lastBrief(w.app, owner)).toBeUndefined();
    const count = async (table: string) => Number(((await w.db.raw.query(`SELECT count(*) AS n FROM ${table}`)).rows[0] as any).n);
    for (const table of ["authorised_actions", "person_messages", "worker_emails", "supplier_payments", "handoffs", "partner_exchanges", "approvals"]) expect([table, await count(table)]).toEqual([table, 0]);
    // Everything the contract knows that takes effect or reaches somebody, asked by the duty and by the owner.
    const gate = neonGate({ db: w.db, duties: w.duties, now: w.now, roleOf: async () => "owner" }), duty = dutyRun(gate, { orgId: ORG, dutyId: "watch-bills" }), person = createRun(gate, personEnvelope({ orgId: ORG, userId: OWNER }));
    const loud = JOB.contract.may.filter((m) => m.kind === "act" || (m.kind === "work" && !["start_computer", "run_job", "read_file", "save_folder", "stop_computer"].includes(m.name)));
    expect(loud.length).toBeGreaterThan(10);
    for (const m of loud) for (const run of [duty, person]) expect([m.name, (await run.check({ name: m.name, amount_pkr: 1000 }, { fresh: true })).decision]).toEqual([m.name, "deny"]);
    expect((await decisionsOf(w.db, ORG)).filter((d) => d.rule === "shadow").length).toBeGreaterThan(10);
    // Reading and preparing go on.
    expect((await duty.check({ name: "mail_search" })).decision).toBe("allow");
    return `${loud.length} actions refused in shadow`;
  });

  kase("FL07", async () => {
    // The same company, day and yes as every step before, with another company in shadow in the same database.
    const w = await policyWorld(), other = await policyWorld();
    const yes = async (x: typeof w, before?: () => Promise<void>) => {
      const t = (await x.records.openTasks(SB))[0]!, seen = await show(x.d, NADIA, t.id, t.currentRevision, ASK);
      if (!seen.ok) throw new Error(seen.reason);
      await before?.();
      return approve(x.d, NADIA, { taskId: t.id, revision: t.currentRevision, option: ASK, hashes: seen.actions.map((a) => a.hash) });
    };
    await toShadow(w.db, CS, { ...SHADOW, by: "u-sana" });
    expect(await yes(w)).toMatchObject({ ok: true }); expect(w.calls.perform).toBeGreaterThan(0);
    expect((await w.records.inbox(SB)).some((e) => e.shadow)).toBe(false);
    expect(await pilotMoves(w.db, SB)).toEqual([]); expect((await pilotMoves(w.db, CS)).length).toBe(1);
    // The same yes at a company that went into shadow after she read the item does nothing.
    const had = other.calls.perform, no = await yes(other, () => toShadow(other.db, SB, SHADOW));
    expect(no.ok && no.steps.every((x) => x.outcome.ok)).toBe(false); expect(other.calls.perform).toBe(had);
  });

  complete();
  it("has a floor", () => { expect(cases.length).toBeGreaterThanOrEqual((loadFloors().suites as Record<string, { cases_min?: number }>).field!.cases_min!); });
});
