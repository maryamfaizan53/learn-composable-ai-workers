// The `adapter-conformance` suite (step 12). Each case runs on every adapter, with the real model port, the real records and a
// stand-in provider that counts what it is asked.
import { describe, expect, it } from "vitest";
import { loadFloors } from "../../evals/gate.ts";
import { MANIFEST_DATA } from "../../src/role/role.generated.ts";
import { RoleManifest } from "../../src/contracts/role-manifest.ts";
import { NotOnRecord, RunStopped, unfit, type RunRequest, type RuntimePort, type WakeCondition } from "../../src/contracts/runtime-port.ts";
import { workerEnvelope } from "../../src/contracts/tenant-envelope.ts";
import { createDutyRuns, onRecordIn } from "../../src/duties/runs.ts";
import { createNeonWaits } from "../../src/records/ssor/waits.ts";
import { createNeonIntakeLog } from "../../src/intake/log.ts";
import { approve } from "../../src/records/dsor/policy/approve.ts";
import { quiet } from "../../src/results/make.ts";
import { adapterFor } from "../../src/runtime/index.ts";
import { requestOf } from "../../src/runtime/request.ts";
import type { Step } from "../../src/runtime/step.ts";
import type { LocalTool } from "../../src/tools/in-process.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { ASK, NADIA, policyWorld, SB, T } from "../policy/world.ts";
import { runDay } from "../replay/run.ts";
import { standIn } from "../replay/stand-in.ts";
import { ADAPTERS, newFile, settled, type Opened } from "../runtime/adapters.ts";
import { CF, provided } from "../runtime/provider.ts";
import { suite } from "./suite.ts";

const { cases, kase, complete } = suite("adapter-conformance");
/** The case on every adapter, each with its own store. */
const each = (id: string, f: (a: (typeof ADAPTERS)[number], file: string) => Promise<string | void>) => kase(id, async () => {
  const notes: string[] = [];
  for (const a of ADAPTERS) { const n = await f(a, newFile()); notes.push(`${a.name}${n ? `: ${n}` : ""}`); }
  return notes.join("; ");
});
const T0 = Date.parse(T("08:00")), HOUR = 3600_000;
const envelope = workerEnvelope({ orgId: SB, dutyId: "watch-bills", eventId: "sb-1", requestId: "req-1" });
const TASK = { id: "metro-flour-terms", revision: 1 }, RUN = `${SB}/metro-flour-terms`;
const until = (hours: number): WakeCondition => ({ task: TASK, for: ["approval", "event"], until: new Date(T0 + hours * HOUR).toISOString() });
const request = (name: string, limits: Partial<RunRequest["budget"]> = {}, kind: "event" | "approval" = "event"): RunRequest =>
  requestOf({ envelope, event: { kind, id: `watch-bills/mail/${kind}-1`, at: new Date(T0).toISOString() }, task: TASK, adapter: name, limits });
const nothing = async () => ({ value: "done" });
const models = (o: Partial<Parameters<typeof provided>[0]> = {}) => provided({ routes: { "watch-bills": CF }, ...o });
const asked = async (p: RuntimePort<Step>) => (await p.events(RUN)).filter((e) => e.what === "asked");

/** The reference day on one adapter; `lose` gives the restart an empty store. */
async function day(a: (typeof ADAPTERS)[number], lose = false) {
  const db = await pgliteTenantDb(), waits = createNeonWaits(db), h = { onRecord: onRecordIn(waits) };
  let at: Opened = await a.open(newFile(), h);
  const woken: string[] = [], events: { id: string; run: string; how: string }[] = [], onRecordFirst: boolean[] = [];
  const watched = (): RuntimePort<Step> => ({ ...at.port,
    start: (r, w) => { events.push({ id: r.event.id, run: r.runId, how: "start" }); return at.port.start(r, w); },
    wake: async (r, w) => { events.push({ id: r.event.id, run: r.runId, how: "wake" }); const x = await at.port.wake(r, w); woken.push(`${r.runId} from ${x.from}`); return x; },
    sleep: async (id, u) => { onRecordFirst.push(await h.onRecord(id, u)); await at.port.sleep(id, u); await settled(); } });
  const r = await runDay(db, standIn(), { runtime: watched, atRestart: async () => { await at.close(); if (lose) at = await a.open(newFile(), h); } , restart: lose });
  const rows = await createNeonIntakeLog(db).rows(SB), asleep = await at.asleep(), waiting = await waits.asleep(SB);
  await at.close();
  return { r, woken, events, onRecordFirst, rows, asleep, waiting };
}

describe("adapter-conformance suite", () => {
  each("AC01", async (a, file) => {
    const p = await a.open(file), m = models({ usage: { input: 100, output: 20, usd: 0.001 } });
    const r = await p.port.start(request(a.name), async () => { for (let i = 0; i < 3; i++) expect(await m.ask("watch-bills")).toMatchObject({ ok: true }); return { result: quiet("nothing"), value: 1 }; });
    expect(r).toMatchObject({ runId: RUN, value: 1, result: { status: "quiet" }, used: { turns: 3, tokensIn: 300, tokensOut: 60 } });
    const events = await p.port.events(RUN);
    expect(events.map((e) => e.what)).toEqual(["started", "asked", "asked", "asked", "ended"]);
    for (const e of events) expect(e.attributes).toMatchObject({ "bricks.org_id": SB, "bricks.request_id": "req-1", "bricks.adapter": a.name, "bricks.duty_id": "watch-bills", "bricks.case_id": TASK.id, "bricks.event_id": "watch-bills/mail/event-1" });
    // The provider's own bill, the run's sum and the port's log say the same.
    expect(m.received["workers-ai"]).toHaveLength(3);
    expect(events.reduce((s, e) => s + (e.what === "asked" ? e.attributes["bricks.cost_usd"] ?? 0 : 0), 0)).toBeCloseTo(r.used.costUsd, 9);
    expect(m.log.rows.reduce((s, x) => s + x.tokensIn, 0)).toBe(300);
    await p.close();
    return "3 turns, 300 and 60 tokens on all three counts";
  });
  each("AC02", async (a, file) => {
    const p = await a.open(file), m = models();
    const stopped = await p.port.start(request(a.name, { turns: 2 }), async () => { for (let i = 0; i < 5; i++) await m.ask("watch-bills"); return { value: 0 }; }).catch((e) => e);
    expect(stopped).toBeInstanceOf(RunStopped);
    expect(stopped).toMatchObject({ by: "turns" });
    expect(m.received["workers-ai"]).toHaveLength(2);
    expect((await p.port.events(RUN)).at(-1)).toMatchObject({ what: "stopped", detail: "turns" });
    await p.close();
  });
  each("AC03", async (a, file) => {
    const p = await a.open(file), dear = models({ usage: { input: 100, output: 20, usd: 0.04 } });
    const money = await p.port.start(request(a.name, { usd: 0.05 }), async () => { for (let i = 0; i < 5; i++) await dear.ask("watch-bills"); return { value: 0 }; }).catch((e) => e);
    expect(money).toMatchObject({ name: "RunStopped", by: "usd" });
    expect(dear.received["workers-ai"]).toHaveLength(2);
    const slow = models({ say: { "workers-ai": async () => { await new Promise((r) => setTimeout(r, 1500)); return { text: '{"ok":true}' }; } } });
    const time = await p.port.start(request(a.name, { seconds: 0.3 }), async () => { for (let i = 0; i < 5; i++) await slow.ask("watch-bills"); return { value: 0 }; }).catch((e) => e);
    expect(time).toMatchObject({ name: "RunStopped", by: "seconds" });
    expect(slow.received["workers-ai"]).toHaveLength(1);
    await p.close();
  });
  each("AC04", async (a, file) => {
    const p = await a.open(file, { onRecord: async (_r, u) => u.task.revision === 2 });
    await expect(p.port.sleep(RUN, until(24))).rejects.toBeInstanceOf(NotOnRecord);
    expect(await p.asleep()).toEqual([]);
    await p.close();
  });
  each("AC05", async (a, file) => {
    const clock = { t: T0 }, p = await a.open(file, { onRecord: async () => true, now: () => clock.t });
    await p.port.sleep(RUN, until(72));
    await settled();
    expect(p.idle()).toBe(true);
    clock.t += 24 * HOUR;
    expect(p.idle()).toBe(true);
    expect(await p.port.wake(request(a.name, {}, "approval"), nothing)).toMatchObject({ value: "done", from: "session" });
    expect(await p.asleep()).toEqual([]);
    expect((await p.port.events(RUN)).map((e) => e.what)).toEqual(["slept", "woken", "ended"]);
    await p.close();
  });
  each("AC06", async (a, file) => {
    const first = await a.open(file, { onRecord: async () => true });
    await first.port.sleep(RUN, until(72));
    await settled();
    await first.close();
    const second = await a.open(newFile()), m = models(); // another store: the session is gone
    const r = await second.port.wake(request(a.name, {}, "approval"), async () => ({ value: (await m.ask("watch-bills")).ok }));
    expect(r).toMatchObject({ value: true, from: "record" });
    await second.close();
  });
  each("AC07", async (a, file) => {
    const p = await a.open(file, { onRecord: async () => true }), m = models();
    await p.port.sleep(RUN, until(72));
    await settled();
    await p.port.cancel(RUN, "she closed it");
    await settled();
    expect(await p.asleep()).toEqual([]);
    const cut = await p.port.start(request(a.name), async () => { await m.ask("watch-bills"); await p.port.cancel(RUN, "she closed it"); await m.ask("watch-bills"); return { value: 0 }; }).catch((e) => e);
    expect(cut).toMatchObject({ name: "RunStopped", by: "cancelled" });
    expect(m.received["workers-ai"]).toHaveLength(1);
    await p.close();
  });
  each("AC08", async (a, file) => {
    const p = await a.open(file), manifest = RoleManifest.parse(MANIFEST_DATA);
    expect(unfit({ adapter: a.name, needs: manifest.runtime.needs }, p.port)).toEqual([]);
    const less = { ...p.port, capabilities: p.port.capabilities.filter((c) => c !== "acts-between-model-calls") };
    expect(() => adapterFor({ runtime: { adapter: a.name, needs: manifest.runtime.needs } } as never, {}, { [a.name]: () => less })).toThrow(/can't do what the manifest needs: acts-between-model-calls/);
    expect(() => adapterFor({ runtime: { adapter: "no-such", needs: [] } } as never)).toThrow(/no adapter/);
    await expect(p.port.start(request("another"), nothing)).rejects.toThrow(/not /);
    await p.close();
  });
  each("AC09", async (a, file) => {
    const p = await a.open(file), given: unknown[] = [];
    const tool = (name: string, o: Partial<LocalTool> = {}): LocalTool => ({ name, title: name, description: `${name} does it`, inputSchema: { type: "object", properties: { q: { type: "string" }, key: { type: "string" } }, required: ["q", "key"] }, outputSchema: {}, annotations: { readOnlyHint: true } as never, execute: async (x) => { given.push(x); return { text: "ok" } as never; }, ...o });
    const m = models(), port = m.port, run = await p.port.start(request(a.name), async (step) => ({ value: await step.agent({ instructions: "i", input: "hello", tools: [tool("one", { stableKey: "key" }), tool("two")], models: port.modelsFor({ companyId: SB, duty: "watch-bills" }), model: CF, requestId: "q-1" }) }));
    expect(run.value.stoppedBy).toBe("answered");
    const said = (JSON.parse(m.received["workers-ai"][0]!) as [unknown, { toolsAdded?: { name: string; parameters: { properties: object; required?: string[] } }[]; tools?: never[] }[]])[1], tools = said.flatMap((x) => x.toolsAdded ?? []);
    expect(tools.map((t) => t.name)).toEqual(["one", "two"]);
    expect(Object.keys(tools[0]!.parameters.properties)).toEqual(["q"]);
    expect(tools[0]!.parameters.required).toEqual(["q"]);
    await p.close();
    return `${tools.length} of 2 tools, and nothing else`;
  });
  each("AC10", async (a, file) => {
    const p = await a.open(file);
    await expect(p.port.start(request(a.name), async () => ({ result: { status: "approved" }, value: 1 }))).rejects.toThrow();
    await p.close();
  });
  each("AC11", async (a) => {
    const d = await day(a);
    expect(d.r.log.notifications).toHaveLength(2);
    expect(d.onRecordFirst.length).toBeGreaterThan(0);
    expect(d.onRecordFirst.every(Boolean)).toBe(true); // the record knew first, each time
    const oven = d.events.find((e) => e.id.includes("oven"))!;
    expect(oven).toMatchObject({ run: RUN, how: "wake" });
    expect(d.woken).toContain(`${RUN} from session`);
    expect(d.r.log.tasks.filter((t) => t.id === TASK.id)).toHaveLength(1);
    const known = new Set(d.rows.map((x) => x.key));
    expect(d.events.filter((e) => !known.has(e.id))).toEqual([]); // every wake is in the intake log, under its own ID
    expect(d.asleep.sort()).toEqual(d.waiting.map((w) => w.runId).sort());
    return `${d.events.length} wakes, all from intake; ${d.onRecordFirst.length} sleeps, all on record first`;
  });
  each("AC12", async (a) => {
    const d = await day(a, true);
    expect(d.r.restart).toMatchObject({ reloaded: [TASK.id], modelCalls: 0, notifications: 0 });
    expect(d.r.log.notifications).toHaveLength(2);
    expect(d.events.find((e) => e.id.includes("oven"))).toMatchObject({ run: RUN, how: "wake" });
    expect(d.woken[0]).toBe(`${RUN} from record`);
    return "killed at 08:15, woken at 08:30 from the record, 2 alerts in the day";
  });
  each("AC13", async (a) => {
    const w = await policyWorld({ until: "07:45" }), p = await a.open(newFile(), { onRecord: onRecordIn(createNeonWaits(w.db)) }), m = models();
    const runs = createDutyRuns({ runtime: p.port, waits: createNeonWaits(w.db), records: w.records, now: () => new Date(w.clock.t).toISOString() });
    const billsFor = (t: string) => ({ ...w.intake.billsFor(t), interrupt: undefined, propose: async () => { for (let i = 0; i < 25; i++) await m.ask("watch-bills"); return { ok: true as const, value: { options: [] } }; } });
    await w.publish(SB, T("07:45"), T("08:10"));
    await w.queue.drain({ ...w.intake, billsFor: billsFor as never, runs }, Date.parse(T("08:10")));
    expect(m.received["workers-ai"]).toHaveLength(20); // the duty's own number, and not one more
    const told = (await w.records.inbox(SB)).filter((e) => e.kind === "stopped");
    expect(told).toHaveLength(1);
    expect(told[0]!.text).toMatch(/I stopped working on this/);
    expect(await w.records.openTasks(SB)).toEqual([]);
    expect(w.queue.dlq).toEqual([]);
    await p.close();
    return "20 model calls, one line in her inbox, no task";
  });
  each("AC14", async (a) => {
    const w = await policyWorld(), waits = createNeonWaits(w.db), p = await a.open(newFile(), { onRecord: onRecordIn(waits) });
    const runs = createDutyRuns({ runtime: p.port, waits, records: w.records, now: () => new Date(w.clock.t).toISOString() }), d = { ...w.d, runs };
    await runs.settle(SB, T("08:45"));
    await settled();
    const [task] = await w.records.openTasks(SB), shown = await (await import("../../src/records/dsor/policy/approve.ts")).show(d, NADIA, task!.id, task!.currentRevision, ASK);
    if (!shown.ok) throw new Error(shown.reason);
    const yes = { taskId: task!.id, revision: task!.currentRevision, option: ASK, hashes: shown.actions.map((x) => x.hash) };
    expect(await approve(d, NADIA, { ...yes, hashes: ["0".repeat(64)] })).toMatchObject({ ok: false });
    expect((await waits.asleep(SB)).map((x) => x.taskId)).toEqual([task!.id]); // a no leaves it waiting
    expect(await approve(d, NADIA, yes)).toMatchObject({ ok: true });
    expect(await waits.asleep(SB)).toEqual([]);
    expect(await p.asleep()).toEqual([]);
    expect((await p.port.events(`${SB}/${task!.id}`)).filter((e) => e.what === "woken").length).toBe(2);
    expect(await asked(p.port)).toEqual([]); // her yes costs no model call
    await p.close();
  });
  each("AC15", async (a) => {
    const w = await policyWorld(), waits = createNeonWaits(w.db), p = await a.open(newFile(), { onRecord: onRecordIn(waits) }), later = "2027-03-20T09:00:00+05:00";
    const runs = createDutyRuns({ runtime: p.port, waits, records: w.records, now: () => later });
    await runs.settle(SB, T("08:45"));
    expect(await runs.due(SB, T("09:00"))).toEqual([]);
    expect(await runs.due(SB, later)).toHaveLength(1);
    await runs.settle(SB, later);
    expect(await runs.due(SB, later)).toEqual([]);
    expect((await w.records.inbox(SB)).filter((e) => e.actionKey.startsWith("wait-over:"))).toHaveLength(1);
    expect(w.calls.perform).toBe(0);
    await p.close();
  });
  each("AC16", async (a, file) => {
    const p = await a.open(file), r = request(a.name);
    await expect(p.port.start({ ...r, runId: "crescent-sweets/metro-flour-terms" }, nothing)).rejects.toThrow(/company/);
    await expect(p.port.wake({ ...r, envelope: { ...r.envelope, orgId: "crescent-sweets" } }, nothing)).rejects.toThrow();
    await p.close();
  });
  complete();
  it("has the cases the floors ask for", () => expect(cases.length).toBeGreaterThanOrEqual(loadFloors().suites["adapter-conformance"].cases_min));
});
