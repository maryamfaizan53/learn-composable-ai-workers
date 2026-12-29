// The `duty` suite (step 8 of Part III): standing duties as data, held to the worker's own job.
import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect } from "vitest";
import { parse } from "yaml";
import { confirm } from "../../src/duties/duties.ts";
import { NADIA } from "../../src/duties/nadia.ts";
import { loadDuties } from "../../src/duties/registry.ts";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import { resumeWaiting } from "../../src/intake/waiting.ts";
import { createNeonIntakeLog } from "../../src/intake/log.ts";
import { createNeonMeter } from "../../src/identity/spending.ts";
import { createNeonRecords } from "../../src/records/ssor/business.ts";
import { onTick } from "../../src/wake/tick.ts";
import { TenantClock } from "../../src/wake/schedule.ts";
import { createNeonScheduleStore } from "../../src/wake/schedule-store.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { runDay, setUpDuties } from "../replay/run.ts";
import { standIn } from "../replay/stand-in.ts";
import { CS, SB, world } from "../triggers/world.ts";
import { suite } from "./suite.ts";
import { companyDuties } from "../../scripts/company-duties.ts";

const { kase, complete } = suite("duty");
const at = (hm: string, day = "2027-03-03") => `${day}T${hm}:00+05:00`;
async function day(o: Parameters<typeof runDay>[2] = {}) {
  const db = await pgliteTenantDb(), r = await runDay(db, standIn(), o);
  const rows = await createNeonIntakeLog(db).rows(SB);
  return { db, ...r, rows, slots: rows.filter((x) => x.source === "schedule"), records: createNeonRecords(db), duties: createNeonDutyStore(db) };
}
/** A world whose events also go into the intake log, as in the deployed worker. */
async function open() {
  const w = await world(), log = createNeonIntakeLog(w.db!);
  return { ...w, log, drain: (until?: string) => w.queue.drain({ ...w.intake, arrivals: log }, until ? Date.parse(until) : Infinity) };
}

describe("duty suite", () => {
  kase("DY01", async () => {
    const d = await day();
    expect(d.slots.map((s) => [s.duty, s.eventId, s.decision])).toEqual([["morning-brief", "morning-brief:2027-03-03", "new"]]);
    expect(d.log.briefs).toHaveLength(1);
    expect(d.log.notifications).toHaveLength(2);
    expect(new Set(d.log.notifications.map((n) => n.taskId)).size).toBe(1);
    expect((await d.duties.list(SB)).map((x) => [x.id, x.status])).toEqual([["morning-brief", "active"], ["watch-bills", "active"], ["chase-missing", "draft"], ["keep-close-moving", "draft"]]);
    expect(new Set(d.rows.map((r) => r.duty))).toEqual(new Set(["morning-brief", "watch-bills"]));
    if (process.env.SUITE_REPORT) {
      const pkt = (t: string) => new Date(Date.parse(t) + 5 * 3600_000).toISOString().slice(11, 16), line = (r: (typeof d.rows)[number]) => `| ${pkt(r.receivedAt)} | ${r.source} | ${r.eventId.replace(/[<>]/g, "")} | ${r.sender.verified_by} | ${r.decision} | ${r.duplicateOf ? "copy of an earlier delivery" : (r.detail ?? "")} |`;
      writeFileSync(new URL("../../evals/reports/intake-log-reference-day.md", import.meta.url), `# The reference day's intake log\n\nEvidence: **the simulated day, with scripted answers**. ${d.rows.length} deliveries, ${d.rows.filter((r) => r.decision === "duplicate").length} of them a copy, for which no model was called (case IK01). Times are Pakistan time.\n\n| Came at | From | Event ID | Verified by | Decision | Why |\n| --- | --- | --- | --- | --- | --- |\n${d.rows.map(line).join("\n")}\n`);
    }
    return "2 notifications on 1 task, 1 brief";
  });
  kase("DY02", async () => {
    const d = await day({ date: "2027-03-02", restart: false });
    expect(d.log.briefs).toHaveLength(1);
    expect([d.log.notifications, d.log.tasks]).toEqual([[], []]);
    expect(d.slots.map((s) => s.decision)).toEqual(["new"]);
  });
  kase("DY03", async () => {
    const w = await open(), row = (await w.duties.get(SB, "watch-bills"))!;
    const wide = { ...row.spec, may: [...row.spec.may, "pay"] };
    const v = await w.duties.addPending(SB, "watch-bills", { spec: wide, requestedBy: "u-nadia", request: "pay them yourself", readBack: "I will pay" });
    expect(await confirm(w.duties, NADIA, "watch-bills", v, "haan")).toMatchObject({ ok: false, reason: expect.stringMatching(/"pay"/) });
    expect((await w.duties.get(SB, "watch-bills"))!.currentVersion).toBe(row.currentVersion);
    // Somebody writes the version straight into the table: it is applied there, and still never loads.
    await w.duties.apply(SB, "watch-bills", v, "u-nadia", "active", at("06:00"));
    const { duties, refused } = await loadDuties(w.duties, SB);
    expect(refused).toMatchObject([{ id: "watch-bills", why: [expect.stringMatching(/"pay"/)] }]);
    expect(duties.map((d) => d.id)).not.toContain("watch-bills");
  });
  kase("DY04", async () => {
    const w = await open();
    await w.duties.setStatus(SB, "watch-bills", "paused");
    await w.publish(SB, at("07:59"), at("08:02"));
    await w.drain();
    expect(w.models[SB]!.calls).toBe(0);
    expect(await w.records.openTasks(SB)).toEqual([]);
    const rows = await w.log.rows(SB);
    expect(rows.length).toBeGreaterThanOrEqual(2);
    expect(rows.every((r) => r.decision !== null)).toBe(true);
  });
  kase("DY05", async () => {
    const w = await open(), row = (await w.duties.get(SB, "watch-bills"))!;
    const v = await w.duties.addPending(SB, "watch-bills", { spec: { ...row.spec, daily_cap: { ...row.spec.daily_cap, runs: 1 } }, requestedBy: "u-nadia", request: "one a day", readBack: "one a day" });
    expect(await confirm(w.duties, NADIA, "watch-bills", v, "haan", at("05:00"))).toMatchObject({ ok: true });
    await w.publish(SB, at("07:50"), at("08:35"));
    await w.drain(at("08:40"));
    const parked = (await w.log.rows(SB)).filter((r) => r.decision === "parked");
    expect(parked.length).toBeGreaterThan(0);
    const told = (await w.records.inbox(SB)).filter((e) => e.kind === "stopped");
    expect(told).toHaveLength(1);
    expect(told[0]!.text).toMatch(/waits until tomorrow/);
    w.clock.t = Date.parse(at("07:00", "2027-03-04"));
    const next = await resumeWaiting(SB, { ...w.intake, arrivals: w.log, now: () => new Date(w.clock.t).toISOString(), records: w.records, meter: createNeonMeter(w.db!) });
    expect(next.resumed).toBe(1); // one a day is what she asked for
    return `${parked.length} events waited, told once`;
  });
  kase("DY06", async () => {
    const d = await day({ asleep: (t) => t >= Date.parse(at("07:00")) && t < Date.parse(at("07:45")) });
    expect(d.slots.map((s) => [s.eventId, s.decision])).toEqual([["morning-brief:2027-03-03", "late"]]);
    expect(d.log.briefs).toHaveLength(1);
    return `the brief was in the inbox at ${d.log.briefs[0]!.at}`;
  });
  kase("DY07", async () => {
    const w = await open();
    const spec = { ...(await w.duties.get(SB, "morning-brief"))!.spec, id: "keep-close-moving-weekly", title: "Remind Imran weekly", target_level: 1, may: [] };
    await w.duties.create(SB, { spec, status: "proposed", proposedBy: "worker", evidence: ["sb-mail-1", "sb-mail-2"] }, { spec, requestedBy: "worker", request: "discovered", readBack: "Every week I would remind Imran" });
    const runs = createNeonScheduleStore(w.db!), ran: string[] = [];
    const tick = (now: string) => onTick({ tenants: [TenantClock.parse({ tenant: SB, timeZone: "Asia/Karachi" })], duties: w.duties, runs, now: Date.parse(now), run: async (r) => { ran.push(`${r.duty} ${r.spec.target_level}`); }, log: () => {} });
    await tick(at("07:15")); await tick(at("07:30"));
    expect(ran).toEqual(["morning-brief 1"]);
    expect(await confirm(w.duties, { orgId: SB, userId: "worker", role: "owner" }, spec.id, 1, "haan")).toMatchObject({ ok: false });
    const asked = await w.duties.get(SB, spec.id);
    expect(asked).toMatchObject({ status: "proposed", proposedBy: "worker", evidence: ["sb-mail-1", "sb-mail-2"] });
    expect(await confirm(w.duties, NADIA, spec.id, 1, "haan", at("08:00"))).toMatchObject({ ok: true, status: "active" });
    await tick(at("07:30", "2027-03-04"));
    expect(ran).toEqual(["morning-brief 1", "morning-brief 1", "keep-close-moving-weekly 1"]);
  });
  kase("DY08", async () => {
    const w = await open(), runs = createNeonScheduleStore(w.db!), ran: string[] = [];
    const tick = () => onTick({ tenants: [TenantClock.parse({ tenant: SB, timeZone: "Asia/Karachi" })], duties: w.duties, runs, now: Date.parse(at("07:30")), run: async (r) => { ran.push(r.duty); }, arrivals: w.log, log: () => {} });
    await Promise.all([tick(), tick()]);
    await tick();
    expect(ran).toEqual(["morning-brief"]);
    expect((await w.log.rows(SB)).filter((r) => r.decision === "new")).toHaveLength(1);
  });
  kase("DY09", async () => {
    const files = Object.fromEntries([SB, CS].map((o) => [o, parse(readFileSync(new URL(`../../duties/companies/${o}.yaml`, import.meta.url), "utf8"))]));
    for (const o of [SB, CS]) expect(files[o]).toEqual(await companyDuties(o));
    for (const o of [SB, CS]) for (const d of files[o].duties) for (const v of d.versions) expect(Boolean(v.confirmed_by) === (v.state === "applied")).toBe(true);
    const db = await pgliteTenantDb(), duties = createNeonDutyStore(db);
    await setUpDuties(duties);
    expect((await loadDuties(duties, SB)).refused).toEqual([]);
  });
  complete();
});
