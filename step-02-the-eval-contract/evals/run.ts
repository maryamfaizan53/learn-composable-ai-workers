// The eval runner (step 2). Reads every suite, runs each case k times through runCase, scores it from the trace and the
// records, and writes evals/results.json. Every step's own suite is a folder beside evals/cases/golden/.
//
//   npm run evals:run                                         scripted answers: no key, no model, nothing spent
//   npm run evals:run -- --from-recording groq-gateway        the last live answers again
//   npm run evals:run -- --live groq-gateway --budget 0.25    live, with my key and a budget in dollars (both needed)
//                                                             (stopped by the budget or a provider's daily limit, it judges nothing and keeps
//                                                             its answers in a .partial file; the same command goes on from there)
//   npm run evals:run -- --baseline                           also writes evals/report.md and evals/baseline.json
//                                                             (a live baseline is the original one: it is never replaced)
//   npm run evals:run -- --report                             writes evals/report.md only
//   npm run evals:run -- --case ref-0830-oven                 one case
//
//   npm run evals:run -- --live workers-ai --budget 1 --holdout-only
//                                                             the sealed days alone, on my computer: writes evals/holdout-results.json,
//                                                             which --from-recording then adds to the open cases
//
// The holdout is one more case file, outside this repo: HOLDOUT_FILE says where (docs/holdout.md).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { CaseFile, type GoldenCase } from "../src/contracts/golden-case.ts";
import { runOnPiDurable } from "./adapters/pi-durable.ts";
import { continued, recorder, replayed, stopOnce } from "../test/replay/run.ts";
import { reportMarkdown } from "./report.ts";
import { Results, type CaseResult } from "./results.ts";
import { scoreCase } from "./score.ts";
import { scripted } from "./scripted.ts";
import type { CaseRun, Evidence, ModelSource } from "./types.ts";

export const EVALS = new URL("./", import.meta.url);
export const recordingFile = (provider: string) => new URL(`recorded/golden/${provider}.json`, EVALS);
export const loadGate = () => parse(readFileSync(new URL("gate.yaml", EVALS), "utf8"));

/** The one door into any runtime: step 12 adds the runtime port behind it, step 13 a second adapter. */
const ADAPTERS: Record<string, (c: GoldenCase, m: ModelSource) => Promise<CaseRun>> = { "pi-durable": runOnPiDurable };
export function runCase(c: GoldenCase, adapterName: string, model: ModelSource = scriptedFor(c)): Promise<CaseRun> {
  const run = ADAPTERS[adapterName];
  if (!run) throw new Error(`no adapter is called ${adapterName}`);
  return run(c, model);
}
export const scriptedFor = (c: GoldenCase) => scripted(c.tenant, "fixture" in c.input.day.arrivals ? c.input.day.arrivals.fixture : "inline");

const read = (file: URL | string, what: string) => {
  const r = CaseFile.safeParse(parse(readFileSync(file, "utf8")));
  if (!r.success) throw new Error(`${what}: ${r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  return r.data.cases;
};
/** Folders under evals/cases/ in the golden format; Part II's own suites keep theirs until a step converts them. */
export const SUITES = ["golden"];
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
        dutyRuns: roots.length, modelCalls: r.trace.spans.filter((s) => s.attributes["gen_ai.operation.name"] === "chat").length,
        costUsd: roots.reduce((n, s) => n + (s.attributes["bricks.cost_usd"] ?? 0), 0), msPerEvent: roots.filter((s) => s.attributes["bricks.wake"] === "event").map((s) => Math.round(s.duration_ms * 10) / 10),
      };
    }),
  };
}

export type Source = { evidence: Evidence; provider: string; model: string; for: (c: GoldenCase, run: number) => Promise<ModelSource> };
export const SCRIPTED: Source = { evidence: "scripted", provider: "scripted", model: "stand-in", for: async (c) => scriptedFor(c) };

export async function runSuites(cases: GoldenCase[], o: { k: number; adapter?: string; source?: Source; date?: string; onRun?: (c: GoldenCase, run: number, r: CaseRun) => void }): Promise<Results> {
  const adapter = o.adapter ?? "pi-durable", source = o.source ?? SCRIPTED;
  const out: CaseResult[] = [];
  for (const c of cases) {
    const runs: CaseRun[] = [];
    for (let n = 0; n < o.k; n++) {
      const r = await runCase(c, adapter, await source.for(c, n));
      o.onRun?.(c, n, r);
      runs.push(r);
    }
    out.push(toResult(c, runs));
  }
  return Results.parse({ adapter, evidence: source.evidence, provider: source.provider, model: source.model, date: o.date ?? new Date().toISOString().slice(0, 10), k: o.k, cases: out });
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

/**
 * Asks a live model through the model port, stops before the call that would start at or over the budget, keeps every answer.
 * A provider that throws (a daily limit, a refused token) stops the run too: that says nothing about the model. `before` is a
 * stopped run to go on from: what it answered isn't asked again.
 */
export function live(provider: string, model: string, budgetUsd: number, make: (tenant: string) => Promise<ModelSource["answers"]>, usage: NonNullable<ModelSource["usage"]>, before?: GoldenRecording): Source & { recording: GoldenRecording; stopped: () => string | undefined } {
  if (!(budgetUsd > 0)) throw new Error("a live run needs --budget, in dollars, that I approved");
  if (before && (before.provider !== provider || before.model !== model)) throw new Error("the .partial recording is from another model: move it away to start again");
  const recording: GoldenRecording = before ?? { provider, model, recordedAt: new Date().toISOString(), costUsd: 0, runs: [] };
  const spent = recording.costUsd;
  const stop: { why?: string } = {}; // kept here, because the worker's queue retries an error and reports it in its own words
  const guard = <A extends unknown[], T>(f: (...a: A) => Promise<T>) => async (...a: A): Promise<T> => {
    if (usage().costUsd >= budgetUsd) throw new Error(`the run reached its budget of $${budgetUsd}`);
    const x = await f(...a);
    recording.costUsd = spent + usage().costUsd;
    return x;
  };
  return { evidence: "measured", provider, model, recording, stopped: () => stop.why, for: async (c, n) => {
    const answers = ((recording.runs[n] ??= {})[c.tenant] ??= {});
    const m = await make(c.tenant);
    const guarded = stopOnce({ classify: guard(m.classify), propose: guard(m.propose), ask: guard(m.ask) }, stop);
    return { provider, model, usage, answers: c.holdout ? guarded : continued(recorder(guarded, answers), answers) };
  } };
}

async function liveSource(provider: string, budget: number, before?: GoldenRecording) {
  // Loaded only here: nothing else in this file can reach a provider.
  const [{ liveModel, MODEL }, { createMemoryOutboundLog }, { tokenBill }, { sourcesOf }] = await Promise.all([import("../scripts/replay.ts"), import("../src/models/outbound-log.ts"), import("../src/evals/day.ts"), import("../scripts/reference-day-level0.ts")]);
  if (!(provider in MODEL)) throw new Error(`no provider is called ${provider}`);
  const p = provider as keyof typeof MODEL;
  const log = createMemoryOutboundLog();
  return live(p, MODEL[p], budget, (tenant) => liveModel(p, log, () => sourcesOf(tenant), tenant), () => tokenBill(log.rows), before);
}

/**
 * The open cases' live answers are played back; the sealed days' never are, so their own live result is added as it was.
 * It must be from the same model and runtime, measured, and sealed days only.
 */
export function withHoldout(open: Results, held: Results): Results {
  if (held.evidence !== "measured" || held.cases.some((c) => !c.holdout)) throw new Error("the holdout's result must be a live run of the sealed days alone");
  if (held.adapter !== open.adapter || held.provider !== open.provider || held.model !== open.model) throw new Error("the holdout ran on another model or runtime than the open cases");
  if (held.k < open.k) throw new Error(`the holdout ran ${held.k} times, not ${open.k}`);
  return { ...open, cases: [...open.cases.filter((c) => !c.holdout), ...held.cases] };
}

const keep = (name: string, recording: GoldenRecording) => {
  mkdirSync(new URL("recorded/golden/", EVALS), { recursive: true });
  writeFileSync(recordingFile(name), JSON.stringify(recording, null, 1) + "\n");
};
/** The stopped run to go on from. Once it is finished, the recording has the same start time, and a new run starts afresh. */
function unfinished(provider: string): GoldenRecording | undefined {
  const [partial, done] = [`${provider}.partial`, provider].map((n) => (existsSync(recordingFile(n)) ? (JSON.parse(readFileSync(recordingFile(n), "utf8")) as GoldenRecording) : undefined));
  return partial?.recordedAt === done?.recordedAt ? undefined : partial;
}

/** A scripted baseline stands in until the first live one. */
export const mayNotReplace = (r: Results) => r.evidence !== "scripted";

const arg = (f: string) => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : undefined);
async function main() {
  const provider = arg("--live"), only = arg("--case"), baseline = process.argv.includes("--baseline"), sealed = process.argv.includes("--holdout-only");
  if (sealed && (!provider || baseline || only)) throw new Error("--holdout-only is a live run of the sealed days: use it with --live and --budget alone");
  if (sealed && !process.env.HOLDOUT_FILE) throw new Error("HOLDOUT_FILE must say where my open holdout file is, outside this repo");
  const resumes = !!provider && !sealed && !only;
  const before = resumes ? unfinished(provider) : undefined;
  if (before) console.log("going on from the stopped run's answers");
  const asked = provider ? await liveSource(provider, Number(arg("--budget")), before) : undefined;
  const source = asked ?? (arg("--from-recording") ? fromRecording(arg("--from-recording")!) : SCRIPTED);
  // My rule: a drop is measured from the original baseline, so later steps can't move it.
  const old = new URL("baseline.json", EVALS);
  if (baseline && existsSync(old) && mayNotReplace(Results.parse(JSON.parse(readFileSync(old, "utf8"))))) throw new Error("the original live baseline stays: use --report for a new report");
  const heldFile = new URL("holdout-results.json", EVALS), addHeld = !!arg("--from-recording") && !only && existsSync(heldFile);
  let cases = [...(sealed ? [] : loadCases()), ...(addHeld ? [] : loadHoldout(process.env.HOLDOUT_FILE))];
  if (only) cases = cases.filter((c) => c.id === only);
  if (!cases.length) throw new Error(`no case is called ${only}`);
  const k = Number(arg("--k") ?? loadGate().k);
  if (baseline && (only || k < loadGate().k)) throw new Error("a baseline is every case, at least k times");
  if (baseline && source.evidence === "recorded" && !addHeld) throw new Error("the sealed days have no live result yet: run --holdout-only first");
  const ran = await runSuites(cases, { k, source, onRun: (c, n, r) => {
    const why = asked?.stopped();
    if (why) {
      if (resumes) keep(`${provider}.partial`, asked!.recording);
      throw new Error(`Stopped: ${why}\nNothing is judged. ${resumes ? "The answers so far are kept: run the same command again to go on." : "Nothing is written: run the same command again later."}`);
    }
    if (process.argv.includes("--traces") && !c.holdout) {
      mkdirSync(new URL("../traces/", EVALS), { recursive: true });
      writeFileSync(new URL(`../traces/${c.id}-${n + 1}.json`, EVALS), JSON.stringify(r, null, 1));
    }
  } });
  if (asked && !sealed) keep(provider!, asked.recording);
  const results = addHeld ? withHoldout(ran, Results.parse(JSON.parse(readFileSync(heldFile, "utf8")))) : ran;
  for (const c of results.cases) console.log(`${c.runs.every((r) => r.ok) ? "pass" : "FAIL"}  ${c.id}  ${c.runs.filter((r) => r.ok).length}/${c.runs.length}${c.runs.flatMap((r) => r.failed).slice(0, 3).map((f) => `\n        ${f.id}: ${f.detail}`).join("")}`);
  if (sealed) {
    writeFileSync(heldFile, JSON.stringify(results, null, 1) + "\n");
    console.log("written: evals/holdout-results.json (pass or fail and counts; nothing of the days' text)");
    return;
  }
  writeFileSync(new URL("results.json", EVALS), JSON.stringify(results, null, 1) + "\n");
  if (baseline || process.argv.includes("--report")) writeFileSync(new URL("report.md", EVALS), reportMarkdown(results));
  if (baseline) {
    writeFileSync(new URL("baseline.json", EVALS), JSON.stringify(results, null, 1) + "\n");
    console.log("written: evals/report.md and evals/baseline.json");
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  if (process.argv.includes("--holdout-only")) console.error("Don't paste this message in a chat: it may quote a sealed day.");
  process.exit(1);
});
