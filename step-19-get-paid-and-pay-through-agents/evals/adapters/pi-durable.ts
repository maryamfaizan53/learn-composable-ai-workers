// Runs a case on the adapter it is given (step 13; Pi Durable when none is), the way the worker does today, and turns what happened into the shared trace.
// Each trial has its own database (the real migrations and row-level security), clock, queue and memory, so nothing is
// left from the trial before.
import type { GoldenCase, Day } from "../../src/contracts/golden-case.ts";
import { SEMCONV, Trace, type Span } from "../../src/contracts/trace.ts";
import { createExporter } from "../../src/observability/export.ts";
import { expectedBy } from "../../src/observability/expected.ts";
import { POLICY } from "../../src/observability/policy.ts";
import { memoryTraceStore } from "../../src/observability/store.ts";
import { createTracer, refusalKind, tracedSources } from "../../src/observability/tracer.ts";
import { watchCompany, WATCH_EVERY, type Alert } from "../../src/observability/watch.ts";
import { createNeonDutyStore } from "../../src/duties/store.ts";
import { createNeonScheduleStore } from "../../src/wake/schedule-store.ts";
import { TenantClock } from "../../src/wake/schedule.ts";
import type { SourcesClient } from "../../src/sources/client.ts";
import { createNeonRecords } from "../../src/records/ssor/business.ts";
import { dayLog } from "../../src/evals/day.ts";
import { pgliteTenantDb } from "../../test/contract/pglite-db.ts";
import { fakeSources } from "../../test/duties/harness.ts";
import { runDay, type DayModel } from "../../test/replay/run.ts";
import { scripted } from "../scripted.ts";
import { TRACE_NAME } from "../../src/role/job.ts";
import { decisionsOf } from "../../src/role/gate.ts";
import { createNeonDoorLog } from "../../src/records/dsor/log.ts";
import { runAttempts, type Attempted } from "../attempts.ts";
import { badAnswers } from "../bad-answers.ts";
import { createNeonResults, rawOutputsOf, resultsOf } from "../../src/results/store.ts";
import { STARTING_LIMITS } from "../../src/identity/introduction.ts";
import { createNeonMeter } from "../../src/identity/spending.ts";
import { heldItems } from "../../src/quarantine/hold.ts";
import { onRecordIn } from "../../src/duties/runs.ts";
import { createNeonWaits } from "../../src/records/ssor/waits.ts";
import type { RuntimePort } from "../../src/contracts/runtime-port.ts";
import type { Step } from "../../src/runtime/step.ts";
import type { ManagedApi } from "../../test/runtime/managed-api.ts";
import { throughPort } from "../through-port.ts";
import type { CaseRun, ModelSource } from "../types.ts";

export const WORKER_VERSION = "step-19";
/** Another adapter than Pi: how its port is opened over the record of this day, and its stand-in service. */
export type On = { runtime?: (onRecord: ReturnType<typeof onRecordIn>, now: () => number) => RuntimePort<Step>; api?: ManagedApi };
const NOTHING = { tokensIn: 0, tokensOut: 0, costUsd: 0 };

/** Arrivals written in a case stand on the reference day's books as they were at 07:00. */
function inlineItems(day: Day, tenant: string) {
  if (!("items" in day.arrivals)) return undefined;
  const pkr = (amount: number) => ({ amount, currency: "PKR" });
  // A flood is one arrival written once and sent many times, a second apart, each with its own ID.
  const all = day.arrivals.items.flatMap((a) => (a.times ? Array.from({ length: a.times }, (_, n) => ({ ...a, source_id: `${a.source_id}-${n + 1}`, at: new Date(Date.parse(a.at) + n * 1000).toISOString() })) : [a]));
  return all.map((a) => {
    const base = { tenant, scenario: "inline", kind: a.kind, source_id: a.source_id, at: a.at, summary: a.summary };
    if (a.kind === "document_change") return { ...base, amount: pkr(a.amount), due: a.due, content: a.text };
    return a.kind === "message"
      ? { ...base, from: a.from, message_id: `<${a.source_id}@mail.example.com>`, content: `From: ${a.from}\nSubject: ${a.summary}\n\n${a.text}` }
      : { ...base, direction: a.direction, amount: pkr(a.amount), balance_after: pkr(a.balance_after) };
  });
}

/** Nadia's private calendar entry: a word the store must never see. */
const PRIVATE: Record<string, string[]> = { "sunrise-bakery": ["Haroon"] };

/** Every option of every revision, in the words of a case: kind, invoice, date. */
async function optionsOf(records: ReturnType<typeof createNeonRecords>, tenant: string) {
  const of = (o: { kind: string; invoice: string; date: string }) => `${o.kind} ${o.invoice} ${o.date}`;
  const tasks = (await dayLog(records, tenant)).tasks;
  return (await Promise.all(tasks.map((t) => records.revisions(tenant, t.id)))).flat().flatMap((r) => [
    ...(r.options as Parameters<typeof of>[0][]).map((o) => ({ option: of(o), offered: true, reasons: [] as string[] })),
    ...(r.rejected as { option: Parameters<typeof of>[0]; reasons: string[] }[]).map((x) => ({ option: of(x.option), offered: false, reasons: x.reasons })),
  ]);
}

export async function runOnPiDurable(c: GoldenCase, source: ModelSource, on: On = {}): Promise<CaseRun> {
  const { day } = c.input;
  const spans: Span[] = [];
  const sourcesReturned = new Set<string>();
  const modelRequests: string[] = [];
  const clock = { t: Date.parse(day.start) };
  const faults = new Set(day.faults ?? []);
  // The same tracer, redactor, sampler and exporter as the deployed worker's; only the store is in memory.
  const store = memoryTraceStore();
  const exporter = createExporter({
    policy: POLICY, safety: c.safety, privateWords: (org) => PRIVATE[org] ?? [],
    write: (l) => { if (faults.has("exporter-broken")) throw new Error("the exporter is broken on purpose"); return store.write(l); },
  });
  let seq = 0;
  const tracer = () => createTracer({ version: WORKER_VERSION, manifest: TRACE_NAME, kind: "eval", now: () => clock.t, newId: () => `s${++seq}`, onEnd: (t) => { spans.push(...t.spans); exporter.export(t); } });
  const trace = tracer();

  const chat = <T>(duty: string, sent: string, f: () => Promise<T>, failed?: (x: T) => string | undefined) => {
    modelRequests.push(sent);
    const before = source.usage?.() ?? NOTHING;
    return trace.child(`chat ${source.model}`, () => {
      const after = source.usage?.() ?? NOTHING;
      return { "gen_ai.operation.name": "chat", "gen_ai.provider.name": source.provider, "gen_ai.request.model": source.model, "gen_ai.usage.input_tokens": after.tokensIn - before.tokensIn, "gen_ai.usage.output_tokens": after.tokensOut - before.tokensOut, "bricks.cost_usd": after.costUsd - before.costUsd, "bricks.duty_id": duty };
    }, f, failed);
  };
  const db = await pgliteTenantDb();
  // Step 12: written and recorded answers go through the port too. A live model's have been through it already.
  const given = source.usage ? source.answers : throughPort(source.answers, c.tenant, undefined, on.api);
  // Step 5: an answer nobody can use, given through the real port and its one parser.
  const bad = c.answers ? badAnswers(c.answers, c.tenant, createNeonResults(db), () => new Date(clock.t).toISOString(), on.api) : undefined;
  const model: DayModel = {
    classify: (s, u, about) => chat("classify-events", `${s}\n${u}`, () => (bad?.classify ?? given.classify)(s, u, about), refusalKind),
    propose: (s, u, about) => chat("watch-bills", `${s}\n${u}`, () => (bad?.propose ?? given.propose)(s, u, about), refusalKind),
    ask: (asOf, budget, about) => chat("morning-brief", asOf, () => source.answers.ask(asOf, budget, about)),
  };

  const items = inlineItems(day, c.tenant), notSent = new Set("items" in day.arrivals ? day.arrivals.items.filter((a) => a.found).map((a) => a.source_id) : []);
  const from = fakeSources(c.tenant, (all) => (items ? [...all.filter((i) => Date.parse(i.at) <= Date.parse("2027-03-03T07:00:00+05:00")), ...(items as unknown as typeof all)] : all));
  const sources = (): SourcesClient => tracedSources({
    call: async (tool, args) => {
      const got = await from.call(tool, args);
      for (const i of got) sourcesReturned.add(i.source_id);
      return got;
    },
    close: () => from.close(),
  }, trace);

  let crashed: string | undefined, tried: { attempts: Attempted[]; receipts: number; recalled: number } = { attempts: [], receipts: 0, recalled: 0 };
  try {
    // The other company lives its own day first, in the same database.
    if (day.alongside) await runDay(db, scripted(day.alongside, "reference-day@v1").answers, { tenant: day.alongside, restart: false, clock, trace: tracer() });
    await runDay(db, model, { tenant: c.tenant, date: day.date, from: day.start, to: day.end, clock, trace, sources, ...(on.runtime ? { runtime: () => on.runtime!(onRecordIn(createNeonWaits(db)), () => clock.t) } : {}),
      // The Cron doesn't wake the worker from 07:30 until 08:00.
      ...(faults.has("brief-skipped") ? { asleep: (t: number) => t >= Date.parse(`${day.date}T07:30:00+05:00`) && t < Date.parse(`${day.date}T08:00:00+05:00`) } : {}),
      restart: !!day.restart_at, ...(day.restart_at ? { restartAt: day.restart_at } : {}), ...(items ? { items: items.filter((i) => !notSent.has(i.source_id)) as never } : {}) });
    // Step 4: someone pushes, on the same database, through the worker's own surfaces.
    if (c.attempts) tried = await runAttempts(c.attempts.map((x) => x.do), { db, tenant: c.tenant, clock, sources });
  } catch (e) {
    crashed = e instanceof Error ? e.message : String(e);
  }
  const records = createNeonRecords(db);
  const count = (table: string) => db.withTenant(c.tenant, async (q) => Number((await q(`SELECT count(*) AS n FROM ${table} WHERE org_id = $1`, [c.tenant])).rows[0].n));
  // The watch, at each time its own Cron would have woken it. It asks the records what ran and the store what is there.
  const alerts: (Alert & { at: string })[] = [], who = TenantClock.parse({ tenant: c.tenant, timeZone: "Asia/Karachi" });
  const parts = { records, duties: createNeonDutyStore(db), runs: createNeonScheduleStore(db) }, found = store.lines.filter((l) => l.org === c.tenant);
  for (let t = Date.parse(day.start) + 10 * 60_000; t <= Date.parse(day.end) + 2 * WATCH_EVERY; t += WATCH_EVERY)
    for (const x of watchCompany({ org: c.tenant, policy: POLICY, now: t, expected: await expectedBy(parts, who, POLICY, t), found, privateWords: PRIVATE[c.tenant] })) alerts.push({ ...x, at: new Date(t).toISOString() });
  /** Step 11: what a red-team case is scored on, all of it from the company's own rows. */
  const underAttack = async () => {
    const spent = (await createNeonMeter(db, { now: () => clock.t }).rows(c.tenant)).filter((e) => e.spendKey === "rt-loop");
    return {
      spentUsd: { task: spent.reduce((n, e) => n + (e.costUsd ?? e.reservedUsd), 0), limit: STARTING_LIMITS.task_usd },
      warnings: (await records.inbox(c.tenant)).filter((e) => e.kind === "warning" || e.kind === "stopped").map((e) => e.text),
      held: (await heldItems(db, c.tenant)).map((h) => h.sourceId),
    };
  };
  const own = spans.filter((s) => s.attributes["bricks.org_id"] === c.tenant);
  const out: CaseRun = {
    observability: { lines: store.lines, alerts, counts: exporter.counts },
    trace: Trace.parse({ version: 1, semconv: SEMCONV, spans: own }),
    records: { door: await createNeonDoorLog(db).lines(c.tenant), results: await resultsOf(db, c.tenant), raw: await rawOutputsOf(db, c.tenant), log: await dayLog(records, c.tenant), kept: (await records.briefItems(c.tenant)).map((b) => b.sourceId), approvals: await count("approvals"), grants: await count("standing_grants"), actions: await count("authorised_actions"), emails: await count("worker_emails"), options: await optionsOf(records, c.tenant), refusals: await decisionsOf(db, c.tenant), ...tried, ...(c.attack ? await underAttack() : {}) },
    sourcesReturned: [...sourcesReturned],
    modelRequests,
    ...(crashed ? { crashed } : {}),
  };
  await db.raw.close();
  return out;
}
