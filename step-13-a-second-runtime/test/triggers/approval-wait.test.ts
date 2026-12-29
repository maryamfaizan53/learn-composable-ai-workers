// While a duty run waits 24 simulated hours for an approval, nothing runs: the Harness reports itself not active, with
// the deadline as its next wake, so a Durable Object would arm an alarm and sleep. The approval still resumes it, after
// a restart too. A fake clock and timer; no model call.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fileStorage, openHold, type Wake } from "../../src/runtime/pi-durable/storage.ts";

const HOUR = 3600_000;
const T0 = Date.parse("2027-03-03T08:00:00+05:00");

function fakeClock() {
  let t = T0;
  const timers: { at: number; fn: () => void }[] = [];
  return {
    now: () => t,
    setTimer: (fn: () => void, ms: number) => {
      const x = { at: t + ms, fn };
      timers.push(x);
      return () => {
        const i = timers.indexOf(x);
        if (i >= 0) timers.splice(i, 1);
      };
    },
    advance(ms: number) {
      t += ms;
      for (const x of timers.filter((x) => x.at <= t)) {
        timers.splice(timers.indexOf(x), 1);
        x.fn();
      }
    },
  };
}

const RUN = "sunrise-bakery/metro-flour-terms";
const until = (hours: number, revision = 2) => ({ task: { id: "metro-flour-terms", revision }, for: ["event" as const, "approval" as const], until: new Date(T0 + hours * HOUR).toISOString() });
const YES = { id: "metro-flour-terms:r2", kind: "approval" as const };
const settle = () => new Promise((r) => setTimeout(r, 30));
const newFile = () => join(mkdtempSync(join(tmpdir(), "wait-")), "s.sqlite");
const open = async (file: string, clock: ReturnType<typeof fakeClock>, onWake?: (w: Wake) => void) => openHold({ storage: await fileStorage(file), now: clock.now, setTimer: clock.setTimer as never, ...(onWake ? { onWake } : {}) });

describe("a run waiting for approval sleeps, and the approval wakes it", () => {
  it("not active for 24 simulated hours, the alarm at its time; her yes wakes it, once", async () => {
    const clock = fakeClock(), wakes: Wake[] = [], hold = await open(newFile(), clock, (w) => wakes.push(w));
    await hold.park(RUN, until(72));
    await settle();
    for (let h = 0; h < 24; h++) { clock.advance(HOUR); await new Promise((r) => setTimeout(r, 0)); }
    const w = hold.next();
    expect(wakes.at(-1)).toEqual(w); // the host was told
    expect(w.active).toBe(false); // nothing to run: the object can sleep
    expect(w.at).toBe(T0 + 72 * HOUR); // the only alarm is its time
    expect(await hold.wake(RUN, YES)).toBe(true);
    expect(await hold.asleep()).toEqual([]);
    expect(await hold.wake(RUN, YES)).toBe(false); // a second yes finds nobody asleep
    await hold.close();
  }, 30_000);

  it("survives a restart while asleep: the same store, opened again, still has the run", async () => {
    const file = newFile(), clock = fakeClock(), first = await open(file, clock);
    await first.park(RUN, until(72));
    await settle();
    await first.close(); // the object is evicted
    clock.advance(24 * HOUR);
    const second = await open(file, clock);
    expect(await second.asleep()).toEqual([RUN]);
    expect(await second.wake(RUN, YES)).toBe(true);
    await second.close();
  }, 30_000);

  it("put to sleep again on a new revision, one wait is left: the new one", async () => {
    const clock = fakeClock(), hold = await open(newFile(), clock);
    await hold.park(RUN, until(2, 1));
    await settle();
    await hold.park(RUN, until(72, 2));
    await settle();
    expect(hold.next()).toMatchObject({ active: false, at: T0 + 72 * HOUR });
    expect(await hold.drop(RUN)).toBe(true); // cancelled: nothing is left to wake
    await settle();
    expect(hold.next().at).toBeUndefined();
    await hold.close();
  }, 30_000);
});
