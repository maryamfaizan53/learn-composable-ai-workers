// Builds a run's request from what code knows already. The limits are the manifest's; a caller may ask for less and not for more.
import { PORT_VERSION, RunRequest, type WakeEvent } from "../contracts/runtime-port.ts";
import type { TenantEnvelope } from "../contracts/tenant-envelope.ts";
import { JOB, runBudget } from "../role/job.ts";

export function requestOf(o: { envelope: TenantEnvelope; event: WakeEvent; task?: { id: string; revision: number }; /** What names the run. A task's run has the task's name, so every wake finds it. */ name?: string; limits?: Partial<RunRequest["budget"]>; adapter?: string }): RunRequest {
  const m = JOB.manifest, b = runBudget(o.envelope.dutyId ?? "request"), less = (k: "turns" | "seconds" | "usd") => Math.min(b[k], o.limits?.[k] ?? b[k]);
  return RunRequest.parse({
    version: PORT_VERSION, runId: `${o.envelope.orgId}/${o.name ?? o.task?.id ?? `${o.event.kind}:${o.event.id}`}`, manifest: { worker: m.worker, version: m.version, adapter: o.adapter ?? m.runtime.adapter },
    envelope: o.envelope, event: { ...o.event, at: new Date(o.event.at).toISOString() }, task: o.task ?? null, budget: { turns: less("turns"), seconds: less("seconds"), usd: less("usd") },
  });
}
