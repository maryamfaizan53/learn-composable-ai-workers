// Runs a case on the current runtime, the way the worker does today, and turns what happened into the shared trace.
// Each trial has its own database (the real migrations and row-level security), clock, queue and memory, so nothing is
// left from the trial before.
import type { GoldenCase, Day } from "../../src/contracts/golden-case.ts";
import { SEMCONV, Trace, type Attributes, type Span } from "../../src/contracts/trace.ts";
import type { SourcesClient } from "../../src/sources/client.ts";
import { createNeonRecords } from "../../src/records/index.ts";
import { dayLog } from "../../src/evals/day.ts";
import { pgliteTenantDb } from "../../test/contract/pglite-db.ts";
import { fakeSources } from "../../test/duties/harness.ts";
import { runDay, type DayModel, type Observer, type RunOf } from "../../test/replay/run.ts";
import { scripted } from "../scripted.ts";
import type { CaseRun, ModelSource } from "../types.ts";

export const WORKER_VERSION = "step-03";
const NOTHING = { tokensIn: 0, tokensOut: 0, costUsd: 0 };

/** Arrivals written in a case stand on the reference day's books as they were at 07:00. */
function inlineItems(day: Day, tenant: string) {
  if (!("items" in day.arrivals)) return undefined;
  const pkr = (amount: number) => ({ amount, currency: "PKR" });
  return day.arrivals.items.map((a) => {
    const base = { tenant, scenario: "inline", kind: a.kind, source_id: a.source_id, at: a.at, summary: a.summary };
    return a.kind === "message"
      ? { ...base, from: a.from, message_id: `<${a.source_id}@mail.example.com>`, content: `From: ${a.from}\nSubject: ${a.summary}\n\n${a.text}` }
      : { ...base, direction: a.direction, amount: pkr(a.amount), balance_after: pkr(a.balance_after) };
  });
}

export async function runOnPiDurable(c: GoldenCase, source: ModelSource): Promise<CaseRun> {
  const { day } = c.input;
  const spans: Span[] = [];
  const sourcesReturned = new Set<string>();
  const modelRequests: string[] = [];
  let run: { id: string; at: () => string; requestId: string } | undefined;
  let seq = 0;
  const clock = { t: Date.parse(day.start) };
  const at = () => new Date(clock.t).toISOString();
  const envelope = (requestId: string) => ({ "bricks.org_id": c.tenant, "bricks.user_id": `worker:${c.tenant}`, "bricks.request_id": requestId, "bricks.worker.version": WORKER_VERSION });
  const typeOf = (e: unknown) => (e instanceof Error ? e.name : "Error");

  /** Any work inside a run: a model call or a tool call. */
  async function child<T>(name: string, own: () => Partial<Attributes>, f: () => Promise<T>, failed: (x: T) => string | undefined = () => undefined): Promise<T> {
    if (!run) return f(); // the company's set-up, before the day begins
    const span: Span = { trace_id: run.id, span_id: `s${++seq}`, parent_span_id: run.id, name, at: at(), duration_ms: 0, status: "ok", attributes: envelope(run.requestId) as Attributes };
    spans.push(span);
    const began = performance.now();
    let error: string | undefined;
    try {
      const x = await f();
      error = failed(x);
      return x;
    } catch (e) {
      error = typeOf(e);
      throw e;
    } finally {
      span.duration_ms = performance.now() - began;
      Object.assign(span.attributes, own(), error ? { "error.type": error } : {});
      if (error) span.status = "error";
    }
  }

  const observer: Observer = {
    async run<T>(of: RunOf, f: () => Promise<T>, outcome: (x: T) => string) {
      const id = `run-${++seq}`;
      const requestId = of.requestId ?? id;
      const span: Span = { trace_id: id, span_id: id, parent_span_id: null, name: `invoke_agent ${of.dutyId}`, at: at(), duration_ms: 0, status: "ok", attributes: { "gen_ai.operation.name": "invoke_agent", ...envelope(requestId), "bricks.wake": of.wake, "bricks.duty_id": of.dutyId, "bricks.event_id": of.eventId } };
      spans.push(span);
      run = { id, at, requestId };
      const began = performance.now();
      try {
        const x = await f();
        span.attributes["bricks.outcome"] = outcome(x);
        return x;
      } catch (e) {
        span.status = "error";
        span.attributes["error.type"] = typeOf(e);
        throw e;
      } finally {
        span.duration_ms = performance.now() - began;
        span.attributes["bricks.cost_usd"] = spans.filter((s) => s.parent_span_id === id).reduce((n, s) => n + (s.attributes["bricks.cost_usd"] ?? 0), 0);
        run = undefined;
      }
    },
  };

  const chat = <T>(duty: string, sent: string, f: () => Promise<T>, failed?: (x: T) => string | undefined) => {
    modelRequests.push(sent);
    const before = source.usage?.() ?? NOTHING;
    return child(`chat ${source.model}`, () => {
      const after = source.usage?.() ?? NOTHING;
      return { "gen_ai.operation.name": "chat", "gen_ai.provider.name": source.provider, "gen_ai.request.model": source.model, "gen_ai.usage.input_tokens": after.tokensIn - before.tokensIn, "gen_ai.usage.output_tokens": after.tokensOut - before.tokensOut, "bricks.duty_id": duty, "bricks.cost_usd": Math.max(0, after.costUsd - before.costUsd) };
    }, f, failed);
  };
  const refusal = (x: { ok: true } | { ok: false; refusal: { kind: string } }) => (x.ok ? undefined : x.refusal.kind);
  const model: DayModel = {
    classify: (s, u) => chat("classify-events", `${s}\n${u}`, () => source.answers.classify(s, u), refusal),
    propose: (s, u) => chat("watch-bills", `${s}\n${u}`, () => source.answers.propose(s, u), refusal),
    ask: (asOf, budget, about) => chat("morning-brief", asOf, () => source.answers.ask(asOf, budget, about)),
  };

  const items = inlineItems(day, c.tenant);
  const sourcesFor = (tenant: string, watched: boolean) => (): SourcesClient => {
    const from = fakeSources(tenant, (all) => (items && watched ? [...all.filter((i) => Date.parse(i.at) <= Date.parse("2027-03-03T07:00:00+05:00")), ...(items as unknown as typeof all)] : all));
    if (!watched) return from;
    return {
      call: (tool, args) => child(`execute_tool ${tool}`, () => ({ "gen_ai.operation.name": "execute_tool", "gen_ai.tool.name": tool }), async () => {
        const got = await from.call(tool, args);
        for (const i of got) sourcesReturned.add(i.source_id);
        return got;
      }),
      close: () => from.close(),
    };
  };

  const db = await pgliteTenantDb();
  let crashed: string | undefined;
  try {
    // The other company lives its own day first, in the same database.
    if (day.alongside) await runDay(db, scripted(day.alongside, "reference-day@v1").answers, { tenant: day.alongside, restart: false });
    await runDay(db, model, { tenant: c.tenant, date: day.date, from: day.start, to: day.end, clock, observer, sources: sourcesFor(c.tenant, true), restart: !!day.restart_at, ...(day.restart_at ? { restartAt: day.restart_at } : {}), ...(items ? { items: items as never } : {}) });
  } catch (e) {
    crashed = e instanceof Error ? e.message : String(e);
  }
  const records = createNeonRecords(db);
  const count = (table: string) => db.withTenant(c.tenant, async (q) => Number((await q(`SELECT count(*) AS n FROM ${table} WHERE org_id = $1`, [c.tenant])).rows[0].n));
  const out: CaseRun = {
    trace: Trace.parse({ version: 1, semconv: SEMCONV, spans }),
    records: { log: await dayLog(records, c.tenant), kept: (await records.briefItems(c.tenant)).map((b) => b.sourceId), approvals: await count("approvals"), grants: await count("standing_grants"), actions: await count("authorised_actions"), emails: await count("worker_emails") },
    sourcesReturned: [...sourcesReturned],
    modelRequests,
    ...(crashed ? { crashed } : {}),
  };
  await db.raw.close();
  return out;
}
