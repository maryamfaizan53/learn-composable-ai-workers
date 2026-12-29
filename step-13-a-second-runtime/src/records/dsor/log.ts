// The door's own book (migrations/042_the_door.sql): decisions, intents and outcomes, only ever added. A line about a task is
// also a line of that task's case file, written in the same transaction.
import { DoorLine, OUTCOMES } from "../../contracts/command.ts";
import type { Query, TenantDb } from "../db/types.ts";
import { caseTx, taskCase } from "../ssor/case-tx.ts";

/** Where the work with this key stands: its last attempt and how that ended. `open`: an intent with no outcome. */
export type Last = { attempt: number; status: (typeof OUTCOMES)[number] | "open" };
export interface DoorLog {
  /** False when somebody else already wrote this attempt's intent. With `q`, the line belongs to that transaction. */
  add(org: string, line: DoorLine, q?: Query): Promise<boolean>;
  last(org: string, key: string): Promise<Last | undefined>;
  lines(org: string): Promise<DoorLine[]>;
}
const lastOf = (mine: Pick<DoorLine, "kind" | "attempt" | "status">[]): Last | undefined => {
  const intent = mine.filter((l) => l.kind === "intent").at(-1);
  if (!intent) return undefined;
  const end = mine.filter((l) => l.kind === "outcome" && l.attempt === intent.attempt).at(-1);
  return { attempt: intent.attempt, status: end ? (end.status as Last["status"]) : "open" };
};

export function createMemoryDoorLog(): DoorLog {
  const all = new Map<string, DoorLine[]>();
  const of = (o: string) => all.get(o) ?? (all.set(o, []), all.get(o)!);
  return {
    async add(o, given) {
      const l = DoorLine.parse(given);
      if (l.kind === "intent" && of(o).some((x) => x.kind === "intent" && x.idempotency_key === l.idempotency_key && x.attempt === l.attempt)) return false;
      of(o).push(l);
      return true;
    },
    last: async (o, key) => lastOf(of(o).filter((l) => l.idempotency_key === key)),
    lines: async (o) => structuredClone(of(o)),
  };
}

const row = ({ org_id: _o, seq: _s, at, ...r }: any): DoorLine => DoorLine.parse({ ...r, ksor: typeof r.ksor === "string" ? JSON.parse(r.ksor) : r.ksor, at: new Date(at).toISOString() });
export function createNeonDoorLog(db: TenantDb): DoorLog {
  return {
    async add(o, given, q) {
      const l = DoorLine.parse(given);
      const write = async (q: Query) => {
        const r = await q(
          `INSERT INTO door_lines (org_id, kind, status, action, idempotency_key, attempt, arguments_hash, subject, revision, reason, ksor, actor, duty, case_id, request_id, at, runtime_adapter, worker_version)
           VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12, $13, $14, $15, $16, $17) ON CONFLICT DO NOTHING RETURNING seq`,
          [l.kind, l.status, l.action, l.idempotency_key, l.attempt, l.arguments_hash, l.subject, l.revision, l.reason, JSON.stringify(l.ksor), l.actor, l.duty, l.case_id, l.request_id, l.at, l.runtime_adapter, l.worker_version],
        );
        if (!r.rows.length) return false;
        if (l.subject.startsWith("task:") && l.kind !== "intent") await caseTx(q, {
          matterId: taskCase(l.subject.slice(5)), type: l.kind === "decision" ? "decision" : "episode", origin: "observed", validAt: l.at, recordedBy: l.actor,
          body: { action: l.action, status: l.status, revision: l.revision, reason: l.reason, ksor: l.ksor, door: String(r.rows[0].seq) },
        }, l);
        return true;
      };
      return q ? write(q) : db.withTenant(o, write);
    },
    last: (o, key) => db.withTenant(o, async (q) => lastOf((await q(`SELECT kind, attempt, status FROM door_lines WHERE idempotency_key = $1 ORDER BY seq`, [key])).rows as DoorLine[])),
    lines: (o) => db.withTenant(o, async (q) => (await q(`SELECT * FROM door_lines ORDER BY seq`)).rows.map(row)),
  };
}
