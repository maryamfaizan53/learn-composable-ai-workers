// The autonomy ledger (step 18): where each kind of action stands for one duty at one company. The file says where it started, and the
// rows say every move since. This is the only file that writes a move, and it writes two sorts: a rung a person granted, with her
// signed approval, and a rung a rule took away. Nothing here can be called with a rung of the caller's own choice.
import { above, below, Fingerprint, isChange, lower, rank, RUNGS, type AutonomyFile, type Evidence, type Rung, type RungProposal, type Trigger } from "../contracts/autonomy.ts";
import { runtimeOf } from "../contracts/role-manifest.ts";
import type { Query, TenantDb } from "../records/db/types.ts";
import { JOB, type Job } from "../role/job.ts";
import { AUTONOMY, ceilingOf, type AutonomyBook } from "./company-file.ts";
import { PROVED, type Proved } from "./proved.ts";

export type Move = { id: string; seq: number; key: string; duty: string; type: string; from: Rung; to: Rung; why: "granted" | Trigger; detail: string; evidence: Evidence | null; by: string | null; approval: string | null; proved: Fingerprint; at: string };
/** Where one kind of action is. `changed`: what is different since it was earned, and nobody has written down yet. */
export type Held = { duty: string; type: string; rung: Rung; before: Rung; changed: Trigger[]; move: Move | null; carried: string | null };
export type LedgerDeps = { db: TenantDb; book?: AutonomyBook; job?: Job; proved?: readonly Proved[] };

const name = (n: number) => RUNGS[n]!;
const row = (r: any): Move => ({
  id: r.id, seq: Number(r.seq), key: r.move_key, duty: r.duty, type: r.type, from: name(r.from_rung), to: name(r.to_rung), why: r.why, detail: r.detail, evidence: r.evidence, by: r.granted_by, approval: r.approval_id,
  proved: Fingerprint.parse(r.proved), at: new Date(r.at).toISOString(),
});
/** What this worker is now, for one duty. */
export async function printOf(q: Query, job: Job, org: string, duty: string): Promise<Fingerprint> {
  const refs = (await q(`SELECT refs FROM duty_routes WHERE route = $1 ORDER BY seq DESC LIMIT 1`, [duty])).rows[0]?.refs?.[0];
  const v = (await q(`SELECT current_version FROM duties WHERE id = $1`, [duty])).rows[0]?.current_version;
  return { manifest: job.manifest.version, runtime: runtimeOf(job.manifest, org).adapter, model: refs ? `${refs.provider}/${refs.modelId}` : null, skills: job.manifest.skills.map((s) => `${s.name}@${s.version}`).sort().join(" "), duty: String(v ?? "none") };
}
const NAMES: Record<keyof Fingerprint, Trigger> = { manifest: "manifest-change", runtime: "runtime-change", model: "model-change", skills: "skill-change", duty: "duty-change" };
const changes = (then: Partial<Fingerprint>, now: Fingerprint): Trigger[] => (Object.keys(NAMES) as (keyof Fingerprint)[]).filter((k) => k in then && then[k] !== now[k]).map((k) => NAMES[k]);
const dropped = (f: AutonomyFile, from: Rung, why: Trigger): Rung => { const how = f.drops[why]; return how === "observe" ? "observe" : how === "one" ? below(from) : from; };

function held(d: LedgerDeps, org: string, now: Fingerprint, moves: Move[], duty: string): Held[] {
  const job = d.job ?? JOB, f = (d.book ?? AUTONOMY).get(org), w = f?.workers.find((x) => x.worker === job.manifest.worker), at = w?.duties.find((x) => x.duty === duty);
  if (!f || !w || !at) return [];
  return at.types.map((e) => {
    const move = moves.filter((m) => m.type === e.type).at(-1) ?? null, before = lower(move ? move.to : e.rung, ceilingOf(e.type, job));
    const changed = changes(move ? move.proved : w.proved, now);
    // An eval that failed on safety, on what the worker is now, outweighs everything a person granted.
    const failed = (d.proved ?? PROVED).some((p) => p.worker === job.manifest.worker && p.manifest === now.manifest && p.runtime === now.runtime && p.type === e.type && !p.safety);
    if (failed) changed.push("safety-failure");
    // Several things that changed together cost one rung, not one each.
    return { duty, type: e.type, rung: changed.map((c) => dropped(f, before, c)).reduce(lower, before), before, changed, move, carried: move ? null : e.carried };
  });
}
export const movesTx = async (q: Query, worker: string, duty?: string): Promise<Move[]> =>
  (await q(`SELECT * FROM autonomy_moves WHERE worker = $1 AND ($2::text IS NULL OR duty = $2) ORDER BY seq`, [worker, duty ?? null])).rows.map(row);

export async function heldTx(d: LedgerDeps, q: Query, org: string, duty: string): Promise<Held[]> {
  const job = d.job ?? JOB;
  return held(d, org, await printOf(q, job, org, duty), await movesTx(q, job.manifest.worker, duty), duty);
}
export const heldBy = (d: LedgerDeps, org: string, duty: string): Promise<Held[]> => d.db.withTenant(org, (q) => heldTx(d, q, org, duty));
export const movesOf = (d: LedgerDeps, org: string): Promise<Move[]> => d.db.withTenant(org, (q) => movesTx(q, (d.job ?? JOB).manifest.worker));

/** What the door began for one kind of action since a moment: its own acts, not a person's. */
const begunTx = async (q: Query, job: Job, duty: string, type: string, since: string): Promise<number> => Number((await q(
  `SELECT count(DISTINCT idempotency_key) AS n FROM door_lines WHERE kind = 'intent' AND duty = $1 AND action = ANY($2) AND at >= $3`, [duty, job.contract.action_types.find((t) => t.name === type)!.actions, since])).rows[0].n);
/** For the gate alone. Whatever goes wrong here is null, and null is `observe` for everything. */
export async function rungsNow(d: LedgerDeps, org: string, duty: string, midnight: string): Promise<{ rungs: Record<string, Rung>; capped: string[] } | null> {
  const job = d.job ?? JOB;
  if (!job.contract.action_types.length) return { rungs: {}, capped: [] };
  try {
    return await d.db.withTenant(org, async (q) => {
      const all = await heldTx(d, q, org, duty), caps = (d.book ?? AUTONOMY).get(org)?.caps.actions_a_day, capped: string[] = [];
      for (const h of all) if (caps && (h.rung === "execute" || h.rung === "execute_with_approval") && (await begunTx(q, job, duty, h.type, midnight)) >= caps[h.rung]) capped.push(h.type);
      return { rungs: Object.fromEntries(all.map((h) => [h.type, h.rung])), capped };
    });
  } catch { return null; }
}
/** One move at a time for one company. */
export const lockTx = (q: Query, org: string) => q(`SELECT pg_advisory_xact_lock(hashtext('autonomy'), hashtext($1))`, [org]);

const insert = (q: Query, worker: string, m: Omit<Move, "id" | "seq">) => q(
  `INSERT INTO autonomy_moves (org_id, id, move_key, worker, duty, type, from_rung, to_rung, why, detail, evidence, granted_by, approval_id, proved, at)
   VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) ON CONFLICT (org_id, move_key) DO NOTHING RETURNING *`,
  [`move-${crypto.randomUUID()}`, m.key, worker, m.duty, m.type, rank(m.from), rank(m.to), m.why, m.detail, m.evidence ? JSON.stringify(m.evidence) : null, m.by, m.approval, JSON.stringify(m.proved), m.at]);

/** A rule takes a rung away. `cause` names what happened, so the same thing never costs two. Undefined: nothing left to take. */
export async function dropTx(d: LedgerDeps, q: Query, org: string, a: { duty: string; type: string; why: Trigger; cause: string; detail: string; at: string }): Promise<Move | undefined> {
  await lockTx(q, org);
  const job = d.job ?? JOB, f = (d.book ?? AUTONOMY).get(org), h = (await heldTx(d, q, org, a.duty)).find((x) => x.type === a.type);
  if (!f || !h) return undefined;
  const to = lower(h.rung, dropped(f, h.rung, a.why));
  if (rank(to) >= rank(h.before) && !h.changed.length) return undefined;
  const r = await insert(q, job.manifest.worker, { key: `${a.why}:${a.duty}:${a.type}:${a.cause}`, duty: a.duty, type: a.type, from: h.before, to, why: a.why, detail: a.detail, evidence: null, by: null, approval: null, proved: await printOf(q, job, org, a.duty), at: a.at });
  return r.rows[0] ? row(r.rows[0]) : undefined;
}
/** Writes down what a change already cost. The gate narrowed at once; this is the record, and what the grantors are told. */
export async function settleChanges(d: LedgerDeps, org: string, at: string): Promise<Move[]> {
  const job = d.job ?? JOB, duties = (d.book ?? AUTONOMY).get(org)?.workers.find((w) => w.worker === job.manifest.worker)?.duties ?? [];
  return d.db.withTenant(org, async (q) => {
    await lockTx(q, org);
    const out: Move[] = [];
    for (const { duty } of duties) {
      const now = await printOf(q, job, org, duty);
      for (const h of await heldTx(d, q, org, duty)) if (h.changed.length) {
        const why = h.changed.includes("safety-failure") ? "safety-failure" as const : h.changed[0]!;
        // A failed safety eval stands until another report replaces it, so it is written once and not on every look.
        if (h.changed.length === 1 && why === "safety-failure" && h.before === "observe") continue;
        const r = await insert(q, job.manifest.worker, { key: `${why}:${duty}:${h.type}:${JSON.stringify(now)}:${h.move?.seq ?? 0}`, duty, type: h.type, from: h.before, to: h.rung, why, detail: h.changed.map((c) => c.replaceAll("-", " ")).join(", "), evidence: null, by: null, approval: null, proved: now, at });
        if (r.rows[0]) out.push(row(r.rows[0]));
      }
    }
    return out;
  });
}
/** Since when evidence counts: the last grant or the last mistake. A change of version isn't a mistake, so the count goes on. */
export const countsFrom = (moves: readonly Move[], duty: string, type: string): Move | undefined => moves.filter((m) => m.duty === duty && m.type === type && !isChange(m.why as Trigger)).at(-1);
/** The rung it had before changes alone took it down: a person may give that back once the evals pass on what it is now. */
export function hadBefore(moves: readonly Move[], duty: string, type: string): Rung | undefined {
  const mine = moves.filter((m) => m.duty === duty && m.type === type);
  let had: Rung | undefined;
  for (const m of mine) if (m.why === "granted") had = had && rank(m.to) < rank(had) ? had : undefined; else had = isChange(m.why) ? (had ?? m.from) : undefined;
  return had;
}
/** Her signed yes, written down. Everything was checked before; the row's own rules in the database check it again. */
export async function grantTx(d: LedgerDeps, q: Query, org: string, p: RungProposal, by: { person: string; approval: string; at: string }): Promise<Move | undefined> {
  await lockTx(q, org);
  const job = d.job ?? JOB, h = (await heldTx(d, q, org, p.duty)).find((x) => x.type === p.type);
  if (!h || h.rung !== p.from || above(h.rung) !== p.to || rank(p.to) > rank(ceilingOf(p.type, job))) return undefined;
  if (h.changed.length) return undefined; // written down first, so that every step in the record starts where the last one ended
  const r = await insert(q, job.manifest.worker, { key: `granted:${by.approval}`, duty: p.duty, type: p.type, from: p.from, to: p.to, why: "granted", detail: `${p.evidence.accepted} of ${p.evidence.cases} right, ${p.evidence.quiet_days} quiet days`, evidence: p.evidence, by: by.person, approval: by.approval, proved: await printOf(q, job, org, p.duty), at: by.at });
  return r.rows[0] ? row(r.rows[0]) : undefined;
}
/** The receipt of something done in our own records, in the same transaction as the act. False: it was done before. */
export const keepReceiptTx = async (q: Query, r: { action_key: string; action: string; params: Record<string, unknown>; at: string }): Promise<boolean> =>
  (await q(`INSERT INTO own_receipts (org_id, action_key, action, params, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING action_key`, [r.action_key, r.action, JSON.stringify(r.params), r.at])).rows.length === 1;
export const receiptTx = async (q: Query, key: string) => (await q(`SELECT * FROM own_receipts WHERE action_key = $1`, [key])).rows[0] as { action_key: string; action: string; params: Record<string, unknown>; at: string } | undefined;
