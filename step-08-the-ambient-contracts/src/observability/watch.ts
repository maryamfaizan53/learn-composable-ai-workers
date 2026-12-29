// The watch: it compares what the records say must have run with the traces that are there. It has its own Cron, ten
// minutes behind the worker's, so a worker that doesn't wake is noticed. It alerts and changes nothing.
// Each due time falls in exactly one watch, so an alert goes out once and nothing has to be remembered.
import type { Policy, TraceLine } from "../contracts/observability.ts";
import { redactText } from "./redact.ts";
import { inSample } from "./sample.ts";

const MINUTE = 60_000;
export const WATCH_EVERY = 15 * MINUTE;
export type Alert = { slo: string; kind: "missed-duty" | "missing-trace" | "cannot-check"; org: string; text: string };
/** What the records say: each scheduled run that was due and whether its result is there, and each event that was decided. */
export type Expected = { due: { duty: string; tick: number; done: boolean }[]; ran: { eventId: string; at: number }[] };

export const dueWindow = (now: number, withinMinutes: number) => ({ after: now - withinMinutes * MINUTE - WATCH_EVERY, upTo: now - withinMinutes * MINUTE });

export function watchCompany(d: { org: string; policy: Policy; now: number; expected: Expected; /** undefined: the store couldn't be read. */ found: Pick<TraceLine, "event">[] | undefined; privateWords?: readonly string[] }): Alert[] {
  const out: Alert[] = [], { org, policy, now } = d;
  for (const slo of policy.slos) {
    const w = dueWindow(now, slo.within_minutes), inside = (t: number) => t > w.after && t <= w.upTo;
    if (slo.kind === "duty-on-time") {
      for (const x of d.expected.due) if (x.duty === slo.duty && inside(x.tick) && !x.done) out.push({ slo: slo.id, kind: "missed-duty", org, text: `${x.duty} was due at ${new Date(x.tick).toISOString()} and has no result ${slo.within_minutes} minutes later` });
      continue;
    }
    const mask = (s: string) => redactText(s, policy.masked, d.privateWords); // as the store has it
    const ran = [...d.expected.ran.filter((x) => inside(x.at)).map((x) => x.eventId), ...d.expected.due.filter((x) => x.done && inside(x.tick)).map((x) => dutyEvent(x.duty, x.tick))].filter((id) => inSample(org, mask(id), policy)).map(mask);
    if (!ran.length) continue;
    if (!d.found) {
      out.push({ slo: slo.id, kind: "cannot-check", org, text: `${ran.length} run(s) should have a trace and the store can't be read` });
      continue;
    }
    // Counted, because two masked names can look the same.
    const have = new Map<string, number>();
    for (const l of d.found) if (l.event) have.set(l.event, (have.get(l.event) ?? 0) + 1);
    const missing = ran.filter((id) => { const n = have.get(id) ?? 0; have.set(id, n - 1); return n <= 0; });
    if (missing.length) out.push({ slo: slo.id, kind: "missing-trace", org, text: `${missing.length} of ${ran.length} run(s) left no trace: ${missing.slice(0, 5).join(", ")}` });
  }
  return out;
}
export const dutyEvent = (duty: string, tick: number) => `${duty}@${new Date(tick).toISOString()}`;
