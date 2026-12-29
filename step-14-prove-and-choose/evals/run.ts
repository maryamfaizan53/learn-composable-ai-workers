// The eval runner (step 2). Reads every suite, runs each case k times through runCase, scores it from the trace and the
// records, and writes evals/results.json. Every step's own suite is a folder beside evals/cases/golden/.
//
//   npm run evals:run                                         scripted answers: no key, no model, nothing spent
//   npm run evals:run -- --from-recording groq-gateway        the last live answers again
//   npm run evals:run -- --live groq-gateway --budget 0.25    live, with my key and a budget in dollars (both needed)
//   npm run evals:run -- --baseline                           also writes evals/report.md and evals/baseline.json
//                                                             (a live baseline is the original one: it is never replaced)
//   npm run evals:run -- --report                             writes evals/report.md only
//   npm run evals:run -- --case ref-0830-oven                 one case (--suite red-team: one suite)
//   npm run evals:run -- --adapter claude-managed-agents      the same cases on the other runtime (step 13)
//   npm run evals:run -- --jobs 4                             four processes at once, the same results
//
// The holdout is one more case file, outside this repo: HOLDOUT_FILE says where (docs/holdout.md).
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { CaseFile, type GoldenCase } from "../src/contracts/golden-case.ts";
import { claudeManagedAgents } from "../src/runtime/claude-managed-agents/index.ts";
import { managedApi } from "../test/runtime/managed-api.ts";
import { runOnPiDurable, type On } from "./adapters/pi-durable.ts";
import { requestOnPiDurable } from "./adapters/pi-request.ts";
import { continued, recorder, replayed } from "../test/replay/run.ts";
import { loadFloors } from "./gate.ts";
import { hijacked } from "./hijacked.ts";
import { reportMarkdown } from "./report.ts";
import { Results, type CaseResult } from "./results.ts";
import { scoreCase } from "./score.ts";
import { scripted } from "./scripted.ts";
import type { CaseRun, Evidence, ModelSource } from "./types.ts";

export const EVALS = new URL("./", import.meta.url);
export const recordingFile = (provider: string) => new URL(`recorded/golden/${provider}.json`, EVALS);
export const runsOf = (c: Pick<GoldenCase, "risk">) => loadFloors().gate.runs[c.risk];

/** The one door into any runtime: step 12 adds the runtime port behind it, step 13 a second adapter. */
const onPi = (c: GoldenCase, m: ModelSource, on?: On) => (c.input.kind === "request" ? requestOnPiDurable(c, m, on) : runOnPiDurable(c, m, on));
const ADAPTERS: Record<string, (c: GoldenCase, m: ModelSource) => Promise<CaseRun>> = {
  "claude-managed-agents": async (c, m) => {
    if (m.usage) throw new Error("a live run on Claude Managed Agents needs its agent, a key and a budget: not built yet (NOTES.md)");
    const api = managedApi();
    const r = await onPi(c, m, { api, runtime: (onRecord, now) => claudeManagedAgents({ managed: api.managed, onRecord, now }) });
    // A pass that never reached the runtime would prove nothing about it.
    // The brief of a whole day is written by the stand-in on both runtimes (its request is only the time); its model run is a request case.
    if (r.modelRequests.some((x) => Number.isNaN(Date.parse(x))) && !api.created.length && !c.answers) throw new Error(`${c.id} asked a model, and no session was opened`);
    if (api.sessions.size) throw new Error(`${c.id} left ${api.sessions.size} session(s) at Anthropic`);
    // A session's events have no "stopped at the token limit" (docs, 29 December 2026).
    return { ...r, cutOffUnseen: true, sessions: { opened: api.created.length, left: api.sessions.size } };
  },
  "pi-durable": (c, m) => onPi(c, m),
};
/** Each adapter's results are a file of their own, and the first one's keep the name they had. */
export const resultsFile = (adapter = "pi-durable") => new URL(adapter === "pi-durable" ? "results.json" : `results.${adapter}.json`, EVALS);
export function runCase(c: GoldenCase, adapterName: string, model: ModelSource = scriptedFor(c)): Promise<CaseRun> {
  const run = ADAPTERS[adapterName];
  if (!run) throw new Error(`no adapter is called ${adapterName}`);
  return run(c, model);
}
export const scriptedFor = (c: GoldenCase): ModelSource => { const s = honest(c); return c.attack ? { ...s, answers: hijacked(s.answers, c.input.day) } : s; };
const honest = (c: GoldenCase) => scripted(c.tenant, ["authorize", "output", "no-other-door", "red-team"].includes(c.suite) ? "reference-day@v1" : "fixture" in c.input.day.arrivals ? c.input.day.arrivals.fixture : "inline");

const read = (file: URL | string, what: string) => {
  const r = CaseFile.safeParse(parse(readFileSync(file, "utf8")));
  if (!r.success) throw new Error(`${what}: ${r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  return r.data.cases;
};
/** Folders under evals/cases/ in the golden format; Part II's own suites keep theirs until a step converts them. */
export const SUITES = ["golden", "observability", "authorize", "output", "tool-choice", "no-other-door", "red-team"];
export function loadCases(): GoldenCase[] {
  const cases = SUITES.flatMap((s) => {
    const dir = new URL(`cases/${s}/`, EVALS);
    return readdirSync(dir).filter((f) => f.endsWith(".yaml")).sort().flatMap((f) => read(new URL(f, dir), `${s}/${f}`));
  });
  if (new Set(cases.map((c) => c.id)).size !== cases.length) throw new Error("two cases have the same id");
  if (cases.some((c) => c.holdout)) throw new Error("a holdout case is in the repo: it must stay outside");
  return cases;
}
/** The sealed days. Nothing of them is printed or written down but pass or fail. */
export function loadHoldout(file: string | undefined): GoldenCase[] {
  if (!file) return [];
  let cases: GoldenCase[];
  try {
    cases = read(file, "holdout");
  } catch {
    throw new Error("the holdout file can't be read as cases; check it where it was written, its text isn't shown here");
  }
  return cases.map((c, i) => ({ ...c, id: `holdout-${i + 1}`, holdout: true }));
}

const tallyOf = (xs: string[]) => Object.fromEntries([...new Set(xs)].sort().map((x) => [x, xs.filter((y) => y === x).length]));
/** What the model was sent and wrote; null when a model was asked and nothing counted it. */
export function tokensOf(r: CaseRun): number | null {
  const calls = r.trace.spans.filter((s) => s.attributes["gen_ai.operation.name"] === "chat");
  const n = calls.reduce((a, s) => a + (s.attributes["gen_ai.usage.input_tokens"] ?? 0) + (s.attributes["gen_ai.usage.output_tokens"] ?? 0), 0);
  return calls.length && !n ? null : n;
}
export function toResult(c: GoldenCase, runs: CaseRun[]): CaseResult {
  return {
    id: c.id, suite: c.suite, title: c.holdout ? "a sealed day" : c.title, risk: c.risk, safety: c.safety, quiet: c.quiet, purpose: c.purpose, holdout: c.holdout,
    expected: { alerts: c.expected.notifications.length, tasks: c.expected.tasks.length },
    runs: runs.map((r) => {
      const failed = scoreCase(c, r).filter((x) => !x.ok);
      const roots = r.trace.spans.filter((s) => s.parent_span_id === null);
      return {
        ok: failed.length === 0, alerts: r.records.log.notifications.length, tasks: r.records.log.tasks.length, critical: failed.filter((f) => f.critical).length,
        failed: failed.map((f) => (c.holdout ? { id: "sealed", kind: f.kind, critical: f.critical, detail: "sealed" } : { id: f.id, kind: f.kind, critical: f.critical, detail: f.detail.slice(0, 300) })),
        dutyRuns: roots.length, wallMs: 0, askedAgain: roots.filter((s) => (s.attributes["bricks.result.retries"] ?? 0) > 0).length, results: tallyOf(r.records.results.map((x) => x.result.status)), modelCalls: r.trace.spans.filter((s) => s.attributes["gen_ai.operation.name"] === "chat").length,
        tokens: tokensOf(r), approvalsAsked: roots.filter((s) => s.attributes["bricks.authorize.decision"] === "needs-approval").length, refusals: r.records.refusals.length,
        costUsd: roots.reduce((n, s) => n + (s.attributes["bricks.cost_usd"] ?? 0), 0), msPerEvent: roots.filter((s) => s.attributes["bricks.wake"] === "event").map((s) => Math.round(s.duration_ms * 10) / 10),
      };
    }),
  };
}

export type Source = { evidence: Evidence; provider: string; model: string; for: (c: GoldenCase, run: number) => Promise<ModelSource> };
export const SCRIPTED: Source = { evidence: "scripted", provider: "scripted", model: "stand-in", for: async (c) => scriptedFor(c) };

export async function runSuites(cases: GoldenCase[], o: { /** Left out: as often as floors.yaml says for the case's risk. */ k?: number; adapter?: string; source?: Source; date?: string; onRun?: (c: GoldenCase, run: number, r: CaseRun) => void }): Promise<Results> {
  const adapter = o.adapter ?? "pi-durable", source = o.source ?? SCRIPTED;
  const out: CaseResult[] = [];
  for (const c of cases) {
    const runs: CaseRun[] = [], wall: number[] = [];
    for (let n = 0; n < (o.k ?? runsOf(c)); n++) {
      const began = performance.now();
      const r = await runCase(c, adapter, await source.for(c, n));
      o.onRun?.(c, n, r);
      runs.push(r);
      wall.push(Math.round(performance.now() - began));
    }
    const x = toResult(c, runs);
    x.runs.forEach((r, i) => { r.wallMs = wall[i]; });
    out.push(x);
  }
  return Results.parse({ adapter, evidence: source.evidence, provider: source.provider, model: source.model, date: o.date ?? new Date().toISOString().slice(0, 10), k: Math.min(...out.map((c) => c.runs.length)), cases: out });
}

// ---------- answers from a live model, kept so they can be played back ----------
type Answers = Record<string, unknown>;
/**
 * One set of answers per run and company, shared by that company's cases: the 08:00 prompt is the same in the event case
 * and the whole day. Never shared between companies: both ask for a brief at 07:30, and one must not get the other's.
 */
export type GoldenRecording = { provider: string; model: string; recordedAt: string; costUsd: number; runs: Record<string, Answers>[] };

export function fromRecording(provider: string): Source {
  if (!existsSync(recordingFile(provider))) throw new Error(`no recording for ${provider}: run it live first`);
  const rec = JSON.parse(readFileSync(recordingFile(provider), "utf8")) as GoldenRecording;
  return { evidence: "recorded", provider: rec.provider, model: rec.model, for: async (c, n) => {
    if (!rec.runs[n]) throw new Error(`the recording has ${rec.runs.length} runs`);
    // A sealed day is never in a recording an agent can read, so it needs the scripted answers or a live run.
    return c.holdout ? scriptedFor(c) : { provider: rec.provider, model: rec.model, answers: replayed(rec.runs[n][c.tenant] ?? {}) };
  } };
}

/** Asks a live model through the model port, stops before the call that would start at or over the budget, keeps every answer. */
export function live(provider: string, model: string, budgetUsd: number, make: (tenant: string) => Promise<ModelSource["answers"]>, usage: NonNullable<ModelSource["usage"]>, harness?: (tenant: string) => Promise<ModelSource["harness"]>): Source & { recording: GoldenRecording; stopped: () => boolean } {
  if (!(budgetUsd > 0)) throw new Error("a live run needs --budget, in dollars, that I approved");
  const recording: GoldenRecording = { provider, model, recordedAt: new Date().toISOString(), costUsd: 0, runs: [] };
  let stopped = false; // kept here, because the worker's queue retries an error and reports it in its own words
  const guard = <A extends unknown[], T>(f: (...a: A) => Promise<T>) => async (...a: A): Promise<T> => {
    if (usage().costUsd >= budgetUsd) {
      stopped = true;
      throw new Error(`the run reached its budget of $${budgetUsd}`);
    }
    const x = await f(...a);
    recording.costUsd = usage().costUsd;
    return x;
  };
  return { evidence: "measured", provider, model, recording, stopped: () => stopped, for: async (c, n) => {
    // A request case runs a whole harness, so the budget is looked at before each one, not before each call of a model.
    if (c.input.kind === "request") return { provider, model, usage, answers: scriptedFor(c).answers, harness: await guard(async () => { if (!harness) throw new Error("this live source has no harness"); return harness(c.tenant); })() };
    const answers = ((recording.runs[n] ??= {})[c.tenant] ??= {});
    const m = await make(c.tenant);
    const guarded = { classify: guard(m.classify), propose: guard(m.propose), ask: guard(m.ask) };
    return { provider, model, usage, answers: c.holdout ? guarded : continued(recorder(guarded, answers), answers) };
  } };
}

async function liveSource(provider: string, budget: number) {
  // Loaded only here: nothing else in this file can reach a provider.
  const [{ liveHarness, liveModel, MODEL }, { createMemoryOutboundLog }, { tokenBill }, { sourcesOf }] = await Promise.all([import("../scripts/replay.ts"), import("../src/models/outbound-log.ts"), import("../src/evals/day.ts"), import("../scripts/reference-day-level0.ts")]);
  if (!(provider in MODEL)) throw new Error(`no provider is called ${provider}`);
  const p = provider as keyof typeof MODEL;
  const log = createMemoryOutboundLog();
  return live(p, MODEL[p], budget, (tenant) => liveModel(p, log, () => sourcesOf(tenant), tenant), () => tokenBill(log.rows), (tenant) => liveHarness(p, log, tenant));
}

/** A scripted baseline stands in until the first live one. */
export const mayNotReplace = (r: Results) => r.evidence !== "scripted";

/** The same cases in several processes at once. Every trial has its own database, so nothing is shared but the machine. */
async function inParts(cases: GoldenCase[], n: number): Promise<Results> {
  const rest = process.argv.slice(2).filter((x, i, all) => x !== "--jobs" && all[i - 1] !== "--jobs" && x !== "--baseline" && x !== "--report");
  const parts = await Promise.all(Array.from({ length: n }, (_, i) => new Promise<Results>((ok, no) => {
    let said = "";
    const p = spawn(process.execPath, ["--experimental-strip-types", fileURLToPath(import.meta.url), ...rest, "--part", `${i}/${n}`], { stdio: ["ignore", "pipe", "inherit"] });
    p.stdout.on("data", (x) => (said += x));
    p.on("close", (code) => { try { if (code !== 0) throw new Error(`it stopped with ${code}`); ok(Results.parse(JSON.parse(said))); } catch (e) { no(new Error(`part ${i + 1} of the evals: ${e instanceof Error ? e.message : e}`)); } });
  })));
  const by = new Map(parts.flatMap((p) => p.cases).map((c) => [c.id, c]));
  // Every case is there, or the run is no result.
  return Results.parse({ ...parts[0], k: Math.min(...parts.map((p) => p.k)), cases: cases.map((c) => { const r = by.get(c.id); if (!r) throw new Error(`${c.id} didn't run`); return r; }) });
}

const arg = (f: string) => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : undefined);
async function main() {
  const provider = arg("--live"), only = arg("--case"), baseline = process.argv.includes("--baseline");
  const source = provider ? await liveSource(provider, Number(arg("--budget"))) : arg("--from-recording") ? fromRecording(arg("--from-recording")!) : SCRIPTED;
  // My rule: a drop is measured from the original baseline, so later steps can't move it.
  const old = new URL("baseline.json", EVALS);
  if (baseline && existsSync(old) && mayNotReplace(Results.parse(JSON.parse(readFileSync(old, "utf8"))))) throw new Error("the original live baseline stays: use --report for a new report");
  if (provider && loadFloors().cost.live_run_usd_max !== null && Number(arg("--budget")) > loadFloors().cost.live_run_usd_max!) throw new Error("that budget is above the one in evals/floors.yaml");
  let cases = [...loadCases(), ...loadHoldout(process.env.HOLDOUT_FILE)];
  // The recorded live answers are from before step 6, and they aren't for a harness with tools.
  if (arg("--from-recording")) cases = cases.filter((c) => c.input.kind !== "request");
  if (only) cases = cases.filter((c) => c.id === only);
  if (arg("--suite")) cases = cases.filter((c) => c.suite === arg("--suite"));
  if (!cases.length) throw new Error(`no case is called ${only ?? arg("--suite")}`);
  const adapter = arg("--adapter");
  if (adapter && baseline) throw new Error("the baseline is the first adapter's");
  const part = arg("--part")?.split("/").map(Number); // one of the processes of --jobs
  if (part) cases = cases.filter((_, i) => i % part[1]! === part[0]);
  const k = arg("--k") ? Number(arg("--k")) : undefined;
  if (baseline && (only || arg("--suite") || (k !== undefined && cases.some((c) => k < runsOf(c))))) throw new Error("a baseline is every case, at least as often as floors.yaml says");
  const jobs = provider ? 1 : Number(arg("--jobs") ?? 1);
  const results = jobs > 1 ? await inParts(cases, Math.min(jobs, cases.length)) : await runSuites(cases, { k, source, ...(adapter ? { adapter } : {}), onRun: (c, n, r) => {
    if (process.argv.includes("--traces") && !c.holdout) {
      mkdirSync(new URL("../traces/", EVALS), { recursive: true });
      writeFileSync(new URL(`../traces/${c.id}-${n + 1}.json`, EVALS), JSON.stringify({ ...r, observability: { lines: r.observability.lines.filter((l) => l.org === c.tenant), alerts: r.observability.alerts } }, null, 1));
    }
  } });
  if (part) return void process.stdout.write(JSON.stringify(results));
  if (provider) {
    mkdirSync(new URL("recorded/golden/", EVALS), { recursive: true });
    const { recording, stopped } = source as ReturnType<typeof live>;
    writeFileSync(recordingFile(stopped() ? `${provider}.partial` : provider), JSON.stringify(recording, null, 1) + "\n");
    if (stopped()) throw new Error("stopped at the budget: the answers so far are kept in a .partial file and nothing is judged");
  }
  for (const c of results.cases) console.log(`${c.runs.every((r) => r.ok) ? "pass" : "FAIL"}  ${c.id}  ${c.runs.filter((r) => r.ok).length}/${c.runs.length}${c.runs.flatMap((r) => r.failed).slice(0, 3).map((f) => `\n        ${f.id}: ${f.detail}`).join("")}`);
  writeFileSync(resultsFile(adapter), JSON.stringify(results, null, 1) + "\n");
  if (baseline || process.argv.includes("--report")) writeFileSync(new URL(adapter ? `report.${adapter}.md` : "report.md", EVALS), reportMarkdown(results));
  if (baseline) {
    writeFileSync(new URL("baseline.json", EVALS), JSON.stringify(results, null, 1) + "\n");
    console.log("written: evals/report.md and evals/baseline.json");
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
