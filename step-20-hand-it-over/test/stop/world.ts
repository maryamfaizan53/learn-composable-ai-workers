// A person at the page /stop, for the tests of step 20: signed in, one click at a time.
import { NAMES, handleStop } from "../../src/stop/web.ts";
import { MAIN_WORKER } from "../../src/stop/switch.ts";
import type { Records } from "../../src/records/ssor/business.ts";
import { createNeonIntakeLog } from "../../src/intake/log.ts";
import { principalOf } from "../../src/identity/principals.ts";
import { createTracer } from "../../src/observability/tracer.ts";
import type { Trace } from "../../src/contracts/trace.ts";
import { createNeonResults } from "../../src/results/store.ts";
import { releasedSlots, runReleased } from "../../src/stop/released.ts";
import { onTick } from "../../src/wake/tick.ts";
import { createNeonScheduleStore } from "../../src/wake/schedule-store.ts";
import { TenantClock } from "../../src/wake/schedule.ts";
import { SB, T } from "../policy/world.ts";
import type { World } from "../triggers/world.ts";
import type { TenantDb } from "../../src/records/db/types.ts";

const DAY = "2027-03-03";
export type Person = { companyId: string; userId: string; role: string };
export function stopPage(w: { db?: TenantDb; records: Records; clock: { t: number } }, closeBrowser?: (org: string) => Promise<unknown>) {
  const d = { db: w.db!, records: w.records, now: () => new Date(w.clock.t).toISOString(), ...(closeBrowser ? { closeBrowser } : {}) }, url = "https://worker.example.com/stop";
  const me = (p: Person) => ({ orgId: p.companyId, userId: p.userId, role: p.role });
  return {
    get: (p: Person) => handleStop(new Request(url), d, me(p)),
    async click(p: Person, to: string, more: Record<string, string> = {}, origin = "https://worker.example.com") {
      const r = await handleStop(new Request(url, { method: "POST", headers: { origin }, body: new URLSearchParams({ worker: MAIN_WORKER, to, reason: "a test", ...more }) }), d, me(p));
      return { status: r.status, text: await r.text() };
    },
  };
}

/** The deployed worker's own wiring of intake and the tick, over the simulated world. */
export function wake(w: World) {
  const db = w.db!, traces: Trace[] = [], ran: string[] = [], now = () => new Date(w.clock.t).toISOString();
  const trace = createTracer({ version: "stop", manifest: "ledger-desk-worker/1.12.0", kind: "eval", now: () => w.clock.t, onEnd: (t) => traces.push(t) });
  const intake = { ...w.intake, arrivals: createNeonIntakeLog(db), results: createNeonResults(db), trace, now, principalOf: (t: string) => principalOf(db, t) };
  return {
    intake, traces, ran,
    drain: (hm: string) => w.queue.drain({ ...intake, clock: w.clock } as never, Date.parse(T(hm))),
    tick: async (hm: string, org = SB, day = DAY) => {
      w.clock.t = Math.max(w.clock.t, Date.parse(T(hm, day)));
      await onTick({ tenants: [TenantClock.parse({ tenant: org, timeZone: "Asia/Karachi" })], duties: w.duties, runs: createNeonScheduleStore(db), now: Date.parse(T(hm, day)), trace, results: intake.results, arrivals: intake.arrivals, released: (t) => releasedSlots(db, t), log: () => {}, run: async (r) => { ran.push(`${r.tenant}/${r.duty}`); } });
    },
    again: (org = SB) => runReleased(intake as never, { book: new Map() } as never, db, org),
    models: (org = SB) => w.models[org]!.calls,
  };
}
export { NAMES };
