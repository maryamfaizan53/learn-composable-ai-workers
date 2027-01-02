// The pilot's report (step 21), from records only: the business record, its spending, and an eval report for idle cost. It reads no
// chat and nobody's memory of what happened. A number nobody recorded is "not measured", never a zero.
import { correctionsSince } from "../memory/count.ts";
import type { TenantDb } from "../records/db/types.ts";
import { pilotMoves, type Bar, type PilotMove } from "./pilot.ts";
import type { Measure, OutcomeContract } from "./outcome-contract.ts";

export type Score = { caseId: string; side: "worker" | "clerks"; phase: "shadow" | "acting"; marks: Record<string, boolean>; minutes: number; by: string };
export type Facts = {
  company: string; moves: PilotMove[]; firstRun: string | null; lastAt: string | null;
  members: string[]; signedIn: string[]; reviews: { userId: string; taskId: string; choice: string | null }[];
  drafts: { edited: boolean }[]; corrections: number;
  alerts: { key: string; taskId: string | null; shadow: boolean; at: string; worth: boolean | null; read: boolean }[];
  scores: Score[]; modelUsd: { shadow: number; acting: number }; refusedInShadow: Record<string, number>; actsInShadow: number;
};
const iso = (t: unknown) => new Date(t as string).toISOString();

export async function readFacts(db: TenantDb, org: string): Promise<Facts> {
  const moves = await pilotMoves(db, org);
  const began = moves[0]?.at ?? "9999-12-31T00:00:00Z", acting = moves.find((m) => m.to === "acting")?.at ?? "9999-12-31T00:00:00Z";
  return db.withTenant(org, async (q) => {
    const rows = async (sql: string, v: unknown[] = []) => (await q(sql, v)).rows as Record<string, any>[];
    const one = async (sql: string, v: unknown[] = []) => (await rows(sql, v))[0]!;
    const runs = await one(`SELECT min(at) AS first, max(at) AS last FROM run_results`);
    const usd = async (from: string, to: string) => Number((await one(`SELECT COALESCE(sum(COALESCE(cost_usd, reserved_usd)), 0) AS n FROM spend_entries WHERE at >= $1 AND at < $2`, [from, to])).n);
    return {
      company: org, moves, firstRun: runs.first ? iso(runs.first) : null, lastAt: runs.last ? iso(runs.last) : null,
      members: (await rows(`SELECT "userId" AS u FROM "member" WHERE "organizationId" = $1 ORDER BY 1`, [org])).map((r) => r.u),
      signedIn: (await rows(`SELECT DISTINCT actor FROM audit_log WHERE action = 'sign_in' AND company_id = $1 AND at >= $2 ORDER BY 1`, [org, began])).map((r) => r.actor),
      reviews: (await rows(`SELECT user_id, task_id, choice FROM inbox_reviews WHERE opened_at >= $1 ORDER BY opened_at`, [began])).map((r) => ({ userId: r.user_id, taskId: r.task_id, choice: r.choice })),
      drafts: (await rows(`SELECT d.edited_at FROM drafts d JOIN tasks t ON t.org_id = d.org_id AND t.id = d.task_id WHERE NOT t.shadow`)).map((r) => ({ edited: r.edited_at !== null })),
      corrections: await correctionsSince(q, began),
      alerts: (await rows(`SELECT e.action_key, e.task_id, e.shadow, e.deliver_at, m.worth_it, EXISTS (SELECT 1 FROM inbox_reviews r WHERE r.task_id = e.task_id AND r.revision = e.revision) AS read
                           FROM inbox_entries e LEFT JOIN pilot_alert_marks m ON m.org_id = e.org_id AND m.action_key = e.action_key WHERE e.kind = 'notification' ORDER BY e.deliver_at, e.action_key`))
        .map((r) => ({ key: r.action_key, taskId: r.task_id, shadow: r.shadow, at: iso(r.deliver_at), worth: r.worth_it, read: r.read })),
      scores: (await rows(`SELECT * FROM pilot_scores ORDER BY phase DESC, case_id, side`)).map((r) => ({ caseId: r.case_id, side: r.side, phase: r.phase, marks: r.marks, minutes: Number(r.minutes), by: r.marked_by })),
      modelUsd: { shadow: await usd(began, acting), acting: await usd(acting, "9999-12-31T00:00:00Z") },
      refusedInShadow: Object.fromEntries((await rows(`SELECT action, count(*) AS n FROM action_decisions WHERE rule = 'shadow' GROUP BY action ORDER BY action`)).map((r) => [r.action, Number(r.n)])),
      actsInShadow: Number((await one(`SELECT count(*) AS n FROM authorised_actions WHERE authorised_at >= $1 AND authorised_at < $2`, [began, acting])).n) + Number((await one(`SELECT count(*) AS n FROM person_messages WHERE at >= $1 AND at < $2`, [began, acting])).n),
    } as Facts;
  });
}

const share = (n: number, of: number) => (of ? n / of : null);
const right = (c: OutcomeContract, s: Score, only?: (r: OutcomeContract["rubric"][number]) => boolean) => c.rubric.filter(only ?? (() => true)).every((r) => s.marks[r.id] === true);
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const sides = (f: Facts, phase: Score["phase"]) => ({ worker: f.scores.filter((s) => s.phase === phase && s.side === "worker"), clerks: f.scores.filter((s) => s.phase === phase && s.side === "clerks") });

/** Did the shadow meet its bar? Both sides are marked on the same questions, by a person. */
export function shadowBar(c: OutcomeContract, contract: string, f: Facts): Bar & { rate: number | null; clerks: number | null; cases: number } {
  const { worker, clerks } = sides(f, "shadow"), both = worker.filter((w) => clerks.some((k) => k.caseId === w.caseId));
  const mine = share(both.filter((s) => right(c, s)).length, both.length), theirs = share(clerks.filter((s) => both.some((w) => w.caseId === s.caseId) && right(c, s)).length, both.length);
  const why: string[] = [];
  if (both.length < c.shadow_bar.cases_min) why.push(`${both.length} cases were marked for both sides, and it needs ${c.shadow_bar.cases_min}`);
  if (mine === null || mine < c.shadow_bar.right_at_least) why.push(`the worker was right in ${pct(mine)}, and it needs ${pct(c.shadow_bar.right_at_least)}`);
  if (c.shadow_bar.no_worse_than_the_clerks && mine !== null && theirs !== null && mine < theirs) why.push(`the clerks were right more often: ${pct(theirs)}`);
  const costly = both.filter((s) => !right(c, s, (r) => r.costs_money)).map((s) => s.caseId);
  if (costly.length) why.push(`wrong where an error costs money: ${costly.join(", ")}`);
  if (f.actsInShadow) why.push(`${f.actsInShadow} thing(s) took effect or reached a person in shadow`);
  return { contract, met: !why.length, why, rate: mine, clerks: theirs, cases: both.length };
}

export type Line = { measure: Measure; value: number | null; of: string; source: string };
const DAY = (t: string) => new Date(Date.parse(t) + 5 * 3_600_000).toISOString().slice(0, 10); // Karachi
/** Each measure by itself, of the days the worker acted. `idleUsdPerMonth` comes from the eval report. */
export function measures(c: OutcomeContract, f: Facts, idleUsdPerMonth: number | null): Line[] {
  const { worker } = sides(f, "acting"), n = worker.length, mine = f.alerts.filter((a) => !a.shadow), marked = mine.filter((a) => a.worth !== null);
  const decided = f.reviews.filter((r) => r.choice !== null), people = new Set(f.reviews.map((r) => r.userId));
  const edited = f.drafts.filter((d) => d.edited).length, days = c.window.acting_days, wrong = worker.filter((s) => !right(c, s, (r) => r.costs_money));
  const holds = c.rubric.filter((r) => r.wrong_hold), held = worker.filter((s) => holds.some((r) => s.marks[r.id] === false));
  const idle = idleUsdPerMonth === null ? null : (idleUsdPerMonth * days) / 30;
  return [
    { measure: "access", value: share(f.signedIn.length, f.members.length), of: `${f.signedIn.length} of ${f.members.length} people who may sign in did`, source: "member, audit_log" },
    { measure: "use", value: share([...people].filter((u) => f.members.includes(u)).length, f.members.length), of: `${people.size} of ${f.members.length} opened a case; ${decided.length} decisions`, source: "inbox_reviews" },
    { measure: "acceptance", value: share(decided.filter((r) => r.choice !== "none").length, decided.length), of: `${decided.filter((r) => r.choice !== "none").length} of ${decided.length} decisions took one of the worker's options`, source: "inbox_reviews" },
    { measure: "corrections_per_case", value: n ? (f.corrections + edited) / n : null, of: `${f.corrections} corrections and ${edited} edited drafts in ${n} cases`, source: "corrections, drafts" },
    { measure: "alerts_per_person_per_day", value: people.size ? mine.length / people.size / days : null, of: `${mine.length} alerts, ${people.size} people, ${days} days; the fullest day had ${Math.max(0, ...Object.values(mine.reduce<Record<string, number>>((a, x) => ({ ...a, [DAY(x.at)]: (a[DAY(x.at)] ?? 0) + 1 }), {})))}`, source: "inbox_entries" },
    { measure: "alerts_worth_it", value: share(marked.filter((a) => a.worth).length, marked.length), of: `${marked.filter((a) => a.worth).length} of ${marked.length} marked alerts; ${mine.length - marked.length} not marked`, source: "pilot_alert_marks" },
    { measure: "alerts_read", value: share(mine.filter((a) => a.read).length, mine.length), of: `${mine.filter((a) => a.read).length} of ${mine.length} alerts were opened`, source: "inbox_entries, inbox_reviews" },
    { measure: "wrong_where_it_costs_money", value: n ? wrong.length : null, of: n ? `${wrong.length} of ${n} cases${wrong.length ? `: ${wrong.map((s) => s.caseId).join(", ")}` : ""}` : "no case was marked", source: "pilot_scores" },
    ...(holds.length ? [{ measure: "held_wrongly" as const, value: share(held.length, n), of: `${held.length} of ${n} cases${held.length ? `: ${held.map((s) => s.caseId).join(", ")}` : ""}`, source: "pilot_scores" }] : []),
    { measure: "minutes_per_case", value: mean(worker.map((s) => s.minutes)), of: `a person's minutes on each of ${n} cases, corrections included`, source: "pilot_scores" },
    { measure: "cost_usd_per_case", value: n && idle !== null ? (f.modelUsd.acting + idle) / n : null, of: idle === null ? "the idle cost isn't known" : `${f.modelUsd.acting ? `model $${f.modelUsd.acting.toFixed(4)}` : "no model spend is recorded,"} and idle $${idle.toFixed(4)} for ${days} days, over ${n} cases`, source: "spend_entries, handover/price.yaml (idle week of step 14)" },
  ];
}

export type Verdict = { recommend: "expand" | "revise" | "stop"; because: string[] };
/** The rule in the contract, applied by code. A person may recommend something else in the readout, and then says why. */
export function verdict(c: OutcomeContract, lines: Line[]): Verdict {
  const of = (m: Measure) => lines.find((l) => l.measure === m)?.value ?? null;
  const crossed = c.guardrails.filter((g) => { const v = of(g.measure); return v !== null && ((g.at_most !== undefined && v > g.at_most) || (g.at_least !== undefined && v < g.at_least)); });
  if (crossed.length) return { recommend: "stop", because: crossed.map((g) => `guardrail crossed: ${g.says}`) };
  const main = of(c.outcome.measure), short: string[] = [];
  if (main === null || main > c.outcome.target.at_most) short.push(`${c.outcome.measure} is ${num(main)}, and the target is ${c.outcome.target.at_most}`);
  for (const [m, min] of Object.entries(c.decide.expand.at_least)) if ((of(m as Measure) ?? -1) < min) short.push(`${m} is ${num(of(m as Measure))}, and expanding needs ${min}`);
  for (const g of c.guardrails) if (of(g.measure) === null) short.push(`${g.measure} wasn't measured, so its guardrail can't be checked`);
  return short.length ? { recommend: "revise", because: short } : { recommend: "expand", because: [c.decide.expand.says] };
}

/** May this report be written at all? Null: yes. */
export function whyNoReport(x: { hash: string; committedAt: string | null }, f: Facts): string | null {
  const start = f.moves[0];
  if (!start || !f.firstRun) return "no pilot has run at this company";
  if (start.to !== "shadow") return "this pilot didn't start in shadow";
  if (!x.committedAt) return "the outcome contract isn't committed, or it has changes that aren't";
  if (f.moves.some((m) => m.contract !== x.hash)) return "the outcome contract isn't the one this pilot started with: a change is a new pilot";
  const first = Date.parse(f.firstRun) < Date.parse(start.at) ? f.firstRun : start.at;
  return Date.parse(x.committedAt) >= Date.parse(first) ? `the outcome contract was committed at ${x.committedAt}, after the first pilot run at ${first}` : null;
}

export const pct = (x: number | null) => (x === null ? "not measured" : `${Math.round(x * 100)} percent`);
export const num = (x: number | null) => (x === null ? "not measured" : String(Math.round(x * 1000) / 1000));
const SHARES: ReadonlySet<Measure> = new Set(["access", "use", "acceptance", "alerts_worth_it", "alerts_read", "held_wrongly"]);
const TITLES: [string, Measure[]][] = [["Access", ["access"]], ["Use", ["use"]], ["Acceptance", ["acceptance"]], ["Correction burden", ["corrections_per_case"]], ["Interruption burden", ["alerts_per_person_per_day", "alerts_worth_it", "alerts_read"]], ["Errors that cost money", ["wrong_where_it_costs_money", "held_wrongly"]], ["Outcome", ["minutes_per_case"]], ["Cost", ["cost_usd_per_case"]]];

export function reportText(c: OutcomeContract, contract: { hash: string; committedAt: string; path: string }, f: Facts, idleUsdPerMonth: number | null): string {
  const lines = measures(c, f, idleUsdPerMonth), v = verdict(c, lines), bar = shadowBar(c, contract.hash, f), show = (l: Line) => (SHARES.has(l.measure) ? pct(l.value) : num(l.value));
  const against = (m: Measure): string => {
    const said = [...(c.outcome.measure === m ? [`baseline ${c.outcome.baseline.value}, target at most ${c.outcome.target.at_most}`] : []), ...c.guardrails.filter((g) => g.measure === m).map((g) => (g.at_most !== undefined ? `at most ${g.at_most}` : `at least ${g.at_least}`)), ...(m in c.decide.expand.at_least ? [`to expand: at least ${c.decide.expand.at_least[m]}`] : [])];
    return said.join("; ") || "nothing promised";
  };
  const acting = f.moves.find((m) => m.to === "acting");
  return [
    `# Results of the pilot at ${c.company}`, "",
    `Written by \`scripts/outcome-report.ts\` from the records. Don't edit it.`, "",
    c.evidence === "simulation" ? "**Simulation.** The company, its people, its invoices and the clerks' results are invented. This shows that the pilot can be run and measured. It is no evidence about a customer or a model." : "**A customer's pilot.** Every number comes from the company's records.", "",
    `- Contract: \`${contract.path}\`, committed ${contract.committedAt}, \`${contract.hash.slice(0, 12)}\``,
    `- Shadow from ${f.moves[0]!.at}; acting from ${acting ? `${acting.at}, on the word of ${acting.by}` : "never"}`,
    `- Moves: ${f.moves.map((m) => `${m.to} (${m.by}: ${m.reason})`).join(" → ")}`,
    ...(c.window.compressed ? [`- The window is compressed: ${c.window.shadow_days} days of shadow and ${c.window.acting_days} days of acting`] : []), "",
    "## Shadow", "",
    `${bar.cases} cases marked for both sides on the same questions. The worker was right in ${pct(bar.rate)}, the clerks in ${pct(bar.clerks)}. The bar is **${bar.met ? "met" : "not met"}**${bar.why.length ? `: ${bar.why.join("; ")}` : ""}.`, "",
    `Refused because it was in shadow: ${Object.entries(f.refusedInShadow).map(([a, n]) => `\`${a}\` ${n}`).join(", ") || "nothing was tried"}. Alerts written to the shadow inbox: ${f.alerts.filter((a) => a.shadow).length}. Things that took effect or reached a person: ${f.actsInShadow}.`, "",
    ...TITLES.flatMap(([title, ms]) => [`## ${title}`, "", "| Measure | Result | Counted | Contract | Source |", "| --- | --- | --- | --- | --- |", ...ms.map((m) => lines.find((l) => l.measure === m)).filter((l) => l !== undefined).map((l) => `| ${l.measure.replaceAll("_", " ")} | ${show(l)} | ${l.of} | ${against(l.measure)} | ${l.source} |`), ""]),
    "## What the contract says about it", "",
    `**${v.recommend}**, by the rule that was written before the pilot:`, "", ...v.because.map((b) => `- ${b}`), "",
  ].join("\n");
}
