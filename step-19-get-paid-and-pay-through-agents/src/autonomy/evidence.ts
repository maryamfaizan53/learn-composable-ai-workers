// What a kind of action has shown for itself since its last grant or mistake, counted from the records (step 18). The worker can't
// hand in a number: `assemble` counts here when it asks, and again when a person says yes, and both have to come out the same.
import { above, Evidence, missing, rank, type AutonomyFile, type Rung, type RungProposal } from "../contracts/autonomy.ts";
import type { Query } from "../records/db/types.ts";
import { local } from "../wake/schedule.ts";
import { JOB } from "../role/job.ts";
import { AUTONOMY, ceilingOf, TEAMS } from "./company-file.ts";
import { grantorsOf } from "../contracts/roster.ts";
import { countsFrom, hadBefore, heldTx, movesTx, printOf, type Held, type LedgerDeps, type Move } from "./ledger.ts";
import { PROVED } from "./proved.ts";

export const LINES = "bank.categorise";
const day = (at: string) => local(Date.parse(at), "Asia/Karachi").date;

/** How many pieces of work a person has settled, and how many were right as they were. */
async function settled(q: Query, h: Pick<Held, "duty" | "type">, since: string): Promise<{ cases: number; accepted: number } | undefined> {
  // Only what it was sure of counts: "I don't know" is never a mistake, and never a success either.
  if (h.type === LINES) {
    const r = (await q(`SELECT count(*) AS n, count(*) FILTER (WHERE proposed = category) AS ok FROM bank_lines WHERE sure AND settled_by IS NOT NULL AND settled_at > $1`, [since])).rows[0];
    return { cases: Number(r.n), accepted: Number(r.ok) };
  }
  if (h.type === "payment.propose") {
    const r = (await q(`SELECT count(*) AS n, count(*) FILTER (WHERE v.choice <> 'none') AS ok FROM inbox_reviews v JOIN tasks t ON t.org_id = v.org_id AND t.id = v.task_id WHERE t.duty = $1 AND v.decided_at > $2`, [h.duty, since])).rows[0];
    return { cases: Number(r.n), accepted: Number(r.ok) };
  }
  return undefined; // nobody settles these one by one yet, so nothing is counted, and nothing can be earned from it
}
/** Days on which the duty ran, found nothing for anybody, and interrupted nobody. A day without a run isn't a quiet day. */
async function quietDays(q: Query, duty: string, since: string): Promise<number> {
  const r = (await q(
    `SELECT count(*) AS n FROM (SELECT (at AT TIME ZONE 'Asia/Karachi')::date AS d FROM run_results WHERE duty = $1 AND at > $2 GROUP BY 1 HAVING bool_and(status = 'quiet')) x
     WHERE NOT EXISTS (SELECT 1 FROM inbox_entries i JOIN tasks t ON t.org_id = i.org_id AND t.id = i.task_id WHERE t.duty = $1 AND i.kind = 'notification' AND (i.deliver_at AT TIME ZONE 'Asia/Karachi')::date = x.d)`, [duty, since])).rows[0];
  return Number(r.n);
}
/** With no grant or mistake to count from, the counting began on the day of the duty's first run. */
const firstDay = async (q: Query, duty: string, at: string): Promise<string> => { const f = (await q(`SELECT min(at) AS at FROM run_results WHERE duty = $1`, [duty])).rows[0]?.at; return day(f ? new Date(f).toISOString() : at); };
export const BEGINNING = "2020-01-01T00:00:00.000Z";
export async function evidenceTx(d: LedgerDeps, q: Query, h: Held, moves: readonly Move[], now: { manifest: string; runtime: string }, at: string): Promise<{ evidence: Evidence; since: string }> {
  const last = countsFrom(moves, h.duty, h.type), since = last?.at ?? BEGINNING, n = await settled(q, h, since);
  const p = (d.proved ?? PROVED).filter((x) => x.worker === (d.job ?? JOB).manifest.worker && x.manifest === now.manifest && x.runtime === now.runtime && x.type === h.type).at(-1);
  return { since, evidence: Evidence.parse({ cases: n?.cases ?? 0, accepted: n?.accepted ?? 0, pass_k: p?.pass_k ?? 0, report: p?.report ?? "none for this version on this runtime", quiet_days: await quietDays(q, h.duty, since), window: { from: since === BEGINNING ? await firstDay(q, h.duty, at) : day(since), to: day(at) } }) };
}
export type Assembled = { ok: true; proposal: RungProposal } | { ok: false; why: string[] };
/** The whole suggestion for one rung more, from the records as they are now; or what is missing. */
export async function assembleTx(d: LedgerDeps, q: Query, org: string, a: { duty: string; type: string }, at: string): Promise<Assembled> {
  const no = (...why: string[]): Assembled => ({ ok: false, why }), job = d.job ?? JOB, f: AutonomyFile | undefined = (d.book ?? AUTONOMY).get(org);
  const h = (await heldTx(d, q, org, a.duty)).find((x) => x.type === a.type);
  if (!f || !h) return no("nobody has written this kind of action into the ledger here");
  if (h.changed.length) return no("something about me changed, and it isn't in the ledger yet");
  const to = above(h.rung) as Exclude<Rung, "observe"> | undefined;
  if (!to || rank(to) > rank(ceilingOf(a.type, job))) return no("it is as far as it may ever go");
  const grantors = grantorsOf(TEAMS.get(org), job.manifest.worker, a.type);
  if (!grantors.length) return no("the roster names nobody who may grant it");
  const all = await movesTx(q, job.manifest.worker);
  const { evidence, since } = await evidenceTx(d, q, h, all, await printOf(q, job, org, a.duty), at), had = hadBefore(all, a.duty, a.type);
  // It had this rung until something about it changed: the evals on what it is now are what is asked, not a second trial.
  const back = !!had && rank(to) <= rank(had), why = back ? (evidence.pass_k < f.earns[to].pass_k ? ["its eval cases haven't passed in every run on this version"] : []) : missing(evidence, to, f);
  if (why.length) return no(...why);
  return { ok: true, proposal: { worker: job.manifest.worker, duty: a.duty, type: a.type, from: h.rung, to, evidence, since, grantors } };
}
