// A quiet week on each runtime (step 14): what still runs when nothing needs her. Five quiet days and two closed ones.
// npm run evals:idle writes evals/reports/idle.json; compare.ts prices it. Scripted answers: calls are counted, not tokens.
import { writeFileSync } from "node:fs";
import type { GoldenCase } from "../src/contracts/golden-case.ts";
import { IdleWeek } from "../src/contracts/comparison.ts";
import { EVALS, loadCases, runCase } from "./run.ts";

const all = loadCases(), day = (id: string): GoldenCase => all.find((c) => c.id === id) ?? (() => { throw new Error(`no case is called ${id}`); })();
const [monday, tuesday, thursday] = ["quiet-monday", "quiet-tuesday", "quiet-thursday-11"].map(day) as [GoldenCase, GoldenCase, GoldenCase];
/** A day on which nothing arrives: only her brief is due. */
const closed: GoldenCase = { ...monday, id: "closed-day", input: { ...monday.input, day: { ...monday.input.day, arrivals: { items: [] } } } } as GoldenCase;
const WEEK = [monday, tuesday, monday, thursday, tuesday, closed, closed];

const rows: IdleWeek[] = [];
for (const adapter of ["pi-durable", "claude-managed-agents"]) {
  const w = { dutyRuns: 0, modelCalls: 0, alerts: 0, promptChars: 0, sessions: 0, leftOpen: 0 };
  for (const c of WEEK) {
    const r = await runCase(c, adapter);
    if (r.crashed) throw new Error(`${c.id} on ${adapter}: ${r.crashed}`);
    w.dutyRuns += r.trace.spans.filter((s) => s.parent_span_id === null).length;
    w.modelCalls += r.trace.spans.filter((s) => s.attributes["gen_ai.operation.name"] === "chat").length;
    w.alerts += r.records.log.notifications.length;
    w.promptChars += r.modelRequests.reduce((n, x) => n + x.length, 0);
    w.sessions += r.sessions?.opened ?? 0;
    w.leftOpen += r.sessions?.left ?? 0;
  }
  rows.push(IdleWeek.parse({ adapter, evidence: "scripted", days: WEEK.length, ...w }));
}
writeFileSync(new URL("reports/idle.json", EVALS), JSON.stringify(rows, null, 1) + "\n");
console.log(rows);
