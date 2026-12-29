// Step 8: an owner's approval is an event like any other. Her own rule: one entry point, approvals included.
import { describe, expect, it } from "vitest";
import { WorkerEvent } from "../../src/contracts/event.ts";
import { takeApproval, type Approval } from "../../src/intake/approval.ts";
import { createMemoryIntakeLog } from "../../src/intake/log.ts";

const A: Approval = { orgId: "sunrise-bakery", userId: "u-nadia", dutyId: "watch-bills", id: "task-1:2:ask", type: "approve", at: "2027-03-03T03:10:00.000Z" };

describe("an approval goes through event intake", () => {
  it("is written down with who signed in, then its own code runs", async () => {
    const log = createMemoryIntakeLog();
    let rowsWhenRun = 0;
    expect(await takeApproval(log, A, { run: async () => { rowsWhenRun = (await log.rows(A.orgId)).length; return "done"; }, ok: () => true })).toBe("done");
    expect(rowsWhenRun).toBe(1);
    expect((await log.rows(A.orgId))[0]).toMatchObject({ source: "approval", sender: { verified_by: "signed-in", id: "u-nadia" }, duty: "watch-bills", decision: "new" });
  });
  it("runs nothing for a link that was used, and the log says it was a copy", async () => {
    const log = createMemoryIntakeLog();
    let runs = 0, used = false;
    const press = () => takeApproval(log, A, { claim: async () => (used ? false : (used = true)), run: async () => ++runs, ok: () => true });
    expect([await press(), await press(), runs]).toEqual([1, undefined, 1]);
    expect((await log.rows(A.orgId)).map((r) => r.decision)).toEqual(["new", "duplicate"]);
  });
  it("being an event approves nothing: the policy's no is a refusal in the log", async () => {
    const log = createMemoryIntakeLog();
    await takeApproval(log, A, { run: async () => ({ ok: false }), ok: (x) => x.ok });
    expect((await log.rows(A.orgId))[0]!.decision).toBe("refused");
  });
  it("no other source can call itself an approval", () => {
    const e = { version: 1, orgId: A.orgId, source: "approval", sender: { verified_by: "channel-signature", id: "923001234567" }, eventId: "x", type: "approve", dutyId: "watch-bills", occurredAt: A.at, receivedAt: A.at, late: false, payload: {} };
    expect(WorkerEvent.safeParse(e).success).toBe(false);
    expect(WorkerEvent.safeParse({ ...e, sender: { verified_by: "signed-in", id: "u-nadia" } }).success).toBe(true);
    expect(WorkerEvent.safeParse({ ...e, source: "whatsapp", sender: { verified_by: "signed-in", id: "u-nadia" } }).success).toBe(false);
  });
});
