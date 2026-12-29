// The runtime port, version 1 (step 12): what the company's code asks of a runtime, and what it gets back. It names no runtime.
// `start` and `wake` return when the work of that wake is done. Going to sleep is a call of its own, made only after the record
// says what the run waits for, so the record always knows more than the runtime. (PROVISIONAL, Claude's: NOTES.md, Decisions.)
import { z } from "zod";
import { Attributes } from "./trace.ts";
import { Name } from "./role-contract.ts";
import { AnyRunResult as ResultSchema } from "./run-result.ts";
import { TenantEnvelope } from "./tenant-envelope.ts";

export const PORT_VERSION = 1;
/** What an adapter says of itself, honestly. A manifest that needs one it lacks is refused before anything runs. */
export const CAPABILITIES = [
  "acts-between-model-calls", // our code decides before each model call whether there is another
  "resumes-the-same-run", // a sleeping run is still there, in the runtime's own store, when it is woken
  "waits-for-days", // it can sleep for days at no cost
  "uses-the-model-port", // every model call goes through src/models/, whoever makes the model
] as const;
export const Capability = z.enum(CAPABILITIES);
export type Capability = z.infer<typeof Capability>;

const Id = z.string().min(1).max(512), At = z.iso.datetime({ offset: true });
export const TaskRef = z.strictObject({ id: Id, revision: z.number().int().positive() });
/** What woke it. The ID is the one intake gave the event, so a wake can always be found in the intake log. */
export const WAKE_KINDS = ["event", "schedule", "reply", "approval", "time", "request"] as const;
export const WakeEvent = z.strictObject({ kind: z.enum(WAKE_KINDS), id: Id, at: At });
export type WakeEvent = z.infer<typeof WakeEvent>;

/** One run. It is data, so it can be written down, and it holds no text a model or an email wrote. */
export const RunRequest = z
  .strictObject({
    version: z.literal(PORT_VERSION),
    runId: Id,
    manifest: z.strictObject({ worker: Name, version: z.string().min(1), adapter: Name }),
    /** Who it is for. Built by code from a verified event or sign-in, and the same on every wake. */
    envelope: TenantEnvelope,
    event: WakeEvent,
    /** The task it goes on with. Null: it may open one, or none. */
    task: TaskRef.nullable(),
    budget: z.strictObject({ turns: z.number().int().positive(), seconds: z.number().positive(), usd: z.number().nonnegative() }),
  })
  .refine((r) => r.runId.startsWith(`${r.envelope.orgId}/`), "a run's ID starts with its company");
export type RunRequest = z.infer<typeof RunRequest>;

/** What a sleeping run waits for. The task and its revision are on the record under the same words. */
export const WakeCondition = z.strictObject({ task: TaskRef, for: z.array(z.enum(["event", "approval", "reply"])).min(1), until: At });
export type WakeCondition = z.infer<typeof WakeCondition>;

/** One thing that happened to a run, in the names of the shared trace. Never a word of a prompt or an answer. */
export const RunEvent = z.strictObject({
  runId: Id,
  at: At,
  what: z.enum(["started", "asked", "ended", "stopped", "slept", "woken", "cancelled"]),
  /** For `woken`: was the run still in the runtime's store, or started again from the record? */
  from: z.enum(["session", "record"]).optional(),
  detail: z.string().max(300).optional(),
  attributes: Attributes.partial().strict(),
});
export type RunEvent = z.infer<typeof RunEvent>;

export const Used = z.strictObject({ turns: z.number().int().nonnegative(), tokensIn: z.number().nonnegative(), tokensOut: z.number().nonnegative(), costUsd: z.number().nonnegative() });
export type Used = z.infer<typeof Used>;
type RunResult = z.infer<typeof ResultSchema>;
/** How a wake ended. `result` is the role's own schema (step 5); a chat has none, because a person reads its words. */
export type RunReport<T> = { runId: string; used: Used; result: RunResult | null; value: T; from?: "session" | "record" };

/** A run reached one of its limits. Nothing it had not finished counts, and it is never started again by itself. */
export class RunStopped extends Error {
  readonly by: "turns" | "seconds" | "usd" | "cancelled";
  constructor(by: RunStopped["by"], detail: string) {
    super(detail);
    this.name = "RunStopped";
    this.by = by;
  }
}
/** It was told to sleep, and the record doesn't say what it waits for. */
export class NotOnRecord extends Error {
  override name = "NotOnRecord";
}

/**
 * The work itself: the company's own code, the same for every runtime. It reaches the runtime only through what it is given, and
 * is handed in again on each wake, so no runtime ever keeps it.
 */
export type Work<S, T> = (step: S) => Promise<{ result?: unknown; value: T }>;

export interface RuntimePort<S> {
  readonly name: string;
  readonly capabilities: readonly Capability[];
  start<T>(run: RunRequest, work: Work<S, T>): Promise<RunReport<T>>;
  sleep(runId: string, until: WakeCondition): Promise<void>;
  /** A run the runtime no longer has is started again from the request, which the caller builds from the record. */
  wake<T>(run: RunRequest, work: Work<S, T>): Promise<RunReport<T>>;
  cancel(runId: string, reason: string): Promise<void>;
  events(runId: string): Promise<RunEvent[]>;
}

/** Everything wrong between what a manifest needs and what an adapter can do. Empty: it may start. */
export function unfit(needs: { adapter: string; needs: readonly Capability[] }, port: { name: string; capabilities: readonly Capability[] }): string[] {
  return [
    ...(needs.adapter === port.name ? [] : [`the manifest names the adapter ${needs.adapter}, not ${port.name}`]),
    ...needs.needs.filter((c) => !port.capabilities.includes(c)).map((c) => `${port.name} can't do what the manifest needs: ${c}`),
  ];
}
/** Read by the adapter before anything reaches the caller: a result in any other shape is a fault. */
export const checkedResult = (r: unknown): RunResult | null => (r === undefined || r === null ? null : ResultSchema.parse(r));
