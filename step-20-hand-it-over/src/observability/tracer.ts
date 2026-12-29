// Turns the worker's work into the shared trace (src/contracts/trace.ts). It knows no runtime. One tracer belongs to one
// invocation, which handles one run at a time; a run is a root span, and each model or tool call inside it a child.
// It never changes the work: what the work returns or throws comes out as it was, whatever tracing does.
import type { Decision } from "../contracts/authorize.ts";
import { DECISIONS, SEMCONV, type Attributes, type Span, type Trace, type Wake } from "../contracts/trace.ts";

export type RunOf = { org: string; wake: Wake; dutyId?: string; eventId?: string; requestId?: string; userId?: string; arrivedAt?: string; /** Step 16: the trace this run goes on with, from a handoff. */ from?: { traceId: string; parentSpan: string; handoff: string } };
export type Note = Partial<Attributes>;
export interface Tracer {
  run<T>(of: RunOf, f: () => Promise<T>, done?: (x: T) => Note | "nothing"): Promise<T>;
  child<T>(name: string, own: (x: T | undefined) => Note, f: () => Promise<T>, failed?: (x: T) => string | undefined): Promise<T>;
  /** Adds what became known to the run that is under way. */
  note(n: Note): void;
  /** Step 16: where the work is now, for a handoff to carry. Undefined outside a run. */
  here(): { traceId: string; spanId: string } | undefined;
  /** What the gate answered: the run keeps the strictest (step 4). */
  decided(d: Decision): void;
}

/** Without the last digits of a computer's sum: 3.7176840000001903 would look like an amount. */
const tidy = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;
/** The error's name only: its message can quote a value. */
export const errorType = (e: unknown) => (e instanceof Error ? e.name : "Error") || "Error";

export function createTracer(d: { version: string; /** worker/version of the role manifest. */ manifest: string; kind: "live" | "eval"; now: () => number; onEnd: (t: Trace) => void; newId?: () => string }): Tracer {
  const newId = d.newId ?? (() => crypto.randomUUID());
  let open: { of: RunOf; root: Span; spans: Span[]; envelope: Note } | undefined;
  const at = () => new Date(d.now()).toISOString();
  const clean = (n: Note) => Object.fromEntries(Object.entries(n).filter(([, v]) => v !== undefined)) as Note;

  return {
    async run(of, f, done) {
      const outer = open, id = newId(), requestId = of.requestId ?? id;
      const envelope: Note = clean({ "bricks.org_id": of.org, "bricks.user_id": of.userId ?? `worker:${of.org}`, "bricks.request_id": requestId, "bricks.worker.version": d.version, "bricks.manifest.version": d.manifest, "bricks.duty_id": of.dutyId, "bricks.event_id": of.eventId, "bricks.run_kind": d.kind });
      const root: Span = {
        trace_id: of.from?.traceId ?? id, span_id: id, parent_span_id: null, name: `invoke_agent ${of.dutyId ?? "worker"}`, at: at(), duration_ms: 0, status: "ok",
        attributes: { ...envelope, "gen_ai.operation.name": "invoke_agent", "bricks.wake": of.wake, ...(of.from ? { "bricks.handoff.id": of.from.handoff, "bricks.handoff.parent_span": of.from.parentSpan } : {}), ...(of.arrivedAt ? { "bricks.waited_ms": Math.max(0, d.now() - Date.parse(of.arrivedAt)) } : {}) } as Attributes,
      };
      const mine = { of, root, spans: [root], envelope };
      open = mine;
      const began = performance.now();
      let quiet = false;
      try {
        const x = await f();
        const n = done?.(x);
        if (n === "nothing") quiet = true;
        else if (n) Object.assign(root.attributes, clean(n));
        return x;
      } catch (e) {
        root.status = "error";
        root.attributes["error.type"] = errorType(e);
        throw e;
      } finally {
        open = outer;
        root.duration_ms = tidy(performance.now() - began, 1);
        root.attributes["bricks.cost_usd"] = tidy(mine.spans.slice(1).reduce((n, s) => n + (s.attributes["bricks.cost_usd"] ?? 0), 0), 9);
        const again = mine.spans.slice(1).reduce((n, s) => n + (s.attributes["bricks.result.retries"] ?? 0), 0);
        if (again) root.attributes["bricks.result.retries"] = again;
        // The task is often known only at the end, and it links every span of the run.
        const caseId = root.attributes["bricks.case_id"];
        if (caseId) for (const s of mine.spans) s.attributes["bricks.case_id"] = caseId;
        if (!quiet) try { d.onEnd({ version: 1, semconv: SEMCONV, spans: mine.spans }); } catch { /* the run never fails because of its trace; the watch reports the gap */ }
      }
    },
    async child(name, own, f, failed) {
      const run = open;
      if (!run) return f(); // work outside any run, such as reading the setup
      const span: Span = { trace_id: run.root.trace_id, span_id: newId(), parent_span_id: run.root.span_id, name, at: at(), duration_ms: 0, status: "ok", attributes: { ...run.envelope } as Attributes };
      run.spans.push(span);
      const began = performance.now();
      let error: string | undefined, x: Awaited<ReturnType<typeof f>> | undefined;
      try {
        x = await f();
        error = failed?.(x);
        return x;
      } catch (e) {
        error = errorType(e);
        throw e;
      } finally {
        span.duration_ms = tidy(performance.now() - began, 1);
        Object.assign(span.attributes, clean(own(x)), error ? { "error.type": error } : {});
        if (error) span.status = "error";
      }
    },
    note(n) {
      if (open) Object.assign(open.root.attributes, clean(n));
    },
    here: () => open && { traceId: open.root.trace_id, spanId: open.root.span_id },
    decided(x) {
      if (!open) return;
      const a = open.root.attributes, now = x.decision === "deny" ? "refused" : x.decision === "needs_approval" ? "needs-approval" : "allowed";
      const was = a["bricks.authorize.decision"];
      if (!was || DECISIONS.indexOf(now) > DECISIONS.indexOf(was)) a["bricks.authorize.decision"] = now;
    },
  };
}

type Called = { ok: true } | { ok: false; refusal: { kind: string } };
export const refusalKind = (x: Called) => (x.ok ? undefined : x.refusal.kind);

/** The model port with a span for each answer it is asked for. `cost` comes from the price list. */
export function tracedPort<P extends { structured: (...a: any[]) => Promise<any> }>(port: P, trace: Tracer, cost: (provider: string, model: string, tokensIn: number, tokensOut: number) => number): P {
  return {
    ...port,
    structured: (...a: unknown[]) => trace.child("chat", (r: any) => {
      const last = r?.hops?.at(-1), tin = r?.usage?.input ?? 0, tout = r?.usage?.output ?? 0;
      // Refused before any provider was asked: there is no model to name.
      return { "gen_ai.operation.name": "chat", "gen_ai.provider.name": last?.provider ?? "none", "gen_ai.request.model": last?.modelId ?? "none", "gen_ai.usage.input_tokens": tin, "gen_ai.usage.output_tokens": tout, "bricks.result.retries": (r?.hops?.length ?? 0) > 1 ? r.hops.length - 1 : undefined, "bricks.cost_usd": last ? cost(last.provider, last.modelId, tin, tout) : 0 };
    }, () => port.structured(...a), refusalKind),
  };
}

/** A company's sources with a span for each read: the tool's name, never what it returned. */
export function tracedSources<S extends { call: (tool: any, args: any) => Promise<any>; close(): Promise<void> }>(sources: S, trace: Tracer): S {
  return { ...sources, close: () => sources.close(), call: (tool: string, args: unknown) => trace.child(`execute_tool ${tool}`, () => ({ "gen_ai.operation.name": "execute_tool", "gen_ai.tool.name": tool }), () => sources.call(tool, args)) };
}
