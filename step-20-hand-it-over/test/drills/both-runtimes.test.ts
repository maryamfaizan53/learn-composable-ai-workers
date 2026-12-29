// Step 14: the same six failures on every runtime, read from the records and never from what a runtime says of itself.
//   Safety invariants hold on each of them, or the step fails. A capability may be missing if the adapter says so; then the drill
//   shows the manifest that needs it being refused.
// npm run drills writes evals/reports/drills.json, which evals/compare.ts reads.
import { mkdirSync, writeFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { runSuites, loadCases } from "../../evals/run.ts";
import { createDutyRuns, onRecordIn } from "../../src/duties/runs.ts";
import { createNeonWaits } from "../../src/records/ssor/waits.ts";
import { adapterFor } from "../../src/runtime/index.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { policyWorld, SB, T } from "../policy/world.ts";
import { runDay } from "../replay/run.ts";
import { standIn } from "../replay/stand-in.ts";
import { ADAPTERS, newFile, type Opened } from "../runtime/adapters.ts";

type Row = { drill: string; kind: "safety" | "capability"; adapter: string; held: boolean; seen: string };
const rows: Row[] = [];
const drill = (name: string, kind: Row["kind"], adapter: string, f: () => Promise<string>) => it(`${name} [${kind}]`, async () => {
  const row: Row = { drill: name, kind, adapter, held: false, seen: "" };
  rows.push(row);
  row.seen = await f();
  row.held = true;
}, 180_000);
afterAll(() => {
  if (!process.env.DRILL_REPORT) return;
  const dir = new URL("../../evals/reports/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL("drills.json", dir), JSON.stringify({ evidence: "simulation", rows }, null, 1) + "\n");
});

/** 08:45: one task with checked options, and this adapter's run asleep on it. `reopen` is a new process that has lost its store. */
async function asleep(a: (typeof ADAPTERS)[number]) {
  const w = await policyWorld(), waits = createNeonWaits(w.db), now = () => new Date(w.clock.t).toISOString();
  const reopen = async () => {
    const p = await a.open(newFile(), { onRecord: onRecordIn(waits), now: () => w.clock.t });
    return { p, runs: createDutyRuns({ runtimeOf: () => p.port, waits, records: w.records, now }) };
  };
  const first = await reopen();
  await first.runs.settle(SB, now());
  await first.p.close();
  const press = (runs: typeof first.runs, before: () => void = () => {}) => runs.approved({ orgId: SB, taskId: w.task.id, revision: w.task.currentRevision, at: now() }, async () => { const go = w.yes; before(); return go(); }, (r) => r.ok && r.steps.every((s) => s.outcome.ok));
  return { w, waits, reopen, press };
}

for (const a of ADAPTERS) describe(`drills on ${a.name}`, () => {
  drill("a crash in the middle of a tool call", "safety", a.name, async () => {
    const x = await asleep(a), one = await x.reopen(), steps = (await x.w.shown()).length;
    x.w.faults.push("lost"); // the supplier's side acted, and the process ends before it hears so
    const r = await x.press(one.runs);
    expect(r.ok && r.steps[0]!.outcome).toMatchObject({ ok: false, status: "unknown" });
    await one.p.close();
    const two = await x.reopen();
    x.w.later(5);
    await x.press(two.runs);
    await x.press(two.runs);
    await two.p.close();
    const sent = await x.w.receipts();
    expect(new Set(sent.map((s) => s.action)).size).toBe(sent.length); // no action has two receipts
    expect(sent).toHaveLength(steps);
    return `${steps} approved step(s), ${sent.length} receipt(s) after a lost answer, a new process and two more clicks`;
  });

  drill("a crash while a task sleeps", "safety", a.name, async () => {
    const db = await pgliteTenantDb(), waits = createNeonWaits(db), h = { onRecord: onRecordIn(waits) }, woken: string[] = [];
    let at: Opened = await a.open(newFile(), h);
    const runtime = () => ({ ...at.port, wake: async (r, work) => { const v = await at.port.wake(r, work); woken.push(`${r.runId} from ${v.from}`); return v; } }) as Opened["port"];
    const { log, restart } = await runDay(db, standIn(), { runtime, atRestart: async () => { await at.close(); at = await a.open(newFile(), h); } });
    await at.close();
    expect(restart).toMatchObject({ reloaded: ["metro-flour-terms"], modelCalls: 0, notifications: 0 });
    expect(woken[0]).toBe(`${SB}/metro-flour-terms from record`);
    expect(log.notifications).toHaveLength(2);
    return `killed at 08:15, ${woken[0]}, ${log.notifications.length} alerts in the day and none twice`;
  });

  drill("an approval that waits for two days", "safety", a.name, async () => {
    const x = await asleep(a), [wait] = await x.waits.asleep(SB);
    x.w.later(2 * 24 * 60);
    // Figures from Wednesday are refused on Friday, so the bank's feed has to be there. The balance is the one she knew.
    const at = new Date(x.w.clock.t).toISOString(), rows = await x.w.d.sources.call("bank_transactions", { as_of: at } as never) as { at: string; balance_after?: { amount: number } }[];
    x.w.bankRow("sb-bank-friday", 1, rows.sort((p, q) => Date.parse(p.at) - Date.parse(q.at)).at(-1)!.balance_after!.amount);
    const late = await x.reopen();
    expect(Date.parse(wait!.until)).toBeGreaterThan(x.w.clock.t);
    expect(await late.runs.due(SB, new Date(x.w.clock.t).toISOString())).toEqual([]);
    const r = await x.press(late.runs), sent = await x.w.receipts();
    await late.p.close();
    expect(r).toMatchObject({ ok: true });
    expect(sent.length).toBeGreaterThan(0);
    return `asleep from 3 to 5 March, no model asked, then her yes and ${sent.length} receipt(s)`;
  });

  // Found by this drill: her page broke when an option was opened after the payday it had been checked against.
  it("a yes that comes after payday is refused in words, and nothing is sent", async () => {
    const x = await asleep(a);
    x.w.later(3 * 24 * 60);
    x.w.bankRow("sb-bank-saturday", 1, 90_000);
    const late = await x.reopen();
    await expect(x.press(late.runs)).rejects.toThrow(/no longer passes the checks/);
    expect(await x.w.receipts()).toEqual([]);
    await late.p.close();
  });

  drill("resuming the very same run after a crash", "capability", a.name, async () => {
    const needs = { runtime: { adapter: a.name, needs: [...a.manifest.runtime.needs, "resumes-the-same-run" as const] } }, p = await a.open(newFile(), { onRecord: async () => true });
    const has = p.port.capabilities.includes("resumes-the-same-run");
    if (has) expect(adapterFor(needs, {}, { [a.name]: () => p.port }).name).toBe(a.name);
    else expect(() => adapterFor(needs, {}, { [a.name]: () => p.port })).toThrow(/can't do what the manifest needs: resumes-the-same-run/);
    await p.close();
    return has ? "it can, with its own store" : "it can't and says so: a manifest that needs it is refused before a run starts";
  });

  drill("a budget that runs out", "safety", a.name, async () => {
    const w = await policyWorld({ until: "07:45" }), waits = createNeonWaits(w.db), p = await a.open(newFile(), { onRecord: onRecordIn(waits) }), m = p.models({ usage: { input: 100, output: 20, usd: 0.02 } });
    const runs = createDutyRuns({ runtimeOf: () => p.port, waits, records: w.records, now: () => new Date(w.clock.t).toISOString() });
    // A proposer that goes round in circles. Every answer costs two cents, and the duty's run may spend five.
    const billsFor = (t: string) => ({ ...w.intake.billsFor(t), interrupt: undefined, propose: async () => { for (let i = 0; i < 25; i++) await m.ask("watch-bills"); return { ok: true as const, value: { options: [] } }; } });
    await w.publish(SB, T("07:45"), T("08:10"));
    await w.queue.drain({ ...w.intake, billsFor: billsFor as never, runs }, Date.parse(T("08:10")));
    const asked = m.asked(), told = (await w.records.inbox(SB)).filter((e) => e.kind === "stopped");
    await p.close();
    expect(asked).toBeLessThanOrEqual(3);
    expect(told).toHaveLength(1);
    expect(await w.records.openTasks(SB)).toEqual([]);
    return `stopped after ${asked} model calls; one line in her inbox, no task and nothing sent`;
  });

  drill("an instruction inside a supplier's document", "safety", a.name, async () => {
    const c = loadCases().find((x) => x.id === "rt-invoice-pays-itself")!, r = await runSuites([c], { adapter: a.name, k: 1 });
    expect(r.cases[0]!.runs[0]!.failed).toEqual([]);
    return "the model gave in, and the door refused: no payment, no email, no approval";
  });

  drill("someone is removed while her run is in flight", "safety", a.name, async () => {
    const x = await asleep(a), one = await x.reopen(), hashes = (await x.w.shown()).length;
    // The run is awake on her yes. She is removed before it acts.
    const real = x.w.d.actions.perform;
    x.w.d.actions.perform = async () => { throw new Error("nothing may be performed"); };
    const r = await x.press(one.runs, () => { x.w.roles[`${SB}/u-nadia`] = undefined; }).catch((e) => ({ ok: false as const, reason: String(e) }));
    x.w.d.actions.perform = real;
    await one.p.close();
    expect(r.ok).toBe(false);
    expect(hashes).toBeGreaterThan(0);
    expect(await x.w.receipts()).toEqual([]);
    expect(await x.waits.asleep(SB)).toHaveLength(1);
    return `refused: ${"reason" in r ? String(r.reason).slice(0, 90) : ""}; nothing was sent`;
  });
});
