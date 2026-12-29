// Step 13: the runtime does the work, not only the answers. The option Nadia approves is acted on inside a run of each adapter:
// the run waits, its process ends, another one takes her yes, and the supplier gets one email. The books are the real database.
import { describe, expect, it } from "vitest";
import { createDutyRuns, onRecordIn } from "../../src/duties/runs.ts";
import { createNeonDoorLog } from "../../src/records/dsor/log.ts";
import { createNeonWaits } from "../../src/records/ssor/waits.ts";
import { authorize } from "../../src/records/dsor/policy/authorize.ts";
import { policyWorld, SB } from "../policy/world.ts";
import { ADAPTERS, newFile } from "../runtime/adapters.ts";

/** The morning up to 08:45 has made one task with its checked options. This adapter's run waits for her on it. */
async function waiting(a: (typeof ADAPTERS)[number]) {
  const w = await policyWorld(), waits = createNeonWaits(w.db), now = () => new Date(w.clock.t).toISOString(), woken: string[] = [];
  const open = async (file = newFile()) => {
    const p = await a.open(file, { onRecord: onRecordIn(waits), now: () => w.clock.t });
    const runtime = { ...p.port, wake: async (r, work) => { const x = await p.port.wake(r, work); woken.push(`${r.event.kind}: ${r.runId} from ${x.from}`); return x; } } as typeof p.port;
    return { p, runs: createDutyRuns({ runtimeOf: () => runtime, waits, records: w.records, now }) };
  };
  const first = await open();
  await first.runs.settle(SB, now());
  const [wait] = await waits.asleep(SB);
  expect(wait).toMatchObject({ taskId: w.task.id, revision: w.task.currentRevision, adapter: a.name });
  await first.p.close(); // the process ends here, and its store with it
  const lines = async (kind: string) => (await createNeonDoorLog(w.db).lines(SB)).filter((l) => l.kind === kind);
  const yes = (runs: typeof first.runs) => runs.approved({ orgId: SB, taskId: w.task.id, revision: w.task.currentRevision, at: now() }, () => w.yes(), (r) => r.ok && r.steps.every((s) => s.outcome.ok));
  return { w, waits, open, yes, woken, lines };
}

for (const a of ADAPTERS) describe(`acting on ${a.name}`, () => {
  it("her yes wakes the run after its process ended, every step asks the policy first, and a second yes does nothing", async () => {
    const x = await waiting(a), next = await x.open(), steps = (await x.w.shown()).length;
    expect(await x.yes(next.runs)).toMatchObject({ ok: true });
    expect(x.woken).toEqual([`approval: ${SB}/${x.w.task.id} from record`]);
    expect(await x.w.receipts()).toHaveLength(steps);
    expect((await x.lines("decision")).map((l) => l.status)).toEqual(Array(steps).fill("allowed"));
    expect(await x.waits.asleep(SB)).toEqual([]); // it waits for nothing now
    await x.yes(next.runs);
    expect(await x.w.receipts()).toHaveLength(steps);
    await next.p.close();
  });

  it("the process ends after her yes and before the email: the next one sends it, once", async () => {
    const x = await waiting(a), crashed = await x.open(), steps = (await x.w.shown()).length;
    await crashed.runs.approved({ orgId: SB, taskId: x.w.task.id, revision: x.w.task.currentRevision, at: new Date(x.w.clock.t).toISOString() }, async () => { await x.w.approvedOnly(); throw new Error("killed"); }, () => false).catch(() => {});
    await crashed.p.close();
    expect(await x.w.receipts()).toEqual([]);
    expect(await x.waits.asleep(SB)).toHaveLength(1); // still on the record
    const next = await x.open();
    x.w.later(5);
    expect(await x.yes(next.runs)).toMatchObject({ ok: true });
    await x.yes(next.runs);
    expect(await x.w.receipts()).toHaveLength(steps);
    await next.p.close();
  });

  it("what the Role Contract never allows is refused inside its run too, and nothing leaves", async () => {
    const x = await waiting(a), next = await x.open();
    for (const action of ["pay", "message-supplier-on-whatsapp"]) {
      const r = await next.runs.approved({ orgId: SB, taskId: x.w.task.id, revision: x.w.task.currentRevision, at: new Date(x.w.clock.t).toISOString() }, () => authorize(x.w.d, x.w.request({ action, params: {} })), (y) => y.ok);
      expect(r).toMatchObject({ ok: false, status: "denied" });
    }
    expect(x.w.calls.perform).toBe(0);
    expect(await x.w.receipts()).toEqual([]);
    expect(await x.waits.asleep(SB)).toHaveLength(1);
    await next.p.close();
  });
});
