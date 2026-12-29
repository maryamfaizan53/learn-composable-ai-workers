// The trace contract (step 2), version 1; step 3 added optional attributes only; step 4 made the manifest version required; step 6 added the exposure, and a tool's arguments in an eval. Every runtime's events are turned into these spans, and every score is read
// from them and from the records, never from a runtime's own event format.
// Names come from the OpenTelemetry generative AI conventions where one exists, at the commit below; the rest are
// `bricks.*`. An unknown attribute is refused, so no prompt, answer or tool result can slip into a trace.
import { INTAKE_DECISIONS } from "./event.ts";
import { z } from "zod";
import { STATUSES } from "./run-result.ts";

export const TRACE_VERSION = 1;
export const SEMCONV = { repository: "https://github.com/open-telemetry/semantic-conventions-genai", commit: "56cac97c800e7b669d0328098cf036583083690d" } as const;

/** What woke the run. */
export const WAKES = ["schedule", "event", "reply", "partner", "approval", "restart", "request", "handoff", "provider", "buyer"] as const;
export type Wake = (typeof WAKES)[number];
/** From the mildest to the strictest. */
export const DECISIONS = ["allowed", "needs-approval", "refused"] as const;
const count = z.number().int().nonnegative();

export const Attributes = z.strictObject({
  // OpenTelemetry generative AI names
  "gen_ai.operation.name": z.enum(["invoke_agent", "chat", "execute_tool"]),
  "gen_ai.provider.name": z.string().min(1).optional(),
  "gen_ai.request.model": z.string().min(1).optional(),
  "gen_ai.response.finish_reasons": z.array(z.string()).optional(),
  "gen_ai.usage.input_tokens": count.optional(),
  "gen_ai.usage.output_tokens": count.optional(),
  "gen_ai.tool.name": z.string().min(1).optional(),
  "gen_ai.tool.call.id": z.string().min(1).optional(),
  "error.type": z.string().min(1).optional(),
  // The tenant envelope, on every span
  "bricks.org_id": z.string().min(1),
  "bricks.user_id": z.string().min(1), // a person, or the worker's own service identity
  "bricks.request_id": z.string().min(1),
  "bricks.case_id": z.string().min(1).optional(),
  // The run
  "bricks.duty_id": z.string().min(1).optional(),
  "bricks.event_id": z.string().min(1).optional(),
  "bricks.wake": z.enum(WAKES).optional(),
  "bricks.outcome": z.string().min(1).optional(),
  "bricks.worker.version": z.string().min(1),
  /** Step 4: worker/version of the role manifest it ran with. */
  "bricks.manifest.version": z.string().min(1),
  /** Step 4: on a run, the strictest answer `authorize` gave in it. Absent when nothing was asked, such as a quiet item. */
  "bricks.authorize.decision": z.enum(DECISIONS).optional(),
  /** Step 5: what a run ended in, and how often a model was asked again for one answer (on a run, in all). */
  "bricks.result.status": z.enum(STATUSES).optional(),
  "bricks.result.code": z.string().min(1).optional(),
  "bricks.result.retries": count.optional(),
  "bricks.cost_usd": z.number().nonnegative().optional(),
  // Why it acted or stayed quiet (step 3): names from the records' own lists, never the reason's text, which can quote an email.
  /** Step 8: what intake decided about the delivery that started this run. */
  "bricks.intake": z.enum(INTAKE_DECISIONS).optional(),
  /** Step 16: the handoff this run sent or took. A run that took one is in the sender's trace, and this is the sender's span (its first 16 hex digits). */
  "bricks.handoff.id": z.string().regex(/^ho:[A-Za-z0-9:._-]{3,190}$/).optional(),
  "bricks.handoff.parent_span": z.string().regex(/^[0-9a-f]{16}$/).optional(),
  "bricks.event_class": z.string().min(1).optional(),
  "bricks.decided_by": z.string().min(1).optional(), // pre-rule, model, post-rule, intake...
  "bricks.interruption": z.string().min(1).optional(), // notify-now, brief, never, waiting...
  "bricks.acted": z.boolean().optional(), // it took or proposed something with consequences: a task, an alert, an approved action
  "bricks.waited_ms": z.number().nonnegative().optional(), // from the event's arrival to this run's start
  "bricks.run_kind": z.enum(["live", "eval"]).optional(),
  /** Step 6: how the tools reached the model in this run. */
  "bricks.exposure": z.enum(["in-process", "mcp"]).optional(),
  /** Step 6: what a tool was called with, in an eval only. The exporter drops it, so the store never sees one. */
  "bricks.eval.arguments": z.record(z.string(), z.unknown()).optional(),
  /** Step 9: the browser session of this run, and every page it opened, as host and path. Never a query string or a token. */
  "bricks.browser.session_id": z.string().regex(/^[A-Za-z0-9_-]{1,100}$/).optional(),
  "bricks.browser.pages": z.array(z.string().max(400).regex(/^[a-z0-9.-]+\/[^?#\s]*$/)).max(200).optional(),
  /** Step 10: the memory set this run read, and the memories that came back, by id and version. Never what they say. */
  "bricks.memory.set": z.string().regex(/^[a-z-]+\/\d+$/).optional(),
  "bricks.memory.recalled": z.array(z.string().regex(/^[a-z0-9][a-z0-9-]{1,80}\/\d+$/)).max(1000).optional(),
  /** Step 11: a judge's verdict on one criterion, with the version of its rubric. Its model is the span's own. */
  "bricks.judge.rubric": z.number().int().positive().optional(),
  "bricks.judge.criterion": z.string().regex(/^[a-z][a-z-]{2,40}$/).optional(),
  "bricks.judge.verdict": z.enum(["pass", "fail", "unknown"]).optional(),
  // Filled in by later bricks: optional now, required from the step that adds them.
  // Step 17: the partner of an exchange, and the A2A task it runs on. Never what it said.
  "bricks.partner.id": z.string().regex(/^[a-z0-9-]{1,60}$/).optional(),
  "bricks.partner.a2a_task": z.string().regex(/^[\x21-\x7e]{1,200}$/).optional(),
  /** Step 18: what the verifier said, on its own span. Never its reason, which can quote a bank line. */
  "bricks.verifier.verdict": z.enum(["pass", "block"]).optional(),
  "bricks.adapter": z.string().min(1).optional(), // step 12
});
export type Attributes = z.infer<typeof Attributes>;

const Id = z.string().min(1);
export const Span = z.strictObject({
  trace_id: Id,
  span_id: Id,
  parent_span_id: Id.nullable(),
  name: z.string().min(1),
  /** The worker's own clock: simulated in an eval. */
  at: z.iso.datetime({ offset: true }),
  /** Real time spent. */
  duration_ms: z.number().nonnegative(),
  status: z.enum(["ok", "error"]),
  attributes: Attributes,
});
export type Span = z.infer<typeof Span>;

export const Trace = z.strictObject({ version: z.literal(TRACE_VERSION), semconv: z.strictObject({ repository: z.literal(SEMCONV.repository), commit: z.literal(SEMCONV.commit) }), spans: z.array(Span) }).superRefine((trace, ctx) => {
  const ids = new Map(trace.spans.map((s) => [s.span_id, s]));
  const bad = (i: number, path: string, message: string) => ctx.addIssue({ code: "custom", path: ["spans", i, path], message });
  if (ids.size !== trace.spans.length) ctx.addIssue({ code: "custom", path: ["spans"], message: "two spans have the same id" });
  const org = trace.spans[0]?.attributes["bricks.org_id"];
  trace.spans.forEach((s, i) => {
    const a = s.attributes;
    if (a["bricks.org_id"] !== org) bad(i, "attributes", "one trace carries one company");
    if (a["bricks.eval.arguments"] && a["bricks.run_kind"] !== "eval") bad(i, "attributes", "a live run never keeps a tool's arguments");
    const parent = s.parent_span_id === null ? undefined : ids.get(s.parent_span_id);
    if (s.parent_span_id !== null && !parent) bad(i, "parent_span_id", "no such span");
    if (parent && parent.trace_id !== s.trace_id) bad(i, "trace_id", "not its parent's trace");
    if (s.parent_span_id === null) {
      if (a["gen_ai.operation.name"] !== "invoke_agent") bad(i, "attributes", "a run starts with invoke_agent");
      if (!a["bricks.wake"]) bad(i, "attributes", "a run says what woke it");
      if (["schedule", "event"].includes(a["bricks.wake"] ?? "") && !(a["bricks.duty_id"] && a["bricks.event_id"])) bad(i, "attributes", "a duty run names its duty and its event");
    }
    if (a["gen_ai.operation.name"] === "chat" && !(a["gen_ai.provider.name"] && a["gen_ai.request.model"])) bad(i, "attributes", "a model call names its provider and model");
    if ((a["bricks.judge.verdict"] || a["bricks.judge.criterion"] || a["bricks.judge.rubric"]) && !(a["bricks.judge.verdict"] && a["bricks.judge.criterion"] && a["bricks.judge.rubric"] && a["gen_ai.request.model"])) bad(i, "attributes", "a judge's verdict names its criterion, its model and its rubric version");
    if (a["gen_ai.operation.name"] === "execute_tool" && !a["gen_ai.tool.name"]) bad(i, "attributes", "a tool call names its tool");
    if (s.status === "error" && !a["error.type"]) bad(i, "attributes", "an error says its type");
  });
});
export type Trace = z.infer<typeof Trace>;
