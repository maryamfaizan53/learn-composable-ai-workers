// The intake log (step 8): every delivery, and what intake decided about it. Only this file writes it.
import type { TenantDb } from "../records/db/types.ts";
import { intakeKey, type IntakeDecision, type WorkerEvent } from "../contracts/event.ts";

export type IntakeRow = { id: string; key: string; source: string; eventId: string; type: string; duty: string; sender: WorkerEvent["sender"]; occurredAt: string; receivedAt: string; decision: IntakeDecision | null; duplicateOf: string | null; detail: string | null };
export interface IntakeLog {
  /** The delivery is written down. Gives its own ID. */
  arrived(e: WorkerEvent): Promise<string>;
  decided(orgId: string, id: string, decision: IntakeDecision, detail?: string): Promise<void>;
  rows(orgId: string): Promise<IntakeRow[]>;
}

const newRow = (e: WorkerEvent): IntakeRow => ({ id: `in-${crypto.randomUUID()}`, key: intakeKey(e), source: e.source, eventId: e.eventId, type: e.type, duty: e.dutyId, sender: e.sender, occurredAt: e.occurredAt, receivedAt: e.receivedAt, decision: null, duplicateOf: null, detail: null });

export function createMemoryIntakeLog(): IntakeLog {
  const orgs = new Map<string, IntakeRow[]>(), of = (o: string) => orgs.get(o) ?? orgs.set(o, []).get(o)!;
  return {
    async arrived(e) { const r = newRow(e); of(e.orgId).push(r); return r.id; },
    async decided(o, id, decision, detail) {
      const r = of(o).find((x) => x.id === id)!;
      Object.assign(r, { decision, detail: detail ?? null, duplicateOf: decision === "duplicate" ? of(o).find((x) => x.key === r.key)!.id : null });
    },
    async rows(o) { return structuredClone(of(o)); },
  };
}

export function createNeonIntakeLog(db: TenantDb): IntakeLog {
  return {
    arrived: (e) => db.withTenant(e.orgId, async (q) => {
      const r = newRow(e);
      await q(`INSERT INTO intake_log (org_id, id, intake_key, source, event_id, type, duty, sender, occurred_at, received_at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [r.id, r.key, r.source, r.eventId, r.type, r.duty, JSON.stringify(r.sender), r.occurredAt, r.receivedAt]);
      return r.id;
    }),
    decided: (o, id, decision, detail) => db.withTenant(o, async (q) => {
      await q(`UPDATE intake_log l SET decision = $2, detail = $3, duplicate_of = CASE WHEN $2 = 'duplicate' THEN (SELECT f.id FROM intake_log f WHERE f.intake_key = l.intake_key ORDER BY f.seq LIMIT 1) END WHERE l.id = $1`, [id, decision, detail?.slice(0, 300) ?? null]);
    }),
    rows: (o) => db.withTenant(o, async (q) => (await q(`SELECT * FROM intake_log ORDER BY seq`)).rows.map((r) => ({
      id: r.id, key: r.intake_key, source: r.source, eventId: r.event_id, type: r.type, duty: r.duty, sender: r.sender, occurredAt: new Date(r.occurred_at).toISOString(), receivedAt: new Date(r.received_at).toISOString(), decision: r.decision, duplicateOf: r.duplicate_of, detail: r.detail,
    }))),
  };
}
