// What happened to each run, in the names of the shared trace, for `events(runId)`. The same for every adapter, so two runtimes
// can be compared line by line. It lives as long as the adapter: what must outlast it is on the record.
import { RunEvent, type RunRequest } from "../contracts/runtime-port.ts";

const KEPT = 200; // the newest runs; an invocation handles far fewer
export type RunLog = { add(runId: string, e: Omit<RunEvent, "runId" | "at" | "attributes"> & { attributes?: RunEvent["attributes"] }): void; of(runId: string): RunEvent[] };

export function createRunLog(now: () => number): RunLog {
  const runs = new Map<string, RunEvent[]>();
  return {
    add(runId, e) {
      const line = RunEvent.parse({ runId, at: new Date(now()).toISOString(), attributes: {}, ...e }), had = runs.get(runId);
      if (had) had.push(line);
      else {
        runs.set(runId, [line]);
        if (runs.size > KEPT) runs.delete(runs.keys().next().value!);
      }
    },
    of: (runId) => structuredClone(runs.get(runId) ?? []),
  };
}
/** What every line about a run says of whose it is. */
export const whose = (r: RunRequest, adapter: string): RunEvent["attributes"] => ({
  "bricks.org_id": r.envelope.orgId, "bricks.user_id": r.envelope.userId ?? r.envelope.service!, "bricks.request_id": r.envelope.requestId, "bricks.adapter": adapter,
  "bricks.manifest.version": `${r.manifest.worker}/${r.manifest.version}`, "bricks.event_id": r.event.id,
  ...(r.envelope.dutyId ? { "bricks.duty_id": r.envelope.dutyId } : {}), ...(r.task ? { "bricks.case_id": r.task.id } : {}),
});
