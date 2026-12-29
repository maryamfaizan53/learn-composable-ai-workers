// The bakery and the sweet shop with a worker that earns its rungs (step 18): the real migrations with forced row-level security, the
// real gate reading the real ledger, approvals through the policy with signed proof, and bank lines that a test puts into the feed.
// SIMULATION: every line, person and number is made up.
import type { AutonomyFile, Rung } from "../../src/contracts/autonomy.ts";
import type { Trace } from "../../src/contracts/trace.ts";
import { AUTONOMY, type AutonomyBook } from "../../src/autonomy/company-file.ts";
import type { AutonomyDeps } from "../../src/autonomy/deps.ts";
import { heldBy, movesOf } from "../../src/autonomy/ledger.ts";
import { linesOf } from "../../src/autonomy/lines/book.ts";
import { ownRecords } from "../../src/autonomy/ours.ts";
import { settleLine, type Person } from "../../src/autonomy/people.ts";
import type { Proved } from "../../src/autonomy/proved.ts";
import { categorise, reviewRecord } from "../../src/autonomy/run.ts";
import { confirm, requestChange } from "../../src/duties/duties.ts";
import { AUTONOMY_DUTIES, NADIA as NADIA_ID } from "../../src/duties/nadia.ts";
import { createTracer } from "../../src/observability/tracer.ts";
import { approve, show } from "../../src/records/dsor/policy/approve.ts";
import type { PolicyDeps } from "../../src/records/dsor/policy/authorize.ts";
import { actionsBy } from "../../src/records/dsor/policy/wire.ts";
import { createNeonResults } from "../../src/results/store.ts";
import { neonGate } from "../../src/role/gate.ts";
import { JOB, type Job } from "../../src/role/job.ts";
import { CS, IMRAN, NADIA, policyWorld, SANA, SB, T } from "../policy/world.ts";

export { CS, IMRAN, NADIA, SANA, SB, T };
export const BANK = "bank.categorise", DUTY = "categorise-bank-lines";
export const PASSED: Proved = { worker: "ledger-desk-worker", manifest: JOB.manifest.version, runtime: JOB.manifest.runtime.adapter, type: BANK, pass_k: 1, runs: 3, cases: 20, safety: true, report: "evals/reports/autonomy.md" };
/** The companies' own files, with one kind of action standing somewhere else. */
export const bookAt = (rung: Rung, change: (f: AutonomyFile, org: string) => AutonomyFile = (f) => f, orgs: string[] = [SB, CS]): AutonomyBook => new Map([...AUTONOMY].map(([org, f]) => {
  const g = structuredClone(f);
  if (orgs.includes(org)) for (const w of g.workers) for (const d of w.duties) for (const t of d.types) if (t.type === BANK) Object.assign(t, { rung, carried: rung === "observe" ? null : "a test puts it here" });
  return [org, change(g, org)] as const;
}));
const as = (p: { companyId: string; userId: string; role: string }): Person => ({ orgId: p.companyId, userId: p.userId, role: p.role });

export async function autonomyWorld(o: { book?: AutonomyBook; proved?: Proved[]; job?: Job; duties?: boolean } = {}) {
  const w = await policyWorld(), now = w.d.now, traces: Trace[] = [];
  if (o.duties !== false) for (const who of [NADIA_ID, { orgId: CS, userId: "u-sana", role: "owner" as const }]) for (const x of AUTONOMY_DUTIES) {
    const c = await requestChange(w.duties, who, x.change, x.words);
    if (!c.ok) throw new Error(c.reason);
    await confirm(w.duties, who, c.dutyId, c.version, "haan");
  }
  const trace = createTracer({ version: "autonomy", manifest: `ledger-desk-worker/${JOB.manifest.version}`, kind: "eval", now: () => w.clock.t, onEnd: (t) => traces.push(t) });
  const roleOf = async (org: string, u: string) => w.roles[`${org}/${u}`], sources = { [SB]: (await w.depsFor(SB)).sources, [CS]: (await w.depsFor(CS)).sources } as Record<string, PolicyDeps["sources"]>;
  /** What the worker is and what its ledger says. A test changes it as a release would. */
  const set: { book: AutonomyBook; proved: Proved[]; job: Job; chance: number } = { book: o.book ?? AUTONOMY, proved: o.proved ?? [], job: o.job ?? JOB, chance: 0.99 };
  const deps = (): AutonomyDeps => {
    const ledger = { book: set.book, proved: set.proved, job: set.job };
    return { db: w.db, ...ledger, records: w.records, duties: w.duties, now, trace, chance: () => set.chance, sources: async (org) => sources[org]!, gate: neonGate({ db: w.db, duties: w.duties, now, roleOf, job: set.job, ledger, note: trace.decided }) };
  };
  const policy = async (org: string): Promise<PolicyDeps> => { const d = await w.depsFor(org), ours = ownRecords(deps(), org); return { ...d, gate: deps().gate, ours, actions: actionsBy(d.actions, undefined, undefined, ours) }; };
  let n = 0;
  return {
    ...w, task$: w.task, now, set, deps, policy, traces,
    until: (t: string) => { w.clock.t = Math.max(w.clock.t, Date.parse(t)); },
    line(summary: string, amount: number, x: { org?: string; id?: string; direction?: "debit" | "credit" } = {}) {
      const org = x.org ?? SB, id = x.id ?? `${org === SB ? "sb" : "cs"}-line-${++n}`;
      w.extra[org]!.push({ tool: "bank_transactions", source_id: id, at: now(), summary, content: "", kind: "bank_row", amount: { amount, currency: "PKR" }, direction: x.direction ?? "debit", balance_after: { amount: 400_000, currency: "PKR" } } as never);
      return id;
    },
    /** One run of the duty, kept as the tick keeps it. */
    async run(org = SB) {
      const r = await trace.run({ org, wake: "schedule", dutyId: DUTY }, () => categorise(deps(), org));
      await createNeonResults(w.db).save(org, { duty: DUTY, wake: "schedule", eventId: null, caseId: null, result: r.result }, now());
      return r.counts;
    },
    review: (org = SB) => reviewRecord(deps(), org),
    lines: (org = SB) => linesOf(w.db, org),
    one: async (id: string, org = SB) => (await linesOf(w.db, org, "line_id = $1", [id]))[0]!,
    says: (who: typeof NADIA | typeof IMRAN | typeof SANA, id: string, category: string) => settleLine(deps(), as(who), id, category),
    rung: async (org = SB, type = BANK, duty = DUTY) => (await heldBy(deps(), org, duty)).find((h) => h.type === type)?.rung,
    moves: (org = SB) => movesOf(deps(), org),
    /** The newest open item of this kind; one that offers something first, because older lists stay open while a line on them waits. */
    async task(prefix: string, org = SB) {
      const all = (await w.records.openTasks(org)).filter((t) => t.id.startsWith(prefix)), on = await Promise.all(all.map((t) => w.records.task(org, t.id)));
      return on.filter((t) => t!.latest.options.length).at(-1) ?? on.at(-1);
    },
    /** A person's yes to exactly what the item shows. */
    async yes(who: { companyId: string; userId: string; role: "owner" | "accountant" | "viewer" }, taskId: string) {
      const d = await policy(who.companyId), t = (await w.records.task(who.companyId, taskId))!, option = (t.latest.options[0] as { id: string }).id, s = await show(d, who, taskId, t.currentRevision, option);
      if (!s.ok) return { ok: false as const, reason: s.reason };
      return approve(d, who, { taskId, revision: t.currentRevision, option, hashes: s.actions.map((a) => a.hash) });
    },
    /** A payee that Nadia has filed before: seen by the worker, answered by her. */
    async known(summary: string, amount: number, category: string, times = 2, who: typeof NADIA | typeof SANA = NADIA) {
      for (let i = 0; i < times; i++) { const id = this.line(summary, amount, { org: who.companyId }); await this.run(who.companyId); await this.says(who, id, category); }
    },
    sql: async (t: string, v?: unknown[]) => (await w.db.raw.query(t, v as never[])).rows as Record<string, any>[],
  };
}
export type AutonomyWorld = Awaited<ReturnType<typeof autonomyWorld>>;
