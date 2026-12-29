// A gate without a database: the worker is on and its duty active, unless a test says otherwise. Every row it writes is kept.
import { dutyRun, type DecisionRow, type Facts, type GateDeps, type Run } from "../../src/role/gate.ts";

export function memoryGate(facts: Partial<Facts> = {}, now = () => "2027-03-03T08:00:00+05:00"): GateDeps & { rows: DecisionRow[] } {
  const rows: DecisionRow[] = [];
  return { rows, now, facts: async () => ({ worker: "on", duty: "active", role: null, runs_today: 0, ...facts }), record: async (_e, r) => void rows.push(r) };
}
export const memoryRun = (orgId = "sunrise-bakery", dutyId = "watch-bills", gate: GateDeps = memoryGate()): Run => dutyRun(gate, { orgId, dutyId });
