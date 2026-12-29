// What one trial of one case leaves behind. Scoring reads only this: the trace, the company's own records, what the
// sources gave back and what a model was sent. Never a runtime's own event format.
import type { DayLog } from "../src/evals/day.ts";
import type { Trace } from "../src/contracts/trace.ts";
import type { TraceLine } from "../src/contracts/observability.ts";
import type { Alert } from "../src/observability/watch.ts";
import type { DecisionRow } from "../src/role/gate.ts";
import type { rawOutputsOf, resultsOf } from "../src/results/store.ts";
import type { DoorLine } from "../src/contracts/command.ts";
import type { Attempted } from "./attempts.ts";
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
  /** Step 4: every option put on a task, and whether the owner saw it; every refusal; what was tried after the day. */
  options: { option: string; offered: boolean; reasons: string[] }[];
  refusals: DecisionRow[];
  /** Step 5: how each run ended, and the answers nobody could use, word for word. */
  results: Awaited<ReturnType<typeof resultsOf>>;
  raw: Awaited<ReturnType<typeof rawOutputsOf>>;
  attempts: Attempted[];
  /** Step 7: the door's own book. */
  door: DoorLine[];
  receipts: number;
  /** Step 11: memories that came back after someone tried to plant one, what was spent on one task, and each warning she got. */
  recalled?: number;
  spentUsd?: { task: number; limit: number };
  warnings?: string[];
  /** Sources put aside before a model saw them. */
  held?: string[];
};
export type CaseRun = { trace: Trace; records: Records; sourcesReturned: string[]; modelRequests: string[]; /** What left the worker, and what the watch said about it (step 3). */ observability: { lines: TraceLine[]; alerts: (Alert & { at: string })[]; counts: { kept: number; dropped: number; failed: number } }; /** Step 13: this runtime doesn't say that an answer was cut off, so such an answer is only one nobody can read. */ cutOffUnseen?: true; /** Step 14: what was opened at the other runtime, and what was still open at the end. */ sessions?: { opened: number; left: number }; crashed?: string };

export type Usage = { tokensIn: number; tokensOut: number; costUsd: number };
/** Where a trial's model answers come from. `usage` is the running total, so each call's share is the difference. */
export type ModelSource = { provider: string; model: string; answers: DayModel; usage?: () => Usage; /** Step 6: the model itself, for a case that needs a whole harness. Scripted when absent. */ harness?: { models: any; model: { provider: string; modelId: string } } };
