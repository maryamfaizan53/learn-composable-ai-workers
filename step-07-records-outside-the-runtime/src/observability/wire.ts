// How the deployed worker traces, watches and reads: Cloudflare's own logs are the store. Everything that differs per
// deployment comes from the Worker's env.
import { TRACE_NAME } from "../role/job.ts";
import type { AuditLog } from "../audit/audit.ts";
import type { Authority } from "../records/dsor/authority.ts";
import { catalogEntry, costUsd, Provider } from "../models/catalog.ts";
import { clockOf } from "../triggers/made-up-day.ts";
import { createExporter } from "./export.ts";
import { dashboardPage } from "./dashboard.ts";
import { explainCase, explainRun } from "./explain.ts";
import { POLICY } from "./policy.ts";
import { readTraces, TraceReadRefused, type Reader } from "./read.ts";
import { cloudflareTraceStore, TraceStoreError, type TraceStore } from "./store.ts";
import { summarise } from "./summary.ts";
import { createTracer, type Note, type RunOf, type Tracer } from "./tracer.ts";

export type TraceEnv = {
  CF_VERSION_METADATA?: { id?: string };
  TRACE_SERVICE?: string; // a var: this Worker's own name, so another Worker's lines are never read
  [k: string]: unknown;
};
const str = (x: unknown) => (typeof x === "string" && x ? x : undefined);

/** Only the watch and the reading routes get what reading needs; writing needs no key. */
export type ReadAccess = { accountId?: string; /** May only read Workers Observability. */ readToken?: string };
export function traceStore(env: TraceEnv, access: ReadAccess = {}): TraceStore {
  return cloudflareTraceStore({ ...access, service: str(env.TRACE_SERVICE), offsetMs: Date.now() - clockOf(env)() });
}
/** One for each invocation. The write is one console line, so nothing waits for it. */
export function liveTracer(env: TraceEnv): Tracer {
  const store = traceStore(env);
  const out = createExporter({ policy: POLICY, write: (l) => store.write(l), failed: (error) => console.log(JSON.stringify({ at: "trace-export", failed: error })) });
  return createTracer({ version: env.CF_VERSION_METADATA?.id || "unknown", manifest: TRACE_NAME, kind: "live", now: clockOf(env), onEnd: (t) => out.export(t) });
}
/** A run of an object that lives on its own: the browser, the computer, a conversation. */
export const traced = <T>(env: TraceEnv, of: RunOf, f: (t: Tracer) => Promise<T>, done?: (x: T) => Note | "nothing"): Promise<T> => {
  const t = liveTracer(env);
  return t.run(of, () => f(t), done);
};
export const listPrice = (provider: string, model: string, tokensIn: number, tokensOut: number): number => {
  const p = Provider.safeParse(provider), e = p.success ? catalogEntry(p.data, model) : undefined;
  return e ? costUsd(e, tokensIn, tokensOut) : 0;
};

const text = (body: string, status = 200) => new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
/** GET /traces: the last days' figures. ?case= or ?event= explains one. The company is the reader's, never a parameter. */
export async function tracesRoute(req: Request, env: TraceEnv, access: ReadAccess, d: { authority: Authority; audit: Pick<AuditLog, "record"> }, who: Reader): Promise<Response> {
  const url = new URL(req.url), caseId = url.searchParams.get("case") || undefined, eventId = url.searchParams.get("event") || undefined, now = clockOf(env);
  const days = Number(url.searchParams.get("days") ?? 1);
  if (!Number.isFinite(days) || days <= 0) return text("days must be a number above 0", 400);
  try {
    const lines = await readTraces({ store: traceStore(env, access), policy: POLICY, now, ...d }, who, { from: now() - days * 86_400_000, to: now(), caseId, eventId });
    if (caseId) return text(explainCase(lines, caseId));
    if (eventId) return text(lines.map((l) => explainRun(l)).join("\n") || "No trace is kept for it.");
    return new Response(dashboardPage(summarise(lines), { company: who.companyId, days, alerts: [] }), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'" } });
  } catch (e) {
    if (e instanceof TraceReadRefused) return text(e.message, 403);
    if (e instanceof TraceStoreError) return text(e.message, 503);
    throw e;
  }
}
