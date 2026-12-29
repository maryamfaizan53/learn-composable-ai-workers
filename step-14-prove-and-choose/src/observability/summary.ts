// The figures of the dashboard, from the kept traces. A cost or a count here describes the kept runs: below a sampling
// share of 1 it is not the company's whole bill, which is in the outbound log.
import type { TraceLine } from "../contracts/observability.ts";

/** The nearest-rank percentile; null without a value. */
export const percentile = (xs: number[], p: number) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.max(0, Math.ceil(p * xs.length) - 1)] : null);

export function summarise(lines: TraceLine[]) {
  const roots = lines.map((l) => ({ l, a: l.trace.spans.find((s) => s.parent_span_id === null)!.attributes, ms: l.trace.spans.find((s) => s.parent_span_id === null)!.duration_ms }));
  const count = (xs: string[]) => Object.fromEntries([...new Set(xs)].sort().map((x) => [x, xs.filter((y) => y === x).length]));
  const events = roots.filter((r) => r.a["bricks.wake"] === "event").map((r) => (r.a["bricks.waited_ms"] ?? 0) + r.ms);
  const cost = (rs: typeof roots) => rs.reduce((n, r) => n + (r.a["bricks.cost_usd"] ?? 0), 0);
  return {
    runs: roots.length, wakes: count(roots.map((r) => r.a["bricks.wake"]!)),
    told: roots.filter((r) => r.a["bricks.interruption"] === "notify-now").length,
    heldBack: roots.filter((r) => ["brief", "never", "skipped"].includes(r.a["bricks.interruption"] ?? "")).length,
    errors: count(lines.flatMap((l) => l.trace.spans.flatMap((s) => (s.status === "error" ? [s.attributes["error.type"]!] : [])))),
    decisionMs: { p50: percentile(events, 0.5), p95: percentile(events, 0.95) },
    costUsd: cost(roots),
    duties: [...new Set(roots.map((r) => r.l.duty ?? "conversation"))].sort().map((duty) => { const rs = roots.filter((r) => (r.l.duty ?? "conversation") === duty); return { duty, runs: rs.length, costUsd: cost(rs) }; }),
  };
}
export type Summary = ReturnType<typeof summarise>;
