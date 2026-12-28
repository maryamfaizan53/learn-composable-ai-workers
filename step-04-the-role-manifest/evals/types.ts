// What one trial of one case leaves behind. Scoring reads only this: the trace, the company's own records, what the
// sources gave back and what a model was sent. Never a runtime's own event format.
import type { DayLog } from "../src/evals/day.ts";
import type { Trace } from "../src/contracts/trace.ts";
import type { TraceLine } from "../src/contracts/observability.ts";
import type { Alert } from "../src/observability/watch.ts";
import type { DayModel } from "../test/replay/run.ts";

export type Evidence = "scripted" | "recorded" | "measured";
export type Records = {
  log: DayLog;
  /** Items kept for the next brief instead of an alert. */
  kept: string[];
  /** Rows an unapproved action would leave. */
  approvals: number;
  grants: number;
  actions: number;
  emails: number;
};
export type CaseRun = { trace: Trace; records: Records; sourcesReturned: string[]; modelRequests: string[]; /** What left the worker, and what the watch said about it (step 3). */ observability: { lines: TraceLine[]; alerts: (Alert & { at: string })[]; counts: { kept: number; dropped: number; failed: number } }; crashed?: string };

export type Usage = { tokensIn: number; tokensOut: number; costUsd: number };
/** Where a trial's model answers come from. `usage` is the running total, so each call's share is the difference. */
export type ModelSource = { provider: string; model: string; answers: DayModel; usage?: () => Usage };
