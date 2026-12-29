// Two workers of one company in one simulated day: the bills worker with its own events queue (test/triggers/world.ts), the close
// worker from its own bundle, the real migrations with forced row-level security, and one queue to each with retries and a
// dead-letter queue. No model, no key, no network.
import type { Handoff, Message, Work } from "../../src/contracts/handoff.ts";
import type { Trace } from "../../src/contracts/trace.ts";
import { stillLeft, tellClose } from "../../src/duties/close-changes.ts";
import type { HandoffDeps } from "../../src/handoff/deps.ts";
import { handOff } from "../../src/handoff/send.ts";
import { takeBatch, takeDead, type QueueMessage, type TakeDeps } from "../../src/handoff/take.ts";
import { runWait } from "../../src/handoff/wait.ts";
import { createNeonMeter } from "../../src/identity/spending.ts";
import { createNeonIntakeLog } from "../../src/intake/log.ts";
import { createTracer } from "../../src/observability/tracer.ts";
import { createNeonHandoffs, saveCompanyWorker } from "../../src/records/ssor/handoffs.ts";
import { createNeonResults } from "../../src/results/store.ts";
import { dutyRun, neonGate, type Run } from "../../src/role/gate.ts";
import { CS, SB, world } from "../triggers/world.ts";
import { closeHalf } from "./bundle.ts";

export { CS, SB };
export const at = (hm: string, day = "2027-03-03") => `${day}T${hm}:00+05:00`;
type Pending = { id: string; body: unknown; at: number; attempts: number };
type Line = { pending: Pending[]; dead: Pending[]; sent: number };

let half: ReturnType<typeof closeHalf> | undefined;
export async function handoffWorld(o: { closeWorker?: "on" | "off" | "none"; /** Which runtime the close worker runs on; the bills worker's is ADAPTER's. */ close?: "pi-durable" | "claude-managed-agents" } = {}) {
  const w = await world(), db = w.db!, close = await (half ??= closeHalf()), now = () => new Date(w.clock.t).toISOString();
  const record = createNeonHandoffs(db), meter = createNeonMeter(db, { now: () => w.clock.t }), traces: Trace[] = [];
  const lines: Record<string, Line> = { "close-worker": { pending: [], dead: [], sent: 0 }, "ledger-desk-worker": { pending: [], dead: [], sent: 0 } };
  let seq = 0;
  const queues = Object.fromEntries(Object.entries(lines).map(([to, l]) => [to, { send: async (m: Message) => { l.sent++; l.pending.push({ id: `h${++seq}`, body: structuredClone(m), at: w.clock.t, attempts: 0 }); } }]));
  const q = (t: string, v?: unknown[]) => db.raw.query(t, v as any[]) as any;
  if (o.closeWorker !== "none") await saveCompanyWorker(q, SB, "close-worker", o.closeWorker ?? "on");
  await saveCompanyWorker(q, CS, "close-worker", "on");
  for (const [orgId, userId] of [[SB, "nadia"], [CS, "u-farah"]] as const) await close.seed(db, { orgId, userId, role: "owner" }, at("07:00", "2027-03-02"));
  const tracer = (make: typeof createTracer, version: string, manifest: string) => make({ version, manifest, kind: "eval", now: () => w.clock.t, onEnd: (t) => traces.push(t) } as Parameters<typeof createTracer>[0]);
  const waits: Handoff[] = [], base = { db, record, records: w.records, meter, queues, now };
  const billsTrace = tracer(createTracer, "bills", "ledger-desk-worker/1.12.0");
  const sender: HandoffDeps = { ...base, trace: billsTrace, watch: async (h) => { waits.push(h); } };
  const gate = neonGate({ db, duties: w.duties, now });
  const serves = (org: string) => org === SB || org === CS;
  const mine: TakeDeps = { ...sender, serves, gate, runs: w.intake.runs!, arrivals: createNeonIntakeLog(db), results: createNeonResults(db), again: stillLeft(w.records) };
  const second = o.close === "claude-managed-agents" ? close.secondRuntime({ db, now }) : undefined;
  const theirs = close.closeSide({ ...base, trace: tracer(close.createTracer as typeof createTracer, "close", "close-worker/1.1.0") } as never, { serves, ...(second ? { runtime: second.runtime as never } : {}) }) as TakeDeps;
  const run = (over: { orgId?: string; eventId?: string } = {}): Run => dutyRun(gate, { orgId: over.orgId ?? SB, dutyId: "watch-bills", eventId: over.eventId ?? "test-event", requestId: crypto.randomUUID() });
  const bills = w.intake.billsFor;
  const intake = { ...w.intake, trace: billsTrace, billsFor: (t: string) => { const d = bills(t); return { ...d, leftRun: tellClose(sender, d.run!) }; } };
  const log: Record<string, unknown>[] = [];
  /** Hands out one message, as Cloudflare Queues does: five more tries, then the dead-letter queue. */
  async function deliver(to: string, m: Pending, take: (ms: QueueMessage[]) => Promise<void>): Promise<void> {
    let end = "";
    await take([{ id: m.id, body: structuredClone(m.body), attempts: m.attempts + 1, ack: () => { end = "ack"; }, retry: (x) => { end = "retry"; const next = { ...m, attempts: m.attempts + 1, at: w.clock.t + (x?.delaySeconds ?? 0) * 1000 }; (next.attempts > 5 ? lines[to]!.dead : lines[to]!.pending).push(next); } }]);
    if (!end) throw new Error("a message was neither acked nor retried");
  }
  const consumer: Record<string, (ms: QueueMessage[]) => Promise<void>> = { "close-worker": (ms) => close.takeBatch(ms, theirs as never, (l) => log.push(l)), "ledger-desk-worker": (ms) => takeBatch(ms, mine, (l) => log.push(l)) };
  return {
    ...w, db, record, meter, lines, traces, close, theirs, mine, sender, run, waits, log, consumer, second, now,
    until: (t: string) => { w.clock.t = Math.max(w.clock.t, Date.parse(t)); },
    /** The bakery's own events, up to a time. The handoffs stay on their queues. */
    day: async (until: string) => { await w.queue.drain({ ...intake, clock: w.clock } as never, Date.parse(until)); w.clock.t = Math.max(w.clock.t, Date.parse(until)); },
    /** Everything on the handoff queues, in order, up to a time. `without`: a worker that is down takes nothing. */
    async handoffs(o: { until?: string; without?: string } = {}): Promise<void> {
      const end = o.until ? Date.parse(o.until) : w.clock.t + 3_600_000;
      for (;;) {
        const next = Object.entries(lines).filter(([to]) => to !== o.without).flatMap(([to, l]) => l.pending.map((m) => ({ to, m }))).sort((a, b) => a.m.at - b.m.at)[0];
        if (!next || next.m.at > end) return;
        lines[next.to]!.pending.splice(lines[next.to]!.pending.indexOf(next.m), 1);
        w.clock.t = Math.max(w.clock.t, next.m.at);
        await deliver(next.to, next.m, consumer[next.to]!);
      }
    },
    async deadLetters(to: string, alerts: Record<string, unknown>[] = []) {
      for (const m of lines[to]!.dead.splice(0)) await takeDead([{ id: m.id, body: m.body, attempts: 1, ack() {}, retry() { throw new Error("a dead letter was put back"); } }], mine, (l) => alerts.push(l));
      return alerts;
    },
    send: (work: Work, taskId: string, x?: Parameters<typeof handOff>[4]) => { const r = run(); return billsTrace.run({ org: SB, wake: "queue", dutyId: "watch-bills" } as never, () => handOff(sender, r, taskId, work, x)); },
    task: async (org = SB) => (await w.records.openTasks(org)).find((t) => JSON.stringify(t.latest).includes("MF-2291") || org !== SB)!,
    /** The wait's Workflow, with its timeout run out or its event in time. */
    wait: (h: Handoff, how: "timeout" | "event") => runWait({ do: async (_n: string, a: unknown, b?: unknown) => ((b ?? a) as () => Promise<unknown>)(), waitForEvent: async () => { if (how === "timeout") { w.clock.t = Math.max(w.clock.t, Date.parse(h.deadline)); throw new Error("timed out"); } return {}; }, sleep: async () => {} } as never, sender, { orgId: h.envelope.orgId, id: h.id, deadline: h.deadline }),
    items: (org = SB) => record.closeItems(org, "2027-02"),
    warnings: async (org = SB) => (await w.records.inbox(org)).filter((e) => e.actionKey.startsWith("handoff:")),
    sql: async (t: string, v?: unknown[]) => (await q(t, v)).rows as Record<string, any>[],
  };
}
