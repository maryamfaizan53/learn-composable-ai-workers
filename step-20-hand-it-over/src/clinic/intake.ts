// How the clinic's worker is woken (step 15): through the shared receive(), like every other worker. This file only says which duty
// an event is for. The bakery's queue consumer (src/intake/queue.ts) knows that worker's own duties, so it isn't used here: REUSE.md.
import { START } from "../contracts/authorize.ts";
import { EVENT_VERSION, intakeKey, type WorkerEvent } from "../contracts/event.ts";
import type { DutyRuns } from "../duties/runs.ts";
import type { DutyStore } from "../duties/store.ts";
import { LEASE_MS } from "../intake/event-keys.ts";
import { open, type Envelope } from "../intake/envelope.ts";
import type { IntakeLog } from "../intake/log.ts";
import { receive } from "../intake/receive.ts";
import type { Records } from "../records/ssor/business.ts";
import { sealed, type RoleResult } from "../results/make.ts";
import type { ResultStore } from "../results/store.ts";
import { ActionRefused, dutyRun, gatedSources, type GateDeps } from "../role/gate.ts";
import type { SourcesClient } from "../sources/client.ts";
import { activeStops, whyStopped } from "../stops/stops.ts";
import type { TenantDb } from "../records/db/types.ts";
import { ticks } from "../wake/schedule.ts";
import { DUTIES } from "./duties.ts";
import type { Asks } from "./words.ts";

export type ClinicDeps = {
  db: TenantDb; records: Records; duties: DutyStore; gate: GateDeps; runs: DutyRuns; arrivals: IntakeLog; results: ResultStore; now(): string;
  sourcesFor(orgId: string): Pick<SourcesClient, "call" | "close">;
  /** The model port. Absent: every sentence is code's own. */
  ask?: Asks;
  /** Tests only: stops inside the work, as a crash would. */
  crash?: () => void;
};
/** `held`: not taken now, because something is stopped or switched off; it can be taken later. */
export type Taken = { status: "done" | "duplicate" | "busy" | "held" | "unwanted"; result?: RoleResult; why?: string };

const ROUTES: Record<Envelope["kind"], { source: WorkerEvent["source"]; duty: string | null }> = {
  message: { source: "mail", duty: "match-remittance" },
  calendar_change: { source: "calendar", duty: "claim-batch" },
  document_change: { source: "documents", duty: null },
  bank_row: { source: "bank", duty: null }, // a patient's payment is read by the next morning's brief
};
const iso = (t: string | number) => new Date(t).toISOString();

/** One signed envelope from the clinic's sources. A bad signature or an unknown clinic is refused before anything is read. */
export async function fromQueue(d: ClinicDeps, body: unknown, key: string, isTenant: (t: string) => boolean | Promise<boolean>): Promise<Taken> {
  const o = await open(body, key, isTenant);
  if (!o.ok) return { status: "unwanted", why: o.reason };
  const e = o.envelope, to = ROUTES[e.kind];
  if (!to.duty) return { status: "unwanted", why: "no duty is woken by this" };
  const from = typeof e.item.from === "string" ? e.item.from : "clinic-sources";
  return takeIn(d, { version: EVENT_VERSION, orgId: e.tenant, source: to.source, sender: { verified_by: "signed-envelope", id: from }, eventId: e.source_event_id, type: e.kind.replace("_", "-"), dutyId: to.duty, occurredAt: iso(e.arrived_at), receivedAt: iso(d.now()), late: false, payload: e.item });
}

/** Everything that wakes the worker goes through here. */
export async function takeIn(d: ClinicDeps, event: WorkerEvent): Promise<Taken> {
  const key = intakeKey(event);
  const r = await receive<Taken>({ log: d.arrivals }, event, {
    claim: async (e) => {
      const c = await d.records.events.claim(e.orgId, key, e.dutyId, Date.parse(d.now()), LEASE_MS);
      return c.kind === "claimed" ? "new" : c.status === "done" ? "duplicate" : "busy";
    },
    wake: async (e) => {
      const stopped = whyStopped(await activeStops(d.db, e.orgId, d.now()), e.dutyId, key);
      if (stopped) return { value: { status: "held", why: stopped }, decision: "parked", detail: stopped };
      const run = dutyRun(d.gate, { orgId: e.orgId, dutyId: e.dutyId, eventId: e.eventId }), may = await run.check({ name: START }, { fresh: true });
      if (may.decision !== "allow") return { value: { status: "held", why: may.reason }, decision: "parked", detail: may.reason };
      const notes: string[] = [], spec = (await d.duties.get(e.orgId, e.dutyId))!.spec, sources = d.sourcesFor(e.orgId);
      const result = await d.runs.event<RoleResult>({ orgId: e.orgId, dutyId: e.dutyId, requestId: crypto.randomUUID(), eventKey: key, source: e.eventId, kind: "other", text: "", taskId: `${e.dutyId}:${e.eventId}`, at: iso(d.now()) }, async () => {
        const x = sealed(await DUTIES[e.dutyId]!({ orgId: e.orgId, event: e, key, run, records: d.records, sources: gatedSources(sources, run), ...(d.ask ? { ask: d.ask } : {}), now: d.now, quietHours: spec.quiet_hours, note: (n) => notes.push(n) }).catch((x) => {
          if (x instanceof ActionRefused) return { version: 1, status: "refused", code: "not-allowed", reason: x.message.slice(0, 1000) } as const;
          throw x;
        }));
        d.crash?.();
        return { value: x, result: x };
      });
      await d.records.events.decide(e.orgId, key, { sourceId: e.eventId, summary: `${e.dutyId}: ${e.type}`, arrivedAt: e.occurredAt, decidedAt: iso(d.now()), class: null, by: "code", action: result.status === "quiet" ? "never" : result.status === "completed" && "interrupt" in result.payload && result.payload.interrupt ? "notify-now" : "brief", reasons: notes });
      await d.results.save(e.orgId, { duty: e.dutyId, wake: key, eventId: e.eventId, caseId: null, result }, iso(d.now()));
      await d.records.events.done(e.orgId, key);
      return { value: { status: "done", result } };
    },
  });
  if (r.claimed === "held") return { status: "held", why: "a person stopped the worker, and decides what it still does" };
  return r.value ?? { status: r.claimed === "busy" ? "busy" : "duplicate" };
}

/** How far back a worker that was down looks for a slot it missed. One catch-up a duty, however many it missed. */
const LOOKBACK_MS = 12 * 3600_000;
export async function tick(d: ClinicDeps, orgId: string, timeZone = "Asia/Karachi"): Promise<Taken[]> {
  const now = Date.parse(d.now()), out: Taken[] = [];
  for (const duty of await d.duties.list(orgId)) {
    if (duty.status !== "active" || !duty.spec.schedule) continue;
    const slot = ticks(duty.spec.schedule, { tenant: orgId, timeZone, workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] }, now - LOOKBACK_MS, now).at(-1);
    if (slot === undefined || (await d.records.events.state(orgId, `${duty.id}/schedule/${duty.id}:${iso(slot)}`))?.status === "done") continue;
    out.push(await takeIn(d, { version: EVENT_VERSION, orgId, source: "schedule", sender: { verified_by: "scheduler", id: "clinic-clock" }, eventId: `${duty.id}:${iso(slot)}`, type: "slot", dutyId: duty.id, occurredAt: iso(slot), receivedAt: iso(now), late: now - slot > 15 * 60_000, payload: {} }));
  }
  return out;
}
