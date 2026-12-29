// The door (step 7): the one way a consequential action happens, whichever runtime, screen or schedule asked. In order: the
// command fits its contract; it is for the company and the person the verified identity names; the business record is still at
// the revision it was decided on; the action's own checks; the decision is written down; the intent is written down; then the
// act, once per key; then how it ended. A refusal is written down too, before anyone hears it.
//
// The checks and the act of each action are its own (book-door.ts, policy/authorize.ts, email-out.ts, ksor/shop-rules.ts). They
// can't act before `go()` has written the decision and the intent, and `go()` can be part of their own transaction.
import { Command, COMMAND_VERSION, isConsequential, type Cited, type Consequential, type DoorLine, type MadeBy, type OutcomeStatus } from "../../contracts/command.ts";
import type { TenantEnvelope } from "../../contracts/tenant-envelope.ts";
import type { Query } from "../db/types.ts";
import type { DoorLog } from "./log.ts";
import { canonical, sha256 } from "./policy/hash.ts";

/** A refusal the caller hears as an error, in plain words. */
export class Refused extends Error {}
/** Somebody else is doing exactly this, right now. */
class Busy extends Error {}

export type Ended<T> = { status: OutcomeStatus | "refused" | "needs_approval" | "in_progress"; reason: string; data?: T };
/** Writes the decision and the intent. Nothing may happen outside before it. With `q`, both belong to that transaction. */
export type Go = (q?: Query) => Promise<void>;
export type Handler<T> = {
  /** The record as it is now: the revision of what the command was decided on, or undefined when it isn't there. */
  revisionNow(): Promise<number | undefined>;
  /** How this action says that the record moved on. */
  stale?(now: number, then: number): string;
  first(go: Go): Promise<Ended<T>>;
  /** This work was started before, or done. It must find out what happened and never act blindly. */
  again(go: Go): Promise<Ended<T>>;
};
export type DoorDeps = { log: DoorLog; relied(org: string, action: string): Promise<Cited[]>; now(): string; by: MadeBy };

export const command = (o: { action: Consequential | (string & {}); arguments: Record<string, unknown>; key: string; context: TenantEnvelope; subject: string; revision: number }): Command =>
  Command.parse({ version: COMMAND_VERSION, action: o.action || "(no name)", arguments: o.arguments, idempotency_key: o.key, context: o.context, decided_on: { subject: o.subject, revision: o.revision } });

const same = (a: TenantEnvelope, b: TenantEnvelope) => a.orgId === b.orgId && a.userId === b.userId && a.service === b.service && a.dutyId === b.dutyId;

/** `verified` comes from the sign-in or the duty's own run. The command can claim another company; it can't become one. */
export async function act<T>(d: DoorDeps, verified: TenantEnvelope, given: unknown, h: Handler<T>): Promise<Ended<T>> {
  const c = Command.parse(given), org = verified.orgId;
  const last = await d.log.last(org, c.idempotency_key);
  const fresh = !last || last.status === "nothing_happened";
  const ksor = await d.relied(org, c.action), hash = await sha256(canonical(c.arguments));
  let attempt = Math.max(1, last?.attempt ?? 1), went = false;
  const line = (kind: DoorLine["kind"], status: DoorLine["status"], reason: string, q?: Query) => d.log.add(org, {
    kind, status, reason: reason.slice(0, 500) || status, action: c.action, idempotency_key: c.idempotency_key, attempt, arguments_hash: hash, ...c.decided_on, ksor,
    actor: verified.userId ?? verified.service!, duty: verified.dutyId, case_id: verified.caseId, request_id: verified.requestId, at: d.now(), ...d.by,
  }, q);
  const refuse = async (reason: string): Promise<Ended<T>> => { await line("decision", "refused", reason); return { status: "refused", reason }; };

  if (!isConsequential(c.action)) return refuse(`"${c.action}" isn't an action this door has`);
  if (!same(c.context, verified)) return refuse("the command names a company, a person or a duty that isn't the verified one");
  if (fresh) {
    const now = await h.revisionNow();
    if (now !== undefined && now !== c.decided_on.revision) return refuse(h.stale?.(now, c.decided_on.revision) ?? `this was decided on revision ${c.decided_on.revision}, and the record is now at ${now}`);
  }
  const go: Go = async (q) => {
    attempt = last ? last.attempt + 1 : 1;
    await line("decision", "allowed", "every check held", q);
    if (!(await line("intent", "intent", "about to act", q))) throw new Busy("the same work is being done right now");
    went = true;
  };
  let r: Ended<T>;
  try {
    r = await (fresh ? h.first(go) : h.again(go));
  } catch (e) {
    // Before the intent nothing has happened, so it is a refusal. After it, an intent with no outcome says what we know.
    if (e instanceof Busy) return { status: "in_progress", reason: e.message };
    if (e instanceof Refused && !went) await line("decision", "refused", e.message);
    else if (e instanceof Refused) await line("outcome", "nothing_happened", e.message);
    throw e;
  }
  if (r.status === "refused" || r.status === "needs_approval") { await line("decision", r.status, r.reason); return r; }
  if (r.status === "in_progress") return r;
  if (r.status === "done" && !went) throw new Error(`${c.action} acted without a recorded intent`);
  // An attempt that was open or unknown can be settled later; one that is settled is only read back.
  if (went || (last && last.status !== r.status && (last.status === "open" || last.status === "OUTCOME_UNKNOWN"))) await line("outcome", r.status, r.reason);
  return r;
}
