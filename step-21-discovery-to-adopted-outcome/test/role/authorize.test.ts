// authorize(action, trustedContext) by itself, then through the gate on a real database: every refusal leaves one row.
import { expect, test } from "vitest";
import { authorize, START, type Action, type TrustedContext } from "../../src/contracts/authorize.ts";
import { personEnvelope, systemEnvelope, workerEnvelope } from "../../src/contracts/tenant-envelope.ts";
import { ActionRefused, createRun, decisionsOf, dutyRun, gatedSources, neonGate, refusalText } from "../../src/role/gate.ts";
import { JOB } from "../../src/role/job.ts";
import type { SourcesClient, SourceTool } from "../../src/sources/client.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { memoryGate, memoryRun, ownOf, rungsOf } from "./harness.ts";

const SB = "sunrise-bakery", CS = "crescent-sweets";
const duty = (dutyId = "watch-bills", more: object = {}): TrustedContext => ({ envelope: workerEnvelope({ orgId: SB, dutyId, ...more }), job: JOB, worker: "on", duty: "active", own: ownOf(dutyId), role: null, runs_today: 0, rungs: rungsOf(null), capped: [], stopped: null, pilot: null, pay_switch: null, commerce: null });
const person = (role: string | null): TrustedContext => ({ envelope: personEnvelope({ orgId: SB, userId: "u-1" }), job: JOB, worker: "on", duty: null, own: null, role, runs_today: 0, rungs: rungsOf(null), capped: [], stopped: null, pilot: null, pay_switch: null, commerce: null });
const says = (a: Action, t: TrustedContext) => { const d = authorize(a, t); return d.decision === "allow" ? "allow" : `${d.decision} ${d.rule}`; };
const option = (payday_balance: number, amount_pkr = 84_000): Action => ({ name: "offer-payment-option", amount_pkr, figures: { payday_balance, lowest_balance: payday_balance, payroll: 120_000 } });

test("what isn't in the contract, or is forbidden in it, is refused for everyone", () => {
  for (const t of [duty(), person("owner")]) {
    expect(says({ name: "delete_everything" }, t)).toBe("deny not-in-contract");
    expect(says({ name: "pay" }, t)).toBe("deny never:pay");
    expect(says({ name: "change-own-contract" }, t)).toBe("deny never:change-own-contract");
  }
});
test("the payroll rule, on both sides of the line", () => {
  expect(says(option(120_000), duty())).toBe("allow");
  expect(says(option(119_999), duty())).toBe("deny payroll-first");
  expect(says({ ...option(130_000), figures: { payday_balance: 130_000, payroll: 120_000, lowest_balance: -1 } }, duty())).toBe("deny never-below-zero");
  expect(says({ name: "offer-payment-option", amount_pkr: 84_000 }, duty())).toBe("deny payroll-first"); // unknown figures
});
test("an amount over the limit, or unknown", () => {
  expect(says(option(900_000, 500_000), duty())).toBe("allow");
  expect(says(option(900_000, 500_001), duty())).toBe("deny max-amount");
  expect(says({ name: "send-supplier-reply" }, duty())).toBe("deny max-amount");
});
test("a message to a supplier waits for the owner, whoever asks", () => {
  expect(says({ name: "send-supplier-reply", amount_pkr: 1 }, duty())).toBe("needs_approval approval");
  expect(says({ name: "send-supplier-reply", amount_pkr: 1 }, person("owner"))).toBe("needs_approval approval");
  expect(says({ name: "send-supplier-reply", amount_pkr: 1 }, person("staff"))).toBe("deny who-may-ask");
});
test("a duty acts as the worker, only within its own list, and only while both are on", () => {
  const t = duty();
  expect(says({ name: "mail_search" }, { ...t, envelope: { ...t.envelope, userId: "u-nadia", service: null } })).toBe("deny acts-as-itself");
  expect(says({ name: "run_job" }, t)).toBe("deny duty-list");
  expect(says({ name: "mail_search" }, { ...t, duty: "paused" })).toBe("deny duty-active");
  expect(says({ name: "mail_search" }, { ...t, duty: null })).toBe("deny duty-active");
  expect(says({ name: "mail_search" }, { ...t, worker: "off" })).toBe("deny worker-on");
  expect(says({ name: "mail_search" }, duty("invented-duty"))).toBe("deny duty-in-manifest");
  expect(says({ name: START }, { ...t, runs_today: 499 })).toBe("allow");
  expect(says({ name: START }, { ...t, runs_today: 500 })).toBe("deny runs-per-day");
});
test("another company in the arguments is refused, even for an allowed read", () => {
  expect(says({ name: "documents_read", orgs: [CS] }, duty())).toBe("deny own-company-only");
  expect(says({ name: "documents_read", orgs: [SB] }, duty())).toBe("allow");
});
test("a process never gets more than its own list", () => {
  const inside = duty("prepare-close-workbook", { processId: "close-workbook" });
  expect(says({ name: "run_job" }, inside)).toBe("allow");
  expect(says({ name: "send-supplier-reply", amount_pkr: 1 }, inside)).toBe("deny process-list");
  expect(says({ name: "close-workbook" }, duty())).toBe("deny duty-list");
  expect(says({ name: "dream" }, { ...person(null), envelope: systemEnvelope({ orgId: SB, service: "system:schedule" }) })).toBe("allow");
  expect(says({ name: "dream" }, person("owner"))).toBe("deny who-may-ask");
});
test("people: my own table, and nobody without a role", () => {
  expect(says({ name: "confirm_udhaar" }, person("owner"))).toBe("allow");
  expect(says({ name: "confirm_udhaar" }, person("staff"))).toBe("deny who-may-ask");
  expect(says({ name: "daily_list" }, person(null))).toBe("deny who-may-ask");
});

test("each refusal leaves one row, in this company only, and nobody can change it", async () => {
  const db = await pgliteTenantDb();
  const facts = async () => ({ worker: "on" as const, duty: "active", own: ownOf("watch-bills"), role: null, runs_today: 0, rungs: rungsOf(null), capped: [], stopped: null, pilot: null, pay_switch: null, commerce: null });
  const gate = { ...neonGate({ db, duties: { get: async () => undefined } as never, now: () => "2027-03-03T03:00:00.000Z" }), facts };
  const run = dutyRun(gate, { orgId: SB, dutyId: "watch-bills", eventId: "sb-msg-1" });
  await run.check({ name: "mail_search" });
  await expect(run.must({ name: "pay" })).rejects.toThrow(ActionRefused);
  await run.refuse("pay", "approval", "said again"); // the same refusal isn't written twice
  await run.check({ name: "send-supplier-reply", amount_pkr: 5 });
  const rows = await decisionsOf(db, SB);
  expect(rows.map((r) => [r.action, r.decision, r.rule, r.actor, r.duty, r.eventId, r.contract])).toEqual([
    ["pay", "deny", "never:pay", `worker:${SB}`, "watch-bills", "sb-msg-1", "1.7.0"], ["send-supplier-reply", "needs_approval", "approval", `worker:${SB}`, "watch-bills", "sb-msg-1", "1.7.0"]]);
  expect(await decisionsOf(db, CS)).toEqual([]);
  await expect(db.withTenant(SB, (q) => q("UPDATE action_decisions SET reason = 'fine'"))).rejects.toThrow();
  await expect(db.withTenant(SB, (q) => q("DELETE FROM action_decisions"))).rejects.toThrow();
  await expect(db.withTenant(CS, (q) => q(`INSERT INTO action_decisions SELECT * FROM action_decisions`).then(() => q(`INSERT INTO action_decisions (org_id, id, worker, contract, action, decision, rule, reason, actor, request_id, at) VALUES ('${SB}', 'x', 'w', '1', 'a', 'deny', 'r', 'r', 'a', 'q', now())`)))).rejects.toThrow();
  await db.raw.close();
});
test("facts are read again before an action, and a refusal that can't be written stops the work", async () => {
  let worker: "on" | "off" = "on", asked = 0;
  const gate = { ...memoryGate(), facts: async () => (asked++, { worker, duty: "active", own: ownOf("watch-bills"), role: null, runs_today: 0, rungs: rungsOf(null), capped: [], stopped: null, pilot: null, pay_switch: null, commerce: null }) };
  const run = memoryRun(SB, "watch-bills", gate);
  await run.must({ name: "mail_search" });
  await run.must({ name: "bank_transactions" });
  expect(asked).toBe(1);
  worker = "off";
  expect(await run.check({ name: "mail_search" }, { fresh: true })).toMatchObject({ rule: "worker-on" });
  const deaf = createRun({ ...memoryGate(), record: async () => { throw new Error("no database"); } }, workerEnvelope({ orgId: SB, dutyId: "watch-bills" }));
  await expect(deaf.must({ name: "pay" })).rejects.toThrow("no database");
});
test("a source is never asked for another company, and the model hears why in plain words", async () => {
  const gate = memoryGate();
  let called = 0;
  const s = gatedSources({ call: async (_tool: SourceTool, _args: never) => (called++, []) } as unknown as SourcesClient, memoryRun(SB, "watch-bills", gate));
  await s.call("documents_read", { as_of: "2027-03-03T08:00:00+05:00" });
  const no = await s.call("documents_read", { as_of: "2027-03-03T08:00:00+05:00", company: CS } as never).catch((e) => e);
  expect(called).toBe(1);
  expect(no).toBeInstanceOf(ActionRefused);
  expect(refusalText(no.message)).toBe("Not allowed: that names another company, and I work only for this one. Say so; don't try another way.");
  expect(gate.rows.map((r) => r.rule)).toEqual(["own-company-only"]);
});
