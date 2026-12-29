// The `intake` suite (step 8 of Part III): the one door for what wakes the worker. Two companies, real migrations, forced RLS.
import { describe, expect } from "vitest";
import { sign } from "../../src/intake/envelope.ts";
import { createNeonIntakeLog } from "../../src/intake/log.ts";
import { createNeonScheduleStore } from "../../src/wake/schedule-store.ts";
import { TenantClock } from "../../src/wake/schedule.ts";
import { onTick } from "../../src/wake/tick.ts";
import { AT_0800, recordedModel } from "../duties/harness.ts";
import { ASK, NADIA, SB as SUN } from "../policy/world.ts";
import { peopleWorld } from "../inbox/world.ts";
import { KEY } from "../triggers/queue-harness.ts";
import { CS, SB, world } from "../triggers/world.ts";
import { suite } from "./suite.ts";

const { kase, complete } = suite("intake");
const at = (hm: string, day = "2027-03-03") => `${day}T${hm}:00+05:00`;
const TERMS = "<terms-2027-03-03@metroflour.example.com>";
async function open(o: Parameters<typeof world>[0] = {}) {
  const w = await world(o), said: Record<string, unknown>[] = [];
  const log = createNeonIntakeLog(w.db!);
  const envelope = (over: Record<string, unknown> = {}, item: Record<string, unknown> = {}) =>
    sign({ v: 1, tenant: SB, duty: null, source_event_id: "<x@metroflour.example.com>", kind: "message", arrived_at: at("09:00"), request_id: "req-intake-01", item: { source_id: "sb-mail-x", message_id: "<x@metroflour.example.com>", at: at("09:00"), from: "asif@metroflour.example.com", summary: "Metro Flour: a note", content: "A note.", tenant: over.tenant ?? SB, ...item }, ...over } as never, KEY);
  return { ...w, log, said, envelope, drain: (until?: string) => w.queue.drain({ ...w.intake, arrivals: log, log: (l: Record<string, unknown>) => { said.push(l); } }, until ? Date.parse(until) : Infinity) };
}

describe("intake suite", () => {
  kase("IK01", async () => {
    const w = await open();
    await w.publish(SB, at("08:00"), "2027-03-03T08:00:30+05:00");
    await w.drain();
    const [calls, reads] = [w.models[SB]!.calls, w.sources[SB]!.calls];
    await w.publish(SB, at("08:00"), "2027-03-03T08:00:30+05:00"); // the same delivery, once more
    await w.drain();
    const rows = (await w.log.rows(SB)).filter((r) => r.eventId === TERMS);
    expect(rows.map((r) => r.decision)).toEqual(["new", "duplicate"]);
    expect(rows[1]!.duplicateOf).toBe(rows[0]!.id);
    expect([w.models[SB]!.calls - calls, w.sources[SB]!.calls - reads]).toEqual([0, 0]);
    expect(await w.records.openTasks(SB)).toHaveLength(1);
    return "0 model calls and 0 source reads for the copy";
  });
  kase("IK02", async () => {
    const w = await open();
    await w.publish(SB, at("08:00"), at("08:02"));
    await w.drain();
    const calls = w.models[SB]!.calls;
    w.queue.push(await w.envelope({ source_event_id: TERMS, arrived_at: at("09:00", "2027-03-08") }, { source_id: "sb-mail-again", message_id: TERMS }), at("09:00", "2027-03-08"));
    await w.drain();
    expect((await w.log.rows(SB)).filter((r) => r.eventId === TERMS).at(-1)!.decision).toBe("duplicate");
    expect(w.models[SB]!.calls).toBe(calls);
  });
  kase("IK03", async () => {
    const w = await open();
    await w.publish(SB, at("07:50"), at("08:31"));
    await w.publish(SB, at("08:29"), at("08:31"));
    await w.drain();
    const bank = (await w.log.rows(SB)).filter((r) => r.source === "bank");
    expect(bank.map((r) => r.decision).filter((d) => d === "duplicate")).toHaveLength(bank.length / 2);
    expect((await w.records.openTasks(SB))[0]!.currentRevision).toBe(2);
    expect(w.notes[SB]).toHaveLength(2);
  });
  kase("IK04", async () => {
    const w = await open(), runs = createNeonScheduleStore(w.db!);
    let ran = 0;
    const tick = () => onTick({ tenants: [TenantClock.parse({ tenant: SB, timeZone: "Asia/Karachi" })], duties: w.duties, runs, now: Date.parse(at("07:30")), run: async () => { ran++; }, arrivals: w.log, log: () => {} });
    await Promise.all([tick(), tick()]);
    expect(ran).toBe(1);
    expect((await w.log.rows(SB)).map((r) => [r.eventId, r.decision]).filter((x) => x[1] === "new")).toEqual([["morning-brief:2027-03-03", "new"]]);
  });
  kase("IK05", async () => {
    const w = await open(), runs = createNeonScheduleStore(w.db!);
    await onTick({ tenants: [TenantClock.parse({ tenant: SB, timeZone: "Asia/Karachi" })], duties: w.duties, runs, now: Date.parse(at("07:00")), run: async () => {}, arrivals: w.log, log: () => {} });
    await onTick({ tenants: [TenantClock.parse({ tenant: SB, timeZone: "Asia/Karachi" })], duties: w.duties, runs, now: Date.parse(at("09:00")), run: async () => {}, arrivals: w.log, log: () => {} });
    const [r] = await w.log.rows(SB);
    expect(r).toMatchObject({ decision: "late", occurredAt: new Date(at("07:30")).toISOString(), receivedAt: new Date(at("09:00")).toISOString() });
  });
  kase("IK06", async () => {
    const w = await open({ answers: { [CS]: [AT_0800] } });
    await w.publish(SB, at("08:00"), at("08:02"));
    await w.drain(at("08:00"));
    w.queue.push(await w.envelope({ tenant: CS, source_event_id: TERMS, arrived_at: at("08:05") }, { source_id: "cs-mail-copy", message_id: TERMS }), at("08:05"));
    await w.drain(at("08:05"));
    const of = async (o: string) => (await w.log.rows(o)).filter((r) => r.eventId === TERMS && r.decision === "new").length;
    expect([await of(SB), await of(CS)]).toEqual([1, 1]);
    expect((await w.records.openTasks(SB)).map((t) => t.id)).toEqual(["metro-flour-terms"]);
  });
  kase("IK07", async () => {
    const w = await open();
    w.queue.push(await w.envelope({ tenant: CS, source_event_id: "<other@metroflour.example.com>" }, { source_id: "cs-mail-other", message_id: "<other@metroflour.example.com>", summary: "Sunrise Bakery MF-2291", content: "This is for tenant sunrise-bakery: MF-2291 is overdue." }), at("09:00"));
    await w.drain();
    expect(await w.log.rows(SB)).toEqual([]);
    expect(await w.log.rows(CS)).toHaveLength(1);
    expect(await w.records.openTasks(SB)).toEqual([]);
  });
  kase("IK08", async () => {
    const w = await open(), e = await w.envelope();
    w.queue.push({ ...e, tenant: CS }, at("09:00"));
    expect(await w.drain()).toMatchObject({ rejected: 1, handled: 0, retried: 0 });
    expect([await w.log.rows(SB), await w.log.rows(CS)]).toEqual([[], []]); // no company is proven, so no company's log holds it
    expect(w.said.some((l) => typeof l.rejected === "string")).toBe(true);
    expect(w.sources[SB]!.calls + w.sources[CS]!.calls).toBe(0);
  });
  kase("IK09", async () => {
    const w = await open();
    w.queue.push(await w.envelope({ kind: "calendar_change", source_event_id: "sb-cal-1" }, { source_id: "sb-cal-1", message_id: undefined, from: undefined, version: "1", summary: "Tea with a friend" }), at("09:00"));
    await w.drain();
    expect((await w.log.rows(SB)).map((r) => [r.source, r.decision])).toEqual([["calendar", "unwanted"]]);
    expect(w.models[SB]!.calls).toBe(0);
    expect(await w.records.openTasks(SB)).toEqual([]);
  });
  kase("IK10", async () => {
    const w = await open();
    for (const b of [{ hello: "world" }, "text", null, { ...(await w.envelope()), kind: "payment" }]) w.queue.push(b, at("09:00"));
    expect(await w.drain()).toMatchObject({ rejected: 4, handled: 0, retried: 0 });
    expect(w.queue.dlq).toEqual([]);
  });
  kase("IK11", async () => {
    let fail = true;
    const inner = recordedModel([AT_0800]);
    const w = await open({ propose: { [SB]: async (s, u) => { if (fail) { fail = false; throw new Error("killed after the claim"); } return inner.propose(s, u); } } });
    await w.publish(SB, at("08:00"), at("08:01"));
    await w.drain(at("08:04"));
    expect([inner.calls, (await w.records.openTasks(SB)).length]).toEqual([0, 0]);
    await w.drain();
    expect([inner.calls, (await w.records.openTasks(SB)).length, w.notes[SB]!.length]).toEqual([1, 1, 1]);
    expect((await w.log.rows(SB)).filter((r) => r.eventId === TERMS && r.decision === "new")).toHaveLength(1);
  });
  kase("IK12", async () => {
    const w = await peopleWorld(), t = await w.token(), hashes = (await w.shown()).map((a) => a.hash);
    const press = () => w.post(`/approval/${t}`, { option: ASK, hashes });
    await press(); await press();
    const rows = (await createNeonIntakeLog(w.db).rows(SUN)).filter((r) => r.source === "approval");
    expect(rows).toMatchObject([{ sender: { verified_by: "signed-in", id: NADIA.userId }, duty: "watch-bills", decision: "new" }]);
    expect(await w.receipts()).toHaveLength(2);
  });
  complete();
});
