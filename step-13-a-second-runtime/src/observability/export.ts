// The way out: redact, then sample, then hand one line to the store. A run never waits for it and never fails because of
// it. A failure is counted and logged by name; the watch (watch.ts) finds the trace that isn't there and alerts.
import { TraceLine, type Policy } from "../contracts/observability.ts";
import { Trace } from "../contracts/trace.ts";
import { errorType } from "./tracer.ts";
import { redact } from "./redact.ts";
import { alwaysKept, inSample, runClass } from "./sample.ts";

/** Cloudflare cuts a line at 256 KB, and a cut line is no trace. */
const MAX_BYTES = 240_000;

export type Exporter = { export(t: Trace): void; counts: { kept: number; dropped: number; failed: number } };
export function createExporter(d: { policy: Policy; write: (line: TraceLine) => void | Promise<void>; privateWords?: (org: string) => readonly string[]; safety?: boolean; failed?: (error: string) => void }): Exporter {
  const counts = { kept: 0, dropped: 0, failed: 0 };
  const fail = (e: unknown) => {
    counts.failed++;
    try { d.failed?.(errorType(e)); } catch { /* nothing here may reach the run */ }
  };
  return {
    counts,
    export(raw) {
      try {
        const org = raw.spans[0]!.attributes["bricks.org_id"];
        const trace = Trace.parse(redact(raw, d.policy, d.privateWords?.(org)));
        const root = trace.spans.find((s) => s.parent_span_id === null)!, a = root.attributes;
        const why = alwaysKept(trace, { safety: d.safety });
        if (!why && !inSample(org, a["bricks.event_id"] ?? root.trace_id, d.policy)) return void counts.dropped++;
        const line = TraceLine.parse({ at: "trace", v: 1, org, trace_id: root.trace_id, started: root.at, duty: a["bricks.duty_id"] ?? null, event: a["bricks.event_id"] ?? null, case_id: a["bricks.case_id"] ?? null, run_class: runClass(why), kept_for: why ?? "sample", trace });
        if (JSON.stringify(line).length > MAX_BYTES) throw new RangeError("a trace is too long for one line");
        const sent = d.write(line);
        counts.kept++;
        if (sent instanceof Promise) sent.catch((e) => { counts.kept--; fail(e); });
      } catch (e) {
        fail(e);
      }
    },
  };
}
