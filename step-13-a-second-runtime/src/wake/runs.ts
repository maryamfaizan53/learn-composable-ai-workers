// The company's runs, put together for the deployed worker and for a simulated day alike: the adapter the manifest names, the
// place where runs sleep (if this host has one), and the record that is asked first.
import { createDutyRuns, onRecordIn, type DutyRuns } from "../duties/runs.ts";
import type { TenantDb } from "../records/db/types.ts";
import type { Records } from "../records/ssor/business.ts";
import { createNeonWaits } from "../records/ssor/waits.ts";
import { JOB } from "../role/job.ts";
import { adapterFor } from "../runtime/index.ts";
import type { Hold } from "../runtime/pi-durable/hold.ts";

export function runsFor(o: { db: TenantDb; records: Records; now(): string; hold?: Hold; /** Tests: an adapter that is already open. */ runtime?: ReturnType<typeof adapterFor> }): DutyRuns & { runtime: ReturnType<typeof adapterFor> } {
  const waits = createNeonWaits(o.db), runtime = o.runtime ?? adapterFor(JOB.manifest, { onRecord: onRecordIn(waits), now: () => Date.parse(o.now()), ...(o.hold ? { hold: o.hold } : {}) });
  return { ...createDutyRuns({ runtime, waits, records: o.records, now: o.now }), runtime };
}
