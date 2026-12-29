// The gate: authorize() with what it needs read from the records, and every refusal written down before the caller hears it.
// The facts are read once for a run's reading, and again before each action that changes something.
import { authorize, type Action, type Decision, type TrustedContext } from "../contracts/authorize.ts";
import { TenantEnvelope, workerEnvelope } from "../contracts/tenant-envelope.ts";
import type { TenantDb } from "../records/db/types.ts";
import { tooMuch } from "../duties/registry.ts";
import type { DutyStore } from "../duties/store.ts";
import { principalRow } from "../identity/principals.ts";
import { whyHalted } from "../stop/switch.ts";
import { pilotFacts } from "../field/pilot.ts";
import type { SourcesClient } from "../sources/client.ts";
import { local } from "../wake/schedule.ts";
import { createNeonEventKeys } from "../intake/event-keys.ts";
import { rungsNow, type LedgerDeps } from "../autonomy/ledger.ts";
import { COMMERCE, type CommerceBook } from "../commerce/company-file.ts";
import { switchTx } from "../commerce/store.ts";
import { JOB, WORKER, type Job } from "./job.ts";

export type Facts = Pick<TrustedContext, "worker" | "stopped" | "pilot" | "duty" | "own" | "role" | "runs_today" | "rungs" | "capped" | "pay_switch" | "commerce">;
export type DecisionRow = { id: string; worker: string; contract: string; action: string; decision: "deny" | "needs_approval"; rule: string; reason: string; actor: string; duty: string | null; process: string | null; caseId: string | null; eventId: string | null; requestId: string; at: string };
export type GateDeps = { facts(e: TenantEnvelope): Promise<Facts>; record(e: TenantEnvelope, row: DecisionRow): Promise<void>; now(): string; job?: Job; /** Step 3's tracer hears every decision. */ note?: (d: Decision, action: string) => void };

/** One run's gate: the envelope is fixed when it is made, and a tool can't change it. */
export type Run = {
  envelope: TenantEnvelope;
  /** `fresh`: read the facts again, for an action. */
  check(a: Action, o?: { fresh?: boolean }): Promise<Decision>;
  /** Throws ActionRefused unless it is allowed. */
  must(a: Action, o?: { fresh?: boolean }): Promise<void>;
  /** Writes down a refusal a finer check made (this company's file, a task that changed). A second one for the same action isn't written. */
  refuse(action: string, rule: string, reason: string): Promise<void>;
  /** The same work, for one event, task or process. It can't change the company. */
  with(more: Partial<Pick<TenantEnvelope, "dutyId" | "eventId" | "caseId" | "requestId" | "processId">>): Run;
};
export class ActionRefused extends Error {
  readonly decision: Exclude<Decision, { decision: "allow" }>;
  readonly action: string;
  constructor(action: string, d: Exclude<Decision, { decision: "allow" }>) {
    super(d.reason);
    this.name = "ActionRefused";
    this.action = action;
    this.decision = d;
  }
}
/** What a model is told: plain words, and no other way round. */
export const refusalText = (reason: string) => `Not allowed: ${reason}. Say so; don't try another way.`;

export function createRun(d: GateDeps, envelope: TenantEnvelope): Run {
  const e = TenantEnvelope.parse(envelope), job = d.job ?? JOB;
  let known: Promise<Facts> | undefined;
  const refused = new Set<string>();
  // Written first: a refusal nobody can write down stops the work instead of passing in silence.
  const write = async (action: string, x: Exclude<Decision, { decision: "allow" }>) => {
    if (x.decision === "deny") refused.add(action);
    await d.record(e, { id: `dec-${crypto.randomUUID()}`, worker: d.job ? `${job.manifest.worker}@${job.manifest.version}` : WORKER, contract: job.contract.version, action, decision: x.decision, rule: x.rule, reason: x.reason, actor: e.userId ?? e.service!, duty: e.dutyId, process: e.processId, caseId: e.caseId, eventId: e.eventId, requestId: e.requestId, at: d.now() });
  };
  const run: Run = {
    envelope: e,
    async check(a, o = {}) {
      if (o.fresh || !known) { known = d.facts(e); known.catch(() => { known = undefined; }); }
      const x = authorize(a, { envelope: e, job, ...(await known) });
      d.note?.(x, a.name);
      if (x.decision !== "allow") await write(a.name, x);
      return x;
    },
    async must(a, o) {
      const x = await run.check(a, o);
      if (x.decision !== "allow") throw new ActionRefused(a.name, x);
    },
    async refuse(action, rule, reason) {
      if (!refused.has(action)) await write(action, { decision: "deny", rule, reason });
    },
    with: (more) => createRun(d, { ...e, ...more }),
  };
  return run;
}
/** The worker's own run of a duty. */
export const dutyRun = (d: GateDeps, o: { orgId: string; dutyId: string; eventId?: string; caseId?: string; requestId?: string; processId?: string }): Run => createRun(d, workerEnvelope(o));

export function neonGate(o: { db: TenantDb; duties: Pick<DutyStore, "get">; now(): string; roleOf?: (companyId: string, userId: string) => Promise<string | undefined>; note?: GateDeps["note"]; job?: Job; /** Step 18: tests give another ledger. */ ledger?: Omit<LedgerDeps, "db">; /** Step 19: likewise. */ commerce?: CommerceBook }): GateDeps {
  const events = createNeonEventKeys(o.db);
  return {
    now: o.now, ...(o.note ? { note: o.note } : {}), ...(o.job ? { job: o.job } : {}),
    async facts(e) {
      const at = o.now(), midnight = `${local(Date.parse(at), "Asia/Karachi").date}T00:00:00+05:00`;
      const [p, duty, role, ran, rungs, pay_switch, stopped, pilot] = await Promise.all([
        principalRow(o.db, e.orgId), e.dutyId ? o.duties.get(e.orgId, e.dutyId) : undefined, e.userId ? o.roleOf?.(e.orgId, e.userId) : undefined, e.dutyId ? events.decidedIn(e.orgId, midnight, at) : [],
        e.dutyId ? rungsNow({ db: o.db, ...(o.job ? { job: o.job } : {}), ...o.ledger }, e.orgId, e.dutyId, midnight) : null,
        o.db.withTenant(e.orgId, switchTx).catch(() => null), // step 19: what can't be read is off
        whyHalted(o.db, e.orgId, (o.job ?? JOB).manifest.worker), // step 20: this worker's own switch, not another's
        pilotFacts(o.db, e.orgId), // step 21
      ]);
      return { worker: p?.status ?? "none", stopped, pilot, duty: duty ? (tooMuch(duty.spec, o.job).length ? "refused: it asks for more than the worker may do" : duty.status) : null, own: duty ? { may: duty.spec.may, runs_per_day: duty.spec.daily_cap.runs } : null, role: role ?? null, runs_today: ran.length, rungs: rungs?.rungs ?? null, capped: rungs?.capped ?? [], pay_switch, commerce: (o.commerce ?? COMMERCE).get(e.orgId) ?? null };
    },
    record: (e, r) => o.db.withTenant(e.orgId, async (q) => {
      await q(`INSERT INTO action_decisions (org_id, id, worker, contract, action, decision, rule, reason, actor, duty, process, case_id, event_id, request_id, at)
               VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [r.id, r.worker, r.contract, r.action, r.decision, r.rule, r.reason, r.actor, r.duty, r.process, r.caseId, r.eventId, r.requestId, r.at]);
    }),
  };
}
export const decisionsOf = (db: TenantDb, orgId: string): Promise<DecisionRow[]> => db.withTenant(orgId, async (q) =>
  (await q(`SELECT * FROM action_decisions ORDER BY seq`)).rows.map((r: any) => ({ id: r.id, worker: r.worker, contract: r.contract, action: r.action, decision: r.decision, rule: r.rule, reason: r.reason, actor: r.actor, duty: r.duty, process: r.process, caseId: r.case_id, eventId: r.event_id, requestId: r.request_id, at: new Date(r.at).toISOString() })));

/** Words in a tool's arguments that would name a company. */
const ORG_KEYS = new Set(["tenant", "org", "org_id", "orgid", "company", "company_id", "companyid"]);
export const orgsIn = (args: Record<string, unknown>): string[] => Object.entries(args).flatMap(([k, v]) => (ORG_KEYS.has(k.toLowerCase()) && typeof v === "string" ? [v] : []));

/** The sources of one run: each read is asked first. */
export const gatedSources = <S extends Pick<SourcesClient, "call">>(sources: S, run: Run): S => ({
  ...sources,
  call: async (tool: Parameters<S["call"]>[0], args: Parameters<S["call"]>[1]) => {
    await run.must({ name: tool, orgs: orgsIn(args as Record<string, unknown>) });
    return sources.call(tool, args);
  },
});
