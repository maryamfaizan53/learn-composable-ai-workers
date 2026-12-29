// Step 15, my design call: when no model her policy allows is able to do a duty, the work stops, waits with its event, and
// she is asked. It never falls back to a provider she didn't allow, and no task is written on a guess.
import type { Refusal } from "../models/port.ts";
import { pakistanDate } from "../money/index.ts";
import type { InboxEntry } from "../records/ssor/business.ts";
import { deliverAfterQuietHours } from "../inbox/quiet-hours.ts";

const KINDS: Refusal["kind"][] = ["policy", "no-key", "unqualified", "not-in-catalog", "not-configured"];
/** Step 12 of Part III: every model her policies allow was asked, and none answered. The work waits too: it is never guessed at. */
const DOWN: Refusal["kind"][] = ["provider-error", "timeout"];
export const isDown = (kind: string) => (DOWN as string[]).includes(kind);
export const leavesNoModel = (kind: string) => (KINDS as string[]).includes(kind) || isDown(kind);
/** Why an event waits, as its row says it. Waiting work of the second kind is tried again one event at a time (src/intake/waiting.ts). */
export const NOT_ANSWERING = "no model is answering: ";
export const whyWaiting = (e: NoModelStop) => (isDown(e.kind) ? NOT_ANSWERING : "no model may do this: ") + e.message;

export class NoModelStop extends Error {
  readonly duty: string;
  readonly kind: string;
  constructor(duty: string, refusal: { kind: string; detail: string }) {
    super(refusal.detail);
    this.duty = duty;
    this.kind = refusal.kind;
  }
}

const WHY: Record<string, string> = {
  policy: "you haven't allowed the provider this work would go to. You can see and change that at /providers",
  "provider-error": "the provider you allow for it isn't answering. I try again by myself",
  timeout: "the provider you allow for it isn't answering. I try again by myself",
  "no-key": "the key for the provider you allowed was ended or is missing. Ledger Desk has to set a new one",
};
/** One item a day for a duty, whatever else stops for the same reason. */
export function noModelEntry(duty: string, kind: string, about: string, now: string): InboxEntry {
  return {
    actionKey: `no-model:${duty}:${isDown(kind) ? "not-answering" : kind}:${pakistanDate(now)}`, taskId: null, revision: null, kind: "stopped",
    text: `I stopped the work of "${duty}": ${WHY[kind] ?? "no model you allow has passed our tests for it"}. I was working on: ${about}. It waits; nothing was paid or sent. Until it goes on, don't act on the options in an open task: I haven't checked them against what arrived since. What do you want me to do?`,
    deliverAt: deliverAfterQuietHours(now, { from: "22:00", to: "07:00" }, false),
  };
}
