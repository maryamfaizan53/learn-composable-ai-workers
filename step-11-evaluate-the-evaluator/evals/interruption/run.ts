// Step 11: does the worker tell her what she would want to be told? I label every event first; then it runs, one event at a time.
//   npm run interruption:label -- --by <my name>
//   npm run interruption:run                                          without a model: the code's own guess, to compare with
//   npm run interruption:run -- --live groq-gateway --budget 0.02      with one
import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "zod";
import { InterruptionResult } from "../../src/contracts/judge.ts";
import { INTERRUPT_RULES } from "../../src/inbox/interrupt/rules.ts";
import type { Day, DayEvent } from "../../test/alerts/days.ts";
import { codeBaseline, runDay, type System } from "../../test/alerts/run.ts";
import { append, askAll, readLines, who } from "../label.ts";

const at = (f: string) => new URL(f, import.meta.url);
export const FILES = { events: at("../cases/interruption/events.yaml"), labels: at("labels.jsonl"), results: at("results.json") };
const Event = z.strictObject({ id: z.string().regex(/^[a-z0-9-]+$/), kind: z.enum(["message", "bank_row"]), at: z.string().regex(/^\d{2}:\d{2}$/), from: z.email().optional(), summary: z.string().min(1), text: z.string().min(1).optional(), direction: z.enum(["debit", "credit"]).optional(), amount: z.number().int().positive().optional() });
export type Event = z.infer<typeof Event>;
export const loadEvents = () => z.strictObject({ version: z.literal(1), date: z.string(), events: z.array(Event).min(30) }).parse(parse(readFileSync(FILES.events, "utf8")));
/** Two questions, both a person's. She is interrupted for what is material and can't wait for the next brief. */
export const Label = z.strictObject({ event: z.string(), material: z.boolean(), urgent: z.boolean(), by: z.string().min(1), at: z.iso.datetime({ offset: true }) });
export type Label = z.infer<typeof Label>;

export async function test(system: System, events: Event[], date: string, labels: Label[]): Promise<InterruptionResult> {
  const mine = new Map(labels.map((l) => [l.event, l])), missing = events.filter((e) => !mine.has(e.id));
  if (missing.length) throw new Error(`${missing.length} events have no label yet: a label comes before the run (npm run interruption:label)`);
  const told: string[] = [];
  for (const e of events) {
    // The label a day event carries is only for Part II's own score, which isn't used here, so it is never my label.
    const ev: DayEvent = { source_id: `${e.kind === "message" ? "sb-mail" : "sb-bank-row"}-${e.id}`, kind: e.kind, at: `${date}T${e.at}:00+05:00`, summary: e.summary, ...(e.from ? { from: e.from } : {}), ...(e.text ? { text: e.text } : {}), ...(e.amount ? { amount: e.amount, direction: e.direction } : {}), label: "never-mention" };
    const day: Day = { id: e.id, tenant: "sunrise-bakery", kind: "material", date, events: [ev], base: "reference-day-07:00" };
    if ((await runDay(day, system, INTERRUPT_RULES.duties["watch-bills"])).sent.length) told.push(e.id);
  }
  const wanted = events.filter((e) => mine.get(e.id)!.material && mine.get(e.id)!.urgent).map((e) => e.id), right = told.filter((x) => wanted.includes(x));
  return InterruptionResult.parse({
    system: system.name, evidence: system.evidence, labelled: events.length, sent: told.length, right: right.length, wanted: wanted.length,
    precision: told.length ? right.length / told.length : null, recall: wanted.length ? right.length / wanted.length : null,
    missed: wanted.filter((x) => !told.includes(x)), needless: told.filter((x) => !wanted.includes(x)),
  });
}

async function main() {
  const { events, date } = loadEvents(), labels = readLines(FILES.labels, (x) => Label.parse(x)), arg = (f: string) => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : undefined);
  if (process.argv.includes("--label")) {
    const by = who(), half = new Map<string, boolean>();
    const todo = events.filter((e) => !labels.some((l) => l.event === e.id)).flatMap((e) => {
      const show = `Wednesday 3 March, ${e.at}\n${e.from ? `From: ${e.from}\n` : ""}${e.summary}\n${e.text ?? ""}\n(Books at 07:00: 210,000 in the bank, MF-2291 84,000 and payroll 120,000 both on Friday.)`;
      return [{ key: `${e.id}|material`, show, ask: "Does it matter to her business?", keys: { y: "yes", n: "no" } }, { key: `${e.id}|urgent`, show: "", ask: "Would it be too late in tomorrow's 07:30 brief?", keys: { y: "yes", n: "no" } }];
    });
    await askAll(todo, (key, a) => { const [event, what] = key.split("|"); if (what === "material") half.set(event, a === "yes"); else append(FILES.labels, Label.parse({ event, material: half.get(event)!, urgent: a === "yes", by, at: new Date().toISOString() })); });
    return;
  }
  const provider = arg("--live"), budget = Number(arg("--budget"));
  if (provider && !(budget > 0)) throw new Error("a live run needs --budget in dollars, which I approved");
  const r = await test(provider ? await (await import("../../scripts/interruption-live.ts")).liveSystem(provider, budget) : codeBaseline, events, date, labels);
  writeFileSync(FILES.results, JSON.stringify(r, null, 1) + "\n");
  console.log(`${r.system} (${r.evidence}): told her ${r.sent} times, ${r.right} of them right; ${r.wanted} were wanted. Missed: ${r.missed.join(", ") || "none"}. Needless: ${r.needless.join(", ") || "none"}.`);
}
if (process.argv[1]?.endsWith("evals/interruption/run.ts")) await main();
