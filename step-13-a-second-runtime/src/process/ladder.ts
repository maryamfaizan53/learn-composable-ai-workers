// The escalation ladder (step 8): what happens while nobody answers. It asks, reminds once, asks the next person, and at the end
// stops the work and says so. Silence is never a yes. A Workflow runs it, so it waits with no code running and survives a restart.
import type { ContactContract } from "../contracts/contact.ts";
import type { Message, Reached } from "../inbox/gateway.ts";
import type { Step } from "./udhaar-close.ts";

export type LadderParams = { companyId: string; duty: string; taskId: string; revision: number; text: string; /** The alert already asked the first person: only remind. */ asked?: boolean };
export type LadderDeps = {
  contacts(org: string): Promise<ContactContract | undefined>;
  ask(m: Message): Promise<Reached>;
  /** What the record says now, whoever or whatever changed it. */
  now(): number;
  settled(p: LadderParams): Promise<"decided" | "changed" | "waiting">;
  /** The end: the work stops, and the record says why. */
  stop(p: LadderParams, why: string): Promise<void>;
};
export type LadderEnd = "decided" | "changed" | "stopped" | "not-allowed";
// Workflow instance ids allow only letters, digits, '-' and '_'.
export const ladderId = (p: LadderParams) => `ladder-${p.companyId}-${p.taskId}-r${p.revision}`.replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 100);
const EVENT = "task-changed";

export async function runLadder(step: Step, d: LadderDeps, p: LadderParams): Promise<LadderEnd> {
  const c = await step.do("read the ladder", () => d.contacts(p.companyId));
  const stop = async (why: string): Promise<LadderEnd> => { await step.do("stop", async () => { await d.stop(p, why); return true; }); return "stopped"; };
  if (!c) return stop("this company hasn't said who may be asked");
  if (!c.ladder_from.includes(p.duty)) return "not-allowed"; // the company named the duties that may remind, and this isn't one
  // An event wakes it early; what it then believes is the record, never the event.
  const wait = async (name: string, minutes: number): Promise<LadderEnd | undefined> => {
    await step.waitForEvent(name, { type: EVENT, timeout: `${minutes} minutes` }).catch(() => undefined);
    const s = await step.do(`${name}: the record`, () => d.settled(p));
    return s === "waiting" ? undefined : s;
  };
  for (const [i, userId] of c.ladder.entries()) {
    const about = { userId, taskId: p.taskId, revision: p.revision, text: p.text };
    const say = (name: string, m: Pick<Message, "intent" | "key">) => step.do(name, () => d.ask({ ...about, ...m }));
    // In their quiet hours it waits for the end of them, once; a day that is full waits like any silence.
    const held = async (name: string, m: Pick<Message, "intent" | "key">): Promise<Reached | LadderEnd> => {
      const r = await say(name, m);
      if (r.status !== "waits") return r;
      return (await wait(`hold ${name}`, Math.max(1, Math.ceil(await step.do(`until ${name}`, async () => (Date.parse(r.until) - d.now()) / 60_000))))) ?? say(`${name} again`, m);
    };
    const r = p.asked && i === 0 ? undefined : await held(`ask ${i}`, { intent: "AUTHORIZE", key: `${p.taskId}:r${p.revision}:ask:${i}` });
    if (typeof r === "string") return r;
    if (r?.status === "refused" || r?.status === "failed") { // nobody was reached, so there is nothing to wait for
      const now = await step.do(`unreached ${i}: the record`, () => d.settled(p));
      if (now !== "waiting") return now;
      continue;
    }
    let s = await wait(`answer ${i}`, c.remind_after_minutes);
    if (s) return s;
    const again = await held(`remind ${i}`, { intent: "ESCALATE", key: `${p.taskId}:r${p.revision}:remind:${i}` });
    if (typeof again === "string") return again;
    s = await wait(`last chance ${i}`, Math.max(1, c.next_person_after_minutes - c.remind_after_minutes));
    if (s) return s;
  }
  return stop("nobody answered in time, so I did nothing");
}
