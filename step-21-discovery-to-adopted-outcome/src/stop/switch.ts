// The stop switch (step 20): one for each worker at each company, outside every runtime. A person moves it. authorize() asks it before
// each action and intake before each wake. What arrives while it is off is held here and wakes nothing, then or after the start, until a
// person says so. A switch that can't be read is a stopped worker.
import { intakeKey, type WorkerEvent } from "../contracts/event.ts";
import type { Query, TenantDb } from "../records/db/types.ts";
import { CLOSE_WORKER, MAIN_WORKER } from "./name.ts";

export { CLOSE_WORKER, MAIN_WORKER };
export type Move = { to: "stopped" | "running"; by: string; reason: string; at: string };
export type Held = { key: string; source: string; type: string; duty: string; says: string; raw: unknown; occurredAt: string; heldAt: string; state: "held" | "released" | "ran" | "dropped"; decidedBy: string | null };
export const UNREADABLE = "I can't read my stop switch, so I take it that I am stopped";
const iso = (t: unknown) => new Date(t as string).toISOString();
const ORG = "current_setting('app.company_id', true)";

const movesTx = async (q: Query, worker: string): Promise<Move[]> =>
  (await q(`SELECT * FROM stop_moves WHERE worker = $1 ORDER BY seq`, [worker])).rows.map((r: any) => ({ to: r.to_state, by: r.moved_by, reason: r.reason, at: iso(r.at) }));
export const movesOf = (db: TenantDb, org: string, worker = MAIN_WORKER): Promise<Move[]> => db.withTenant(org, (q) => movesTx(q, worker));
/** Why this worker is stopped here now, in its own words. Null: it isn't. */
export async function whyHalted(db: TenantDb, org: string, worker = MAIN_WORKER): Promise<string | null> {
  try {
    return (await movesOf(db, org, worker)).at(-1)?.to === "stopped" ? "a person stopped me at this company" : null;
  } catch { return UNREADABLE; }
}
/** Was it stopped at any moment since then? What somebody approved before a stop is asked again after it. Unreadable: yes. */
export async function haltedSince(db: TenantDb, org: string, worker = MAIN_WORKER): Promise<(since: string) => boolean> {
  const moves = await movesOf(db, org, worker).catch(() => undefined);
  return (since) => !moves || wasHalted(moves, since);
}
function wasHalted(moves: Move[], since: string): boolean {
  const t = Date.parse(since);
  return moves.some((m) => m.to === "stopped" && Date.parse(m.at) >= t) || moves.filter((m) => Date.parse(m.at) <= t).at(-1)?.to === "stopped";
}

const moveTx = (q: Query, worker: string, m: Move) => q(`INSERT INTO stop_moves (org_id, id, worker, to_state, moved_by, reason, at) VALUES (${ORG}, $1, $2, $3, $4, $5, $6)`, [`stop-${crypto.randomUUID()}`, worker, m.to, m.by, m.reason, m.at]);
/** One short write, with nothing else in it that could fail. Stopping twice is fine. */
export const stopWorker = (db: TenantDb, org: string, x: { by: string; reason: string; at: string; worker?: string }): Promise<void> =>
  db.withTenant(org, async (q) => { await moveTx(q, x.worker ?? MAIN_WORKER, { to: "stopped", by: x.by, reason: x.reason, at: x.at }); });
/** Gives what waits for a person. Nothing in it runs because of the start. */
export const startWorker = (db: TenantDb, org: string, x: { by: string; reason: string; at: string; worker?: string }): Promise<Held[]> =>
  db.withTenant(org, async (q) => { const w = x.worker ?? MAIN_WORKER; await moveTx(q, w, { to: "running", by: x.by, reason: x.reason, at: x.at }); return heldTx(q, w); });

const heldTx = async (q: Query, worker: string, states: readonly string[] = ["held"]): Promise<Held[]> =>
  (await q(`SELECT * FROM held_wakes WHERE worker = $1 AND state = ANY($2) ORDER BY occurred_at, seq`, [worker, states])).rows.map((r: any) => ({
    key: r.intake_key, source: r.source, type: r.type, duty: r.duty, says: r.says, raw: r.raw === null ? undefined : JSON.parse(r.raw), occurredAt: iso(r.occurred_at), heldAt: iso(r.held_at), state: r.state, decidedBy: r.decided_by }));
export const heldAt = (db: TenantDb, org: string, worker = MAIN_WORKER, states?: readonly Held["state"][]): Promise<Held[]> => db.withTenant(org, (q) => heldTx(q, worker, states));
/** A person's yes or no to one of them, once. Only while the worker runs: a yes to a stopped worker would be a promise. */
export const decideHeld = (db: TenantDb, org: string, x: { key: string; to: "released" | "dropped"; by: string; at: string; worker?: string }): Promise<boolean> => db.withTenant(org, async (q) => {
  const w = x.worker ?? MAIN_WORKER;
  if (x.to === "released" && (await movesTx(q, w)).at(-1)?.to === "stopped") return false;
  return (await q(`UPDATE held_wakes SET state = $3, decided_by = $4, decided_at = $5 WHERE worker = $1 AND intake_key = $2 AND state = 'held' RETURNING intake_key`, [w, x.key, x.to, x.by, x.at])).rows.length === 1;
});

/** What is held. The rest is a person's own, or another worker's or company's agent, and those are answered with a no. */
const HOLDS: ReadonlySet<string> = new Set(["mail", "bank", "documents", "calendar", "schedule", "provider"]);
const sayOf = (e: WorkerEvent) => {
  if (e.source === "calendar") return "a change in the calendar"; // an entry can be private
  const p = e.payload as { summary?: unknown; type?: unknown; reference?: unknown };
  return (typeof p.summary === "string" && p.summary ? p.summary : e.source === "schedule" ? `${e.dutyId}, due at ${e.occurredAt}` : [p.type, p.reference].filter((x) => typeof x === "string" && x).join(" ") || `${e.type} for ${e.dutyId}`).slice(0, 300);
};
/** Asked by intake for each event, before anything else is. An event whose life touches a stop waits for a person, once. */
export async function holdWake(db: TenantDb, e: WorkerEvent, raw: unknown, worker = MAIN_WORKER): Promise<"no" | "held" | "dropped"> {
  if (!HOLDS.has(e.source)) return "no";
  const key = intakeKey(e), moves = await movesOf(db, e.orgId, worker).catch(() => undefined);
  if (moves && !moves.some((m) => m.to === "stopped")) return "no"; // the usual day: nobody ever stopped it
  return db.withTenant(e.orgId, async (q) => {
    const mine = (await q(`SELECT state FROM held_wakes WHERE worker = $1 AND intake_key = $2 FOR UPDATE`, [worker, key])).rows[0]?.state as Held["state"] | undefined;
    const halted = !moves || moves.at(-1)!.to === "stopped";
    if (mine === "dropped" || mine === "held") return mine;
    if (mine === "ran" && !halted) return "no";
    if (mine) {
      await q(halted ? `UPDATE held_wakes SET state = 'held', decided_by = NULL, decided_at = NULL, held_at = $3 WHERE worker = $1 AND intake_key = $2` : `UPDATE held_wakes SET state = 'ran' WHERE worker = $1 AND intake_key = $2`, halted ? [worker, key, e.receivedAt] : [worker, key]);
      return halted ? "held" : "no";
    }
    const log = (await q(`SELECT min(received_at) AS first, coalesce(bool_or(decision IN ('new', 'late', 'unwanted', 'refused')), false) AS handled FROM intake_log WHERE intake_key = $1`, [key])).rows[0] as { first: string | null; handled: boolean };
    if (log.handled) return "no"; // done before the stop: a copy of it is a copy
    const since = e.source === "schedule" ? e.occurredAt : log.first ? iso(log.first) : e.receivedAt;
    if (!halted && !wasHalted(moves!, since)) return "no";
    await q(`INSERT INTO held_wakes (org_id, worker, intake_key, source, type, duty, says, raw, occurred_at, held_at) VALUES (${ORG}, $1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [worker, key, e.source, e.type, e.dutyId, sayOf(e), raw === undefined ? null : JSON.stringify(raw), e.occurredAt, e.receivedAt]);
    return "held";
  });
}
