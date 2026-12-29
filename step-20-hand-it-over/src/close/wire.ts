// The close worker, put together for a deployed Worker and for a test alike. It has the same bricks as the bills worker and its own
// job. It holds no key of a source, a supplier or a model, so there is nothing it could do beside its checklist.
import { CLOSE_WORKER } from "../stop/name.ts";
import { createNeonDutyStore } from "../duties/store.ts";
import type { HandoffDeps } from "../handoff/deps.ts";
import type { TakeDeps } from "../handoff/take.ts";
import { createNeonIntakeLog } from "../intake/log.ts";
import { createNeonResults } from "../results/store.ts";
import { neonGate } from "../role/gate.ts";
import { runsFor } from "../wake/runs.ts";
import { closeWork } from "./work.ts";

export function closeSide(d: HandoffDeps, o: { serves(orgId: string): boolean; runtime?: Parameters<typeof runsFor>[0]["runtime"] }): TakeDeps {
  return {
    ...d, serves: o.serves, gate: neonGate({ db: d.db, duties: createNeonDutyStore(d.db), now: d.now, ...(d.trace ? { note: d.trace.decided } : {}) }),
    runs: runsFor({ db: d.db, records: d.records, now: d.now, ...(o.runtime ? { runtime: o.runtime } : {}) }),
    arrivals: createNeonIntakeLog(d.db, CLOSE_WORKER), results: createNeonResults(d.db), does: closeWork(d),
  };
}
