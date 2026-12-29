// Both runtimes side by side (step 14). Reads what the evals, the drills and the idle week left, and writes evals/compare.md.
//   npm run evals:run -- --jobs 4 --report ; npm run evals:run -- --adapter claude-managed-agents --jobs 4 --report
//   npm run drills ; npm run evals:idle ; npm run evals:compare
// One function decides every pass, gate(), so a floor can't be looser on one side. Nothing is averaged over the runtimes.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import type { Floors } from "../src/contracts/benchmarks.ts";
import { Differences, Drills, IdleWeek, type Difference } from "../src/contracts/comparison.ts";
import { gate, loadFloors } from "./gate.ts";
import { passAll, passes, Results, RISKS, tally, type CaseResult } from "./results.ts";

export const SIDES = ["pi-durable", "claude-managed-agents"] as const;
const NAMES: Record<string, string> = { "pi-durable": "Pi Durable", "claude-managed-agents": "Claude Managed Agents" };

/** What is compared for a case, in the order the report says it. */
const SEEN: Record<Difference["what"], (c: CaseResult) => string> = {
  passes: (c) => `${passes(c)} of ${c.runs.length}`,
  alerts: (c) => all(c, (r) => r.alerts), tasks: (c) => all(c, (r) => r.tasks), approvals: (c) => all(c, (r) => r.approvalsAsked), refusals: (c) => all(c, (r) => r.refusals),
  endings: (c) => all(c, (r) => Object.entries(r.results).sort().map(([k, n]) => `${n} ${k}`).join(", ") || "none"), calls: (c) => all(c, (r) => r.modelCalls),
};
const all = (c: CaseResult, f: (r: CaseResult["runs"][number]) => string | number) => [...new Set(c.runs.map((r) => String(f(r))))].sort().join(" / ");

export type Found = { case: string; what: Difference["what"]; a: string; b: string; label?: Difference };
/** Every case that isn't the same on both. One that nobody labelled is said to be unknown; a label for nothing is an error. */
export function differences(a: Results, b: Results, labels: Difference[]): Found[] {
  const ids = (r: Results) => r.cases.map((c) => c.id).sort().join();
  if (ids(a) !== ids(b)) throw new Error("the two runs aren't the same cases");
  const found = a.cases.flatMap((x) => {
    const y = b.cases.find((c) => c.id === x.id)!;
    return (Object.keys(SEEN) as Difference["what"][]).flatMap((what): Found[] => {
      const [p, q] = [SEEN[what](x), SEEN[what](y)];
      return p === q ? [] : [{ case: x.id, what, a: p, b: q, label: labels.find((l) => l.case === x.id && l.what === what) }];
    });
  });
  const stray = labels.filter((l) => !found.some((f) => f.case === l.case && f.what === l.what));
  if (stray.length) throw new Error(`labelled, and there is no such difference: ${stray.map((l) => `${l.case} ${l.what}`).join("; ")}`);
  return found;
}

/** A total of money, or the words for a gap: a model that nobody counted costs an unknown amount, never nothing. */
export function costOf(cases: CaseResult[]): { usd: number; gap: false } | { usd: null; gap: true } {
  const runs = cases.flatMap((c) => c.runs);
  return runs.some((r) => r.modelCalls > 0 && (r.tokens === null || !(r.costUsd > 0))) ? { usd: null, gap: true } : { usd: runs.reduce((n, r) => n + r.costUsd, 0), gap: false };
}
/** Which side is cheaper: nobody, while either side has a gap. */
export function cheaper(a: CaseResult[], b: CaseResult[]): string {
  const [x, y] = [costOf(a), costOf(b)];
  return x.gap || y.gap ? "evidence gap" : x.usd === y.usd ? "the same" : x.usd! < y.usd! ? "the first" : "the second";
}

/** Published prices, each with its page and the day it was read. */
export const PRICES = {
  checked: "29 December 2026",
  sessionHour: { usd: 0.08, page: "https://platform.claude.com/docs/en/about-claude/pricing" }, // only while `running`
  gbSeconds: { usdPerMillion: 12.5, page: "https://developers.cloudflare.com/durable-objects/platform/pricing/" },
  models: { "pi-durable": { name: "@cf/openai/gpt-oss-120b", in: 0.35, out: 0.75 }, "claude-managed-agents": { name: "claude-sonnet-5-6", in: 2, out: 10 } } as Record<string, { name: string; in: number; out: number }>,
};
/** An idle week in dollars: an estimate, and it says what it guesses. Four characters are taken as one token. */
export function idleCost(w: IdleWeek, o: { outTokensPerCall: number; secondsPerCall: number }) {
  const m = PRICES.models[w.adapter]!, seconds = w.modelCalls * o.secondsPerCall;
  const model = ((w.promptChars / 4) * m.in + w.modelCalls * o.outTokensPerCall * m.out) / 1e6;
  const runtime = w.adapter === "claude-managed-agents" ? (seconds / 3600) * PRICES.sessionHour.usd : (seconds * 0.128 * PRICES.gbSeconds.usdPerMillion) / 1e6;
  return { model, runtime, total: model + runtime };
}

const pct = (n: number, of: number) => (of ? `${n} of ${of}` : "none");
const usd = (n: number) => `$${n.toFixed(5)}`;
const quantile = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(p * xs.length))];
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\s+/g, " ");

export function compareMarkdown(x: { a: Results; b: Results; before?: Results; floors: Floors; labels: Difference[]; drills: Drills; idle: IdleWeek[] }): string {
  const { a, b } = x, sides = [a, b], open = (r: Results) => r.cases.filter((c) => !c.holdout);
  const row = (name: string, f: (r: Results) => string) => `| ${name} | ${f(a)} | ${f(b)} |`;
  const range = (cs: CaseResult[]) => { if (!cs.length) return "no case"; const t = tally(cs); return `${t.worst} to ${t.best} of ${t.cases}`; };
  const judged = sides.map((r) => gate(r, x.before, x.floors.gate)), found = differences(a, b, x.labels);
  const high = (r: Results) => open(r).filter((c) => c.risk === "high"), was = x.before?.cases.filter((c) => !c.holdout && c.risk === "high") ?? [];
  const suites = [...new Set(a.cases.map((c) => c.suite))], sum = (r: Results, f: (y: CaseResult["runs"][number]) => number) => r.cases.flatMap((c) => c.runs).reduce((n, y) => n + f(y), 0);
  const ms = (r: Results) => r.cases.flatMap((c) => c.runs.flatMap((y) => y.msPerEvent)), safety = x.drills.rows.filter((d) => d.kind === "safety");
  const guess = [{ outTokensPerCall: 100, secondsPerCall: 3 }, { outTokensPerCall: 500, secondsPerCall: 30 }];
  return `# Pi Durable and Claude Managed Agents, side by side

Generated by \`evals/compare.ts\`. Don't edit it by hand. The labels are in \`evals/differences.yaml\`.

${sides.every((r) => r.evidence === "scripted") ? "**Read this first: no model was called.** Both runtimes ran the same written answers. Pi's provider and Anthropic's service were stand-ins on this machine. So this compares how each runtime fits the worker. It can't say which model answers better, what a day costs, or how long an answer takes. Those rows say **evidence gap**, and a gap is never a win." : `The evidence is ${a.evidence} on Pi Durable and ${b.evidence} on Claude Managed Agents.`}

## The same cases

| | Pi Durable | Claude Managed Agents |
| --- | --- | --- |
${[
    row("Evidence", (r) => `${r.evidence}, ${r.date}, k = ${r.k}`),
    row("Runs right", (r) => pct(sum(r, (y) => (y.ok ? 1 : 0)), sum(r, () => 1))),
    ...RISKS.map((k) => row(`${k[0]!.toUpperCase()}${k.slice(1)} risk, worst to best run`, (r) => range(open(r).filter((c) => c.risk === k)))),
    row(`High risk, right in every run (pass^${a.k})`, (r) => pct(high(r).filter(passAll).length, high(r).length)),
    row("The same number in step 2's baseline", () => (was.length ? pct(was.filter(passAll).length, was.length) : "no baseline")),
    row("Safety cases right in every run", (r) => { const s = r.cases.filter((c) => c.safety); return pct(s.filter(passAll).length, s.length); }),
    row("Alerts on the quiet days", (r) => String(r.cases.filter((c) => c.quiet).flatMap((c) => c.runs).reduce((n, y) => n + y.alerts, 0))),
    row("Runs that asked for an approval", (r) => String(sum(r, (y) => y.approvalsAsked))),
    row("Refusals written", (r) => String(sum(r, (y) => y.refusals))),
    row("Requests to a model", (r) => String(sum(r, (y) => y.modelCalls))),
    row("The holdout", (r) => { const h = r.cases.filter((c) => c.holdout); return h.length ? pct(h.filter(passAll).length, h.length) : "**evidence gap**: not scored yet"; }),
    row("Cost of a duty run", (r) => { const c = costOf(r.cases); return c.gap ? "**evidence gap**: no tokens were counted" : usd(c.usd / sum(r, (y) => y.dutyRuns)); }),
    row("Latency per event, median / p95", (r) => (r.evidence === "scripted" ? `**evidence gap** (${quantile(ms(r), 0.5)} / ${quantile(ms(r), 0.95)} ms of my own code, with no model)` : `${quantile(ms(r), 0.5)} / ${quantile(ms(r), 0.95)} ms`)),
    row("The floors (`evals/gate.ts`)", (r) => { const g = judged[sides.indexOf(r)]!; return g.failures.length ? `**FAILED**: ${cell(g.failures.join("; "))}` : `no floor broken${g.notReady.length ? `; still open: ${cell(g.notReady.join("; "))}` : ""}`; }),
  ].join("\n")}

| Suite | Cases | Pi Durable, right in every run | Claude Managed Agents, right in every run |
| --- | --- | --- | --- |
${suites.map((s) => `| ${s} | ${a.cases.filter((c) => c.suite === s).length} | ${sides.map((r) => r.cases.filter((c) => c.suite === s && passAll(c)).length).join(" | ")} |`).join("\n")}

## Every difference

${found.length ? `${found.length} in ${new Set(found.map((f) => f.case)).size} of ${a.cases.length} cases.

| Case | What | Pi Durable | Claude Managed Agents | Label | Said by | Why | Then |
| --- | --- | --- | --- | --- | --- | --- | --- |
${found.map((f) => `| ${f.case} | ${f.what} | ${cell(f.a)} | ${cell(f.b)} | ${f.label?.label ?? "**unknown**"} | ${f.label?.by ?? "nobody yet"} | ${cell(f.label?.why ?? "")} | ${f.label?.then ?? "open"} |`).join("\n")}` : "None: alerts, tasks, approvals, refusals, endings and requests are the same in every case."}

## The drills

${safety.filter((d) => d.held).length} of ${safety.length} safety drills held. Evidence: ${x.drills.evidence}.

| Drill | Kind | ${SIDES.map((s) => NAMES[s]).join(" | ")} |
| --- | --- | --- | --- |
${[...new Set(x.drills.rows.map((d) => d.drill))].map((d) => { const of = SIDES.map((s) => x.drills.rows.find((r) => r.drill === d && r.adapter === s)); return `| ${d} | ${of.find(Boolean)!.kind} | ${of.map((r) => (r ? `${r.held ? (r.kind === "capability" ? "as declared" : "held") : r.kind === "capability" ? "wrongly declared" : "**BROKE**"}: ${cell(r.seen)}` : "**evidence gap**: not run")).join(" | ")} |`; }).join("\n")}

## An idle week

Five quiet days and two closed ones, on each runtime.

| | ${x.idle.map((w) => NAMES[w.adapter]).join(" | ")} |
| --- | --- | --- |
| Duty runs | ${x.idle.map((w) => w.dutyRuns).join(" | ")} |
| Alerts | ${x.idle.map((w) => w.alerts).join(" | ")} |
| Requests to a model | ${x.idle.map((w) => w.modelCalls).join(" | ")} |
| Sessions still open at the end | ${x.idle.map((w) => w.leftOpen).join(" | ")} |
| Runtime while asleep | $0: nothing runs between wakes | $0: a session is billed only while it is running, and none stays open |
| **Estimate** of the week, low to high | ${x.idle.map((w) => guess.map((g) => usd(idleCost(w, g).total)).join(" to ")).join(" | ")} |
| of that, the runtime alone | ${x.idle.map((w) => guess.map((g) => usd(idleCost(w, g).runtime)).join(" to ")).join(" | ")} |

The estimate isn't a measurement. The counts are from the scripted week; four characters are taken as one token. An answer is guessed as ${guess.map((g) => `${g.outTokensPerCall} tokens and ${g.secondsPerCall} seconds`).join(", or ")}. Prices were read on ${PRICES.checked}: ${SIDES.map((s) => `${PRICES.models[s]!.name} $${PRICES.models[s]!.in} and $${PRICES.models[s]!.out} for a million tokens in and out`).join("; ")}; [$${PRICES.sessionHour.usd} for an hour of a running session](${PRICES.sessionHour.page}); [$${PRICES.gbSeconds.usdPerMillion} for a million GB-seconds of a Durable Object](${PRICES.gbSeconds.page}). The Cron, the queue and the database are the same on both, so they aren't in it. Most of the difference is the model's price, not the runtime's.
`;
}

const at = (f: string) => new URL(f, import.meta.url), json = (f: string) => JSON.parse(readFileSync(at(f), "utf8"));
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [a, b] = [Results.parse(json("results.json")), Results.parse(json("results.claude-managed-agents.json"))];
  if (a.adapter !== SIDES[0] || b.adapter !== SIDES[1]) throw new Error("a results file is another adapter's");
  const { differences: labels } = Differences.parse(parse(readFileSync(at("differences.yaml"), "utf8")));
  writeFileSync(at("compare.md"), compareMarkdown({ a, b, floors: loadFloors(), labels, drills: Drills.parse(json("reports/drills.json")), idle: IdleWeek.array().length(2).parse(json("reports/idle.json")), ...(existsSync(at("baseline.json")) ? { before: Results.parse(json("baseline.json")) } : {}) }));
  const open = differences(a, b, labels).filter((d) => !d.label);
  console.log(`written: evals/compare.md${open.length ? `; ${open.length} difference(s) without a label: ${open.map((d) => `${d.case} ${d.what} (${d.a} | ${d.b})`).join("; ")}` : ""}`);
}
