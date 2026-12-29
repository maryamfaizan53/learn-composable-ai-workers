// What must have run by now, from the records and the duties' schedules. Never from a trace: a trace that is missing
// can't say so itself.
import type { DutyStore } from "../duties/store.ts";
import type { Policy } from "../contracts/observability.ts";
import type { Records } from "../records/ssor/business.ts";
import { ticks, type TenantClock } from "../triggers/schedule.ts";
import type { ScheduleStore } from "../triggers/schedule-store.ts";
import { dueWindow, type Expected } from "./watch.ts";

const BRIEF = "morning-brief";
export async function expectedBy(d: { records: Records; duties: DutyStore; runs: ScheduleStore }, clock: TenantClock, policy: Policy, now: number): Promise<Expected> {
  const all = policy.slos.map((s) => dueWindow(now, s.within_minutes)), after = Math.min(...all.map((w) => w.after)), upTo = Math.max(...all.map((w) => w.upTo));
  const inbox = await d.records.inbox(clock.tenant), due: Expected["due"] = [];
  for (const duty of await d.duties.list(clock.tenant)) {
    const s = duty.spec.schedule;
    if (duty.status !== "active" || !s || !duty.spec.events.includes("schedule")) continue;
    for (const tick of ticks(s, clock, after, upTo)) {
      // A brief is there when the owner can read it. Any other duty is there when its run was taken.
      const done = duty.id === BRIEF
        ? inbox.some((e) => e.actionKey === `${BRIEF}:${new Date(tick).toISOString()}` && Date.parse(e.deliverAt) <= now)
        : (await d.runs.runs(clock.tenant, duty.id)).some((r) => r.tick === tick);
      due.push({ duty: duty.id, tick, done });
    }
  }
  const events = await d.records.events.decidedIn(clock.tenant, new Date(after).toISOString(), new Date(upTo).toISOString());
  return { due, ran: events.map((e) => ({ eventId: e.sourceId, at: Date.parse(e.decidedAt) })) };
}
