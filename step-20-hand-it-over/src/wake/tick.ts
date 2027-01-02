// Step 6: one Cron wake. For every tenant and every active scheduled duty: the run it owes, claimed once, run once with
// the duty's budget (a catch-up gets one budget, never one per missed tick). The tenant comes from the worker's own
// list of companies, never from the Cron or a request.
import { alertTime } from "../duties/alert-time.ts";
import { loadDuties } from "../duties/registry.ts";
import type { DutyStore } from "../duties/store.ts";
import type { DutySpec } from "../contracts/duty.ts";
import type { WorkerEvent } from "../contracts/event.ts";
import type { IntakeLog } from "../intake/log.ts";
import { receive } from "../intake/receive.ts";
import { due, local, type TenantClock } from "./schedule.ts";
import { dutyEvent } from "../observability/watch.ts";
import { failed, gravest, quiet, sealed, type RoleResult, type Tell } from "../results/make.ts";
import type { ResultStore } from "../results/store.ts";
import type { Tracer } from "../observability/tracer.ts";
import type { ScheduleStore } from "./schedule-store.ts";

export type RunDuty = (r: { tenant: string; duty: string; spec: DutySpec; tick: number; missed: number; budget: DutySpec["budget"]; now: number; /** Step 5 of Part III: what the run ends in. Said by none: it was quiet. */ result: Tell }) => Promise<void>;

/** A slot's own ID: the duty and the day it was due. The same slot has the same ID however often a schedule fires. */
export const slotId = (duty: string, tick: number, timeZone: string) => `${duty}:${local(tick, timeZone).date}`;
const LATE_MS = 15 * 60_000;
export const slotEvent = (c: TenantClock, duty: string, x: { tick: number; missed: number }, now: number): WorkerEvent => ({
  version: 1, orgId: c.tenant, source: "schedule", sender: { verified_by: "scheduler", id: "the worker's own schedule" }, eventId: slotId(duty, x.tick, c.timeZone), type: "due-slot", dutyId: duty,
  occurredAt: new Date(x.tick).toISOString(), receivedAt: new Date(now).toISOString(), late: x.missed > 0 || now - x.tick >= LATE_MS, payload: { missed: x.missed },
});

export async function onTick(d: { tenants: TenantClock[]; duties: DutyStore; runs: ScheduleStore; run: RunDuty; now: number; /** Step 3 of Part III. */ trace?: Tracer; /** Step 20: slots a stop held and a person released. Each is run once, by its duty's own rules. */ released?(tenant: string): Promise<{ duty: string; tick: number }[]>; /** Step 8 of Part III: a due slot is an event like any other. */ arrivals?: IntakeLog; results?: ResultStore; log?: (l: Record<string, unknown>) => void }): Promise<{ ran: { tenant: string; duty: string; tick: string; missed: number }[] }> {
  const ran: { tenant: string; duty: string; tick: string; missed: number }[] = [];
  const door = d.arrivals ? { log: d.arrivals } : {};
  const log = d.log ?? ((l: Record<string, unknown>) => console.log(JSON.stringify(l)));
  for (const clock of d.tenants) {
    try {
      const lost = await d.runs.lost(clock.tenant, d.now);
      const lastWake = await d.runs.lastWake(clock.tenant);
      const freed = (await d.released?.(clock.tenant)) ?? [];
      const { duties, refused } = await loadDuties(d.duties, clock.tenant);
      for (const x of refused) log({ at: "tick", tenant: clock.tenant, duty: x.id, refused: x.why });
      for (const duty of duties) {
        const lastTick = await d.runs.lastTick(clock.tenant, duty.id);
        const fresh = due(duty, clock, { lastTick, lastWake }, d.now);
        const first = fresh && (await d.runs.claim(clock.tenant, duty.id, fresh.tick, fresh.missed, d.now));
        // Two wakes at once for one slot: the second is a copy, written down as one, and starts nothing.
        if (fresh && !first) await receive(door, slotEvent(clock, duty.id, fresh, d.now), { claim: async () => "duplicate", wake: async () => ({ value: undefined }) });
        let owed = first ? fresh : undefined;
        // Step 12: a run whose worker died. The latest one is done again, unless a newer tick is owed or she has paused it.
        for (const l of lost.filter((x) => x.duty === duty.id)) {
          log({ at: "tick", tenant: clock.tenant, duty: duty.id, lost: new Date(l.tick).toISOString(), attempt: l.attempt, again: l.again });
          if (!l.again) continue;
          if (!fresh && l.tick === lastTick && duty.status === "active") owed = { duty: duty.id, tick: l.tick, missed: l.missed };
          else await d.runs.end(clock.tenant, duty.id, l.tick, d.now);
        }
        const again = owed || duty.status !== "active" ? undefined : freed.find((x) => x.duty === duty.id);
        if (again) owed = { ...again, missed: 0 };
        if (!owed) continue;
        let held = false;
        try {
          let said: RoleResult | undefined;
          const keep = async (r: RoleResult) => {
            const x = sealed(r);
            d.trace?.note({ "bricks.result.status": x.status, "bricks.result.code": "code" in x ? x.code : undefined });
            await d.results?.save(clock.tenant, { duty: duty.id, wake: "schedule", eventId: dutyEvent(duty.id, owed.tick), caseId: null, result: x }, new Date(d.now).toISOString()).catch((e) => log({ at: "result", tenant: clock.tenant, saved: false, error: e instanceof Error ? e.name : "error" }));
          };
          const run = async () => {
            try {
              await d.run({ tenant: clock.tenant, duty: duty.id, spec: { ...duty.spec, quiet_hours: alertTime(duty, new Date(d.now).toISOString()).quiet_hours }, tick: owed.tick, missed: owed.missed, budget: duty.spec.budget, now: d.now, result: (r) => { said = gravest(said, r); } });
            } catch (e) {
              await keep(failed("error", e instanceof Error ? e.name : "error"));
              throw e;
            }
            await keep(said ?? quiet("the scheduled work had nothing for anyone"));
          };
          const owner = { org: clock.tenant, dutyId: duty.id, eventId: dutyEvent(duty.id, owed.tick), wake: "schedule" as const, arrivedAt: new Date(owed.tick).toISOString() };
          const once = async () => { const r = await receive({ ...door, note: (x) => d.trace?.note({ "bricks.intake": x }) }, slotEvent(clock, duty.id, owed, d.now), { claim: async () => "new", wake: async () => ({ value: await run() }) }); held = r.claimed === "held"; };
          await (d.trace ? d.trace.run(owner, once) : once());
        } catch (e) {
          // The tick stays claimed: a failed brief is reported, not run again on every wake (and not billed twice).
          log({ at: "tick", tenant: clock.tenant, duty: duty.id, error: e instanceof Error ? e.name : "error" });
        }
        await d.runs.end(clock.tenant, duty.id, owed.tick, d.now);
        if (!held) ran.push({ tenant: clock.tenant, duty: duty.id, tick: new Date(owed.tick).toISOString(), missed: owed.missed });
      }
      await d.runs.setLastWake(clock.tenant, d.now);
    } catch (e) {
      // One Cron wakes every company, so one company's trouble stays its own. Its wake isn't kept, so the next one still owes the slot.
      log({ at: "tick", tenant: clock.tenant, error: e instanceof Error ? e.name : "error" });
    }
  }
  return { ran };
}
