// receive(event): the one door for everything that wakes the worker (step 8). The order is the rule, and it is tested:
//   1. the source was verified before this, and the event fits its contract (the company is the source's, never the text's);
//   2. the delivery is written down;
//   3. the stop switch is asked (step 20): what it holds waits for a person, and wakes nothing;
//   4. the key (company, duty, event ID) is claimed: a copy stops here, before any model or source is called;
//   5. only then is the worker woken, once.
// The key's own row is the event's one piece of work. What the duty then opens for the owner to see, a task with options, is
// a separate thing: most events are quiet and open none (PROVISIONAL, Claude's, 29 December 2026; NOTES.md, Decisions).
import { WorkerEvent, type IntakeDecision } from "../contracts/event.ts";
import type { IntakeLog } from "./log.ts";

/** What a source's own ledger of keys says. `busy`: another delivery has it right now, and this one comes back later. */
export type Claimed = "new" | "duplicate" | "busy";
export type Woken<T> = { value: T; decision?: Extract<IntakeDecision, "parked" | "unwanted" | "duplicate" | "refused">; detail?: string };
export class NotAnEvent extends Error {}

export async function receive<T>(d: { log?: IntakeLog; note?: (decision: IntakeDecision) => void }, given: unknown, o: { claim(e: WorkerEvent): Promise<Claimed>; wake(e: WorkerEvent): Promise<Woken<T>>; /** What is kept if it is held. */ raw?: unknown }): Promise<{ claimed: Claimed | "held"; value?: T; decision?: IntakeDecision }> {
  const p = WorkerEvent.safeParse(given);
  if (!p.success) throw new NotAnEvent(`not an event I can take: ${p.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
  const e = p.data, id = await d.log?.arrived(e);
  const end = async (decision: IntakeDecision, detail?: string) => { d.note?.(decision); if (id) await d.log!.decided(e.orgId, id, decision, detail); return decision; };
  const held = (await d.log?.holds?.(e, o.raw)) ?? "no";
  if (held === "held") return { claimed: "held", decision: await end("held", "the worker is stopped, or was: a person decides") };
  if (held === "dropped") return { claimed: "duplicate", decision: await end("unwanted", "a person left it out after a stop") };
  const claimed = await o.claim(e);
  if (claimed === "busy") return { claimed };
  if (claimed === "duplicate") return { claimed, decision: await end("duplicate") };
  const w = await o.wake(e);
  return { claimed, value: w.value, decision: await end(w.decision ?? (e.late ? "late" : "new"), w.detail) };
}
