// The wait for an answer (step 16). A Workflow runs it, so nothing runs while it waits and a restart loses nothing. The event only
// wakes it early: what it believes is the record. When the time is over the record says so and a person is told, once.
import type { Step } from "../process/udhaar-close.ts";
import { sha256 } from "../records/dsor/policy/hash.ts";
import { tellPerson, type HandoffDeps } from "./deps.ts";

export type WaitParams = { orgId: string; id: string; deadline: string };
export const ANSWERED = "handoff-answered";
/** A Workflow's id is short and has few letters, and two handoffs must never share one. */
export const waitId = async (p: Pick<WaitParams, "orgId" | "id">) => `handoff-${(await sha256(`${p.orgId}/${p.id}`)).replace(/[^A-Za-z0-9]/g, "").slice(0, 64)}`;

export async function runWait(step: Step, d: Pick<HandoffDeps, "record" | "records" | "now">, p: WaitParams): Promise<"answered" | "overdue"> {
  const open = (name: string) => step.do(name, async () => (await d.record.get(p.orgId, p.id))?.status === "sent");
  const minutes = await step.do("how long", async () => Math.max(1, Math.ceil((Date.parse(p.deadline) - Date.parse(d.now())) / 60_000)));
  if (await open("the record")) await step.waitForEvent("answer", { type: ANSWERED, timeout: `${minutes} minutes` }).catch(() => undefined);
  if (!(await open("the record after the wait"))) return "answered";
  await step.do("say so", async () => {
    const row = (await d.record.get(p.orgId, p.id))!;
    if (await d.record.end(p.orgId, p.id, "overdue", d.now())) await tellPerson(d, row.handoff, "overdue", "nobody answered in time");
    return true;
  });
  return "overdue";
}
