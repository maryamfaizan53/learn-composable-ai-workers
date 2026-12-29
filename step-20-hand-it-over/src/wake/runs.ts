// The company's runs, put together for the deployed worker and for a simulated day alike: the adapter the manifest names for each
// company (step 14), the place where runs sleep (if this host has one), and the record that is asked first.
import { createDutyRuns, onRecordIn, type DutyRuns } from "../duties/runs.ts";
import { runtimeOf, type RoleManifest } from "../contracts/role-manifest.ts";
import type { TenantDb } from "../records/db/types.ts";
import type { Records } from "../records/ssor/business.ts";
import { createNeonWaits } from "../records/ssor/waits.ts";
import { JOB } from "../role/job.ts";
import { adapterFor, ADAPTERS, type Host } from "../runtime/index.ts";

type Port = ReturnType<typeof adapterFor>;
/** What a runtime needs of this deployment: where runs sleep, and the agent that `ant apply` made. */
export type Places = Pick<Host, "hold" | "managed">;
export function runsFor(o: { db: TenantDb; records: Records; now(): string; manifest?: Pick<RoleManifest, "runtime" | "other_runtimes" | "companies">; /** Tests: an adapter that is already open. */ runtime?: Port } & Places): DutyRuns & { runtimeOf(orgId: string): Port } {
  const waits = createNeonWaits(o.db), m = o.manifest ?? JOB.manifest, open = new Map<string, Port>();
  const host: Host = { onRecord: onRecordIn(waits), now: () => Date.parse(o.now()), ...(o.hold ? { hold: o.hold } : {}), ...(o.managed ? { managed: o.managed } : {}) };
  const of = (org: string): Port => {
    if (o.runtime) return o.runtime;
    const r = runtimeOf(m, org), had = open.get(r.adapter) ?? adapterFor({ runtime: r }, host);
    open.set(r.adapter, had);
    return had;
  };
  const adapter = (name: string) => (o.runtime ? undefined : open.get(name) ?? ADAPTERS[name]?.(host));
  return { ...createDutyRuns({ runtimeOf: of, adapter, waits, records: o.records, now: o.now }), runtimeOf: of };
}
