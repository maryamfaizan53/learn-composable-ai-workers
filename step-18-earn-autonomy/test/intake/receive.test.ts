// Step 8 of Part III: the door every event comes through, and the order it keeps.
import { describe, expect, it } from "vitest";
import { intakeKey, WorkerEvent } from "../../src/contracts/event.ts";
import { createMemoryIntakeLog } from "../../src/intake/log.ts";
import { NotAnEvent, receive } from "../../src/intake/receive.ts";
import { slotEvent, slotId } from "../../src/wake/tick.ts";

const SUN = "sunrise-bakery";
const event = (o: Partial<WorkerEvent> = {}): WorkerEvent => ({
  version: 1, orgId: SUN, source: "mail", sender: { verified_by: "signed-envelope", id: "accounts@metroflour.example" }, eventId: "msg-1", type: "email", dutyId: "watch-bills",
  occurredAt: "2027-03-03T03:00:00.000Z", receivedAt: "2027-03-03T03:00:05.000Z", late: false, payload: { summary: "x" }, ...o,
});
function ledger() {
  const seen = new Set<string>(), order: string[] = [], log = createMemoryIntakeLog();
  const arrived = log.arrived; log.arrived = async (e) => { order.push("written"); return arrived(e); };
  const go = (e: unknown) => receive({ log }, e, {
    claim: async (x) => { order.push("claimed"); const k = `${x.orgId}|${intakeKey(x)}`; if (seen.has(k)) return "duplicate"; seen.add(k); return "new"; },
    wake: async () => { order.push("woken"); return { value: 1 }; },
  });
  return { go, order, log };
}

describe("one door for everything that wakes the worker", () => {
  it("writes the delivery down, claims its key, and only then wakes", async () => {
    const l = ledger(); await l.go(event());
    expect(l.order).toEqual(["written", "claimed", "woken"]);
  });
  it("a copy wakes nothing, and is written down as a copy of the first", async () => {
    const l = ledger(); await l.go(event()); const r = await l.go(event({ receivedAt: "2027-03-03T03:01:00.000Z" }));
    expect(r).toEqual({ claimed: "duplicate", decision: "duplicate" });
    expect(l.order.filter((x) => x === "woken")).toHaveLength(1);
    const rows = await l.log.rows(SUN);
    expect(rows.map((x) => x.decision)).toEqual(["new", "duplicate"]);
    expect(rows[1]!.duplicateOf).toBe(rows[0]!.id);
  });
  it("the same ID at two companies, or for two duties, is two events", async () => {
    const l = ledger(); await l.go(event()); await l.go(event({ orgId: "crescent-sweets" })); await l.go(event({ dutyId: "watch-bank" }));
    expect(l.order.filter((x) => x === "woken")).toHaveLength(3);
    expect(await l.log.rows("crescent-sweets")).toHaveLength(1);
  });
  it("refuses what isn't an event, before writing or waking", async () => {
    const l = ledger();
    for (const bad of [{ ...event(), sender: undefined }, { ...event(), orgId: "" }, { ...event(), version: 2 }, { ...event(), company: "x" }, event({ source: "schedule" }), event({ sender: { verified_by: "scheduler", id: "x" } })])
      await expect(l.go(bad)).rejects.toThrow(NotAnEvent);
    expect(l.order).toEqual([]);
  });
  it("a slot has one ID however often its schedule fires, and says when it is late", () => {
    const clock = { tenant: SUN, timeZone: "Asia/Karachi" } as Parameters<typeof slotEvent>[0], due = Date.parse("2027-03-03T02:30:00Z");
    expect(slotId("morning-brief", due, "Asia/Karachi")).toBe("morning-brief:2027-03-03");
    expect(slotEvent(clock, "morning-brief", { tick: due, missed: 0 }, due + 60_000).late).toBe(false);
    const late = slotEvent(clock, "morning-brief", { tick: due, missed: 0 }, due + 45 * 60_000);
    expect(late).toMatchObject({ late: true, eventId: "morning-brief:2027-03-03" });
    expect(WorkerEvent.parse(late)).toEqual(late);
  });
});
