// decideInterruption (step 8): whether one person's phone rings, waits for the digest, or hears nothing. Pure code over what is
// already known: what the duty's rule does with this kind of event, the person's own policy, their quiet hours, and how often
// they were interrupted today. "Urgent" in a text or from a model isn't among its inputs.
import type { Interruption, InterruptionPolicy } from "../../contracts/interruption.ts";
import type { TenantDb } from "../../records/db/types.ts";
import type { Action } from "./rules.ts";
import { deliverAfterQuietHours, inQuietHours } from "../quiet-hours.ts";

export type About = {
  /** What the duty's rule says for this kind of event (rules.ts). */
  action: Action;
  /** The duty's owner asked for no alerts on it. */
  briefOnly: boolean;
  quietHours: { from: string; to: string };
  /** The rule lets this kind break quiet hours, and waiting would cost the choice: both worked out by code. */
  cantWait: boolean;
  /** Alerts already given today, and the most this duty may give. */
  today: number; dutyMax: number;
};
export function decideInterruption(x: About, p: InterruptionPolicy | undefined, now: string): Interruption {
  const at = new Date(Date.parse(now)).toISOString(), most = Math.min(x.dutyMax, p?.max_a_day ?? x.dutyMax);
  const breaks = x.cantWait && p?.breaks_quiet_hours !== "never";
  // The later of the two ends: the duty's quiet hours, then the person's own.
  const deliverAt = breaks ? at : [x.quietHours, ...(p ? [p.quiet_hours] : [])].reduce((t, q) => deliverAfterQuietHours(t, q, false), at);
  if (x.action === "never") return { decision: "quiet", reason: "nothing here needs a person", deliverAt };
  if (x.action === "brief") return { decision: "digest", reason: "it can wait for the brief", deliverAt };
  if (x.briefOnly) return { decision: "digest", reason: "you asked for no alerts on this duty", deliverAt };
  if (x.today >= most) return { decision: "digest", reason: `you had ${most} alerts today already, which is your most`, deliverAt, capped: true };
  if (deliverAt !== at) return { decision: "interrupt", reason: "it needs a decision, after your quiet hours", deliverAt };
  return { decision: "interrupt", reason: breaks && inQuietHours(at, x.quietHours) ? "it needs a decision before your quiet hours end" : "it needs a decision", deliverAt };
}

/** Why each entry of the inbox did or didn't interrupt, for the record. */
export const interruptionsOf = (db: TenantDb, org: string): Promise<{ actionKey: string; taskId: string | null; kind: string; why: string }[]> => db.withTenant(org, async (q) =>
  (await q(`SELECT action_key, task_id, kind, why FROM inbox_entries WHERE why IS NOT NULL ORDER BY created_at, action_key`)).rows.map((r) => ({ actionKey: r.action_key, taskId: r.task_id, kind: r.kind, why: r.why })));
