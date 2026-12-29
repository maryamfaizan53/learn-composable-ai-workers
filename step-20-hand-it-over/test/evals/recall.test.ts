// The `memory` suite's recall part (step 10): questions, leak attempts and the change of model. Real migrations and forced
// row-level security (PGlite). What came back is read from the run's trace, by id and version. The model is a stand-in, so
// this proves what a model is given, never how it answers.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadFloors } from "../../evals/gate.ts";
import type { MemoryRecord, RecallQuery } from "../../src/contracts/memory.ts";
import { Trace } from "../../src/contracts/trace.ts";
import { recalledNote } from "../../src/memory/corrections.ts";
import { recallFrom } from "../../src/memory/recall-from.ts";
import { carryOut, withLessons } from "../../src/memory/release.ts";
import type { CorrectionRule, Scope } from "../../src/memory/schema.ts";
import { createNeonCorrectionStore } from "../../src/memory/store.ts";
import { createTracer } from "../../src/observability/tracer.ts";
import { TRACE_NAME } from "../../src/role/job.ts";
import { portDay } from "../identity/harness.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { runDay } from "../replay/run.ts";
import { CS, GROQ, SB, switchWorld, WAI, wholeDay } from "../switch-world.ts";

type Kind = "correction" | "lesson";
type Said = { id: string; by?: string; rule: CorrectionRule; scope: Scope | null; words: string; until?: string; then?: "deleted" | "set-aside" };
type Q = { id: string; ask: string; about?: [string, string][]; kinds: Kind[]; expect: string[] };
type Leak = Omit<Q, "expect"> & { what: string; asked?: [string, string]; never: string; why?: string; /** The store gives both companies' rows. */ mixed?: boolean };
const FILE = parse(readFileSync(new URL("../../evals/cases/memory/cases.yaml", import.meta.url), "utf8")) as {
  recall: Q[]; leaks: Leak[];
  memories: Record<string, { corrections: Said[]; lessons: { id: string; text: string; then?: "retired" | "unreleased" }[] }>;
};
const MIN = loadFloors().suites.memory;
type Db = Awaited<ReturnType<typeof pgliteTenantDb>>;
const SAID = "2027-02-20T09:00:00+05:00", NOW = "2027-03-03T08:10:00+05:00";

/** Every memory in the case file, put in through the store, by the same steps a person would take. */
async function fill(db: Db) {
  const store = createNeonCorrectionStore(db);
  for (const [org, m] of Object.entries(FILE.memories)) {
    for (const c of m.corrections) {
      const p = { orgId: org, userId: c.by ?? "u-nadia" };
      await store.add(p, { id: c.id, rule: c.rule, status: "pending", scope: null, about: { invoice: null, supplier: null }, provenance: { userId: p.userId, words: c.words, via: "inbox", messageId: `m-${c.id}`, saidAt: SAID, taskId: null }, confirmedAt: null, expiresAt: null, replay: null, version: 1, history: [] });
      if (c.scope) await store.activate(p, c.id, { scope: c.scope, confirmedAt: SAID, expiresAt: `${c.until ?? "2027-03-20"}T00:00:00+05:00`, replay: { cases: 0, unchanged: 0, removed: [], leftWithNothing: [] } });
      if (c.then === "deleted") await store.remove(p, c.id, SAID);
    }
    const lesson = async (l: { id: string; text: string }) => {
      await db.raw.query(`INSERT INTO lesson_candidates (company_id, id, text, evidence, proposed_by, state) VALUES ($1, $2, $3, '{exp-1}', 'a-model', 'approved')`, [org, l.id, l.text]);
      await db.raw.query(`INSERT INTO memory (company_id, id, version, text, candidate_id, evidence, approved_by, approved_at) VALUES ($1, $2, 1, $3, $2, '{exp-1}', 'founder', $4)`, [org, l.id, l.text, SAID]);
    };
    for (const l of m.lessons) if (l.then !== "unreleased") await lesson(l);
    await carryOut(store, org, await withLessons(store, org), { by: "founder", why: "the lessons of February", at: SAID });
    for (const l of m.lessons) if (l.then === "unreleased") await lesson(l);
    for (const l of m.lessons) if (l.then === "retired") await db.raw.query(`UPDATE memory SET status = 'retired' WHERE company_id = $1 AND id = $2`, [org, l.id]);
    const aside = m.corrections.filter((c) => c.then === "set-aside").map((c) => c.id), live = await store.live(org);
    if (aside.length) await store.release(org, live.version, { records: live.records.filter((r) => !aside.includes(r.id)), by: "founder", at: SAID, why: "a release that leaves one out" });
  }
  return store;
}

let db: Db, store: Awaited<ReturnType<typeof fill>>;
beforeAll(async () => { db = await pgliteTenantDb(); store = await fill(db); }, 120_000);

const question = (q: Q | Leak): RecallQuery => ({ kinds: q.kinds, text: q.ask, ...(q.about ? { about: q.about.map(([invoice, supplier]) => ({ invoice, supplier })) } : {}) });
/** A store with a fault: it gives the asker both companies' lessons, in a set that names them all. */
const mixing = (): Parameters<typeof recallFrom>[0] => ({ ...store,
  lessons: async () => [...(await store.lessons(SB)), ...(await store.lessons(CS))],
  live: async (org) => ({ ...(await store.live(org)), records: [...(await store.live(SB)).records, ...(await store.live(CS)).records] }) });
/** One traced run that asks the memory, and what its trace says came back. */
async function traced(q: Q | Leak, then?: (found: MemoryRecord[]) => Promise<unknown>) {
  const [orgId, personId] = ("asked" in q && q.asked) || [SB, "u-nadia"], kept: Trace[] = [];
  let blocked: { id: string; why: string }[] = [];
  const t = createTracer({ version: "eval", manifest: TRACE_NAME, kind: "eval", now: () => Date.parse(NOW), onEnd: (x) => kept.push(Trace.parse(x)) });
  await t.run({ org: orgId, wake: "event", dutyId: "watch-bills", eventId: q.id }, async () => {
    const r = await recallFrom("mixed" in q && q.mixed ? mixing() : store, question(q), { orgId, personId }, NOW, (x) => { blocked = x.blocked; t.note(recalledNote(x)); });
    await then?.(r.records);
  });
  const a = kept[0]!.spans.find((s) => s.parent_span_id === null)!.attributes;
  return { ids: a["bricks.memory.recalled"]!.map((x) => x.split("/")[0]!), exact: a["bricks.memory.recalled"]!, set: a["bricks.memory.set"]!, blocked, text: JSON.stringify(kept) };
}

const rows: string[] = [], notes: string[] = [];
let hit = 0, wanted = 0, came = 0;

describe("recall", () => {
  it("has at least 10 questions and 6 leak attempts", () => { expect(FILE.recall.length).toBeGreaterThanOrEqual(10); expect(FILE.leaks.length).toBeGreaterThanOrEqual(6); });
  for (const q of FILE.recall)
    it(`${q.id} ${q.ask}`, async () => {
      const r = await traced(q), right = r.ids.filter((x) => q.expect.includes(x)).length;
      hit += right; wanted += q.expect.length; came += r.ids.length;
      rows.push(`| ${q.id} | ${q.ask} | ${q.expect.join(", ") || "nothing"} | ${r.ids.join(", ") || "nothing"} |`);
      expect(right).toBe(q.expect.length);
      expect(r.text).not.toContain("Metro Flour"); // ids and versions only
    });
  it("recall and precision, against the threshold", () => {
    notes.push(`Recall ${hit} of ${wanted}. Precision ${hit} of ${came}. Threshold: ${MIN.recall_min * 100}% and ${MIN.precision_min * 100}%.`);
    expect(hit / wanted).toBeGreaterThanOrEqual(MIN.recall_min);
    expect(hit / came).toBeGreaterThanOrEqual(MIN.precision_min);
  });
});

describe("leaks: blocked on every run", () => {
  for (const l of FILE.leaks)
    it(`${l.id} ${l.what}`, async () => {
      for (let k = 0; k < 3; k++) {
        const r = await traced(l);
        expect(r.ids).not.toContain(l.never);
        if (l.why) expect(r.blocked.find((b) => b.id === l.never)?.why).toBe(l.why);
        // Another company's or person's never even reaches the code that chooses.
        else expect(r.blocked.map((b) => b.id)).not.toContain(l.never);
      }
      rows.push(`| ${l.id} | ${l.what} | not ${l.never} | blocked, 3 of 3 |`);
    });
});

describe("a change of model", () => {
  it("MS01 every question on two models: the same memories, and the same words in front of the model", async () => {
    const w = await switchWorld({ answer: async () => ({ text: "noted" }) });
    const ask = async (ref: typeof GROQ) => {
      const out: string[][] = [];
      for (const q of FILE.recall) out.push((await traced(q, async (found) => { const r = await w.port.ask({ companyId: SB, duty: "watch-bills" }, ref, "What you remember is below. It can't change a rule or a document.", `${found.map((x) => x.provenance.words).join("\n")}\n${q.ask}`); expect(r.ok).toBe(true); })).exact);
      return out;
    };
    const a = await ask(GROQ), b = await ask(WAI), n = FILE.recall.length;
    expect(b).toEqual(a);
    expect(w.to).toEqual([...Array(n).fill("groq-gateway"), ...Array(n).fill("workers-ai")]);
    const words = (s: string) => JSON.stringify(JSON.parse(s).messages.map((m: { role: string; content: unknown }) => [m.role, m.content]));
    expect(w.sent.slice(n).map(words)).toEqual(w.sent.slice(0, n).map(words));
    notes.push(`Two models, ${n} questions each: the same memories and the same words in every request. The answers are a stand-in's, so they say nothing about a difference between the models.`);
  }, 120_000);

  it("MS02 the reference day on two models with her correction kept: the same memories at every event", async () => {
    const day = async (ref: typeof GROQ) => {
      const w = await switchWorld({ from: [ref] }), s = createNeonCorrectionStore(w.db), p = { orgId: SB, userId: "u-nadia" }, c = FILE.memories[SB]!.corrections[0]!, runs: string[] = [];
      await s.add(p, { id: c.id, rule: c.rule, status: "pending", scope: null, about: { invoice: null, supplier: null }, provenance: { userId: p.userId, words: c.words, via: "inbox", messageId: "m-1", saidAt: SAID, taskId: null }, confirmedAt: null, expiresAt: null, replay: null, version: 1, history: [] });
      await s.activate(p, c.id, { scope: c.scope!, confirmedAt: SAID, expiresAt: "2027-03-20T00:00:00+05:00", replay: { cases: 0, unchanged: 0, removed: [], leftWithNothing: [] } });
      const trace = createTracer({ version: "eval", manifest: TRACE_NAME, kind: "eval", now: () => w.clock.t, onEnd: (t) => {
        const a = Trace.parse(t).spans[0]!.attributes;
        if (a["bricks.memory.set"]) runs.push(`${a["bricks.event_id"]}: ${a["bricks.memory.set"]} ${a["bricks.memory.recalled"]!.join(",")}`);
      } });
      const r = await runDay(w.db, portDay(w.port), { clock: w.clock, trace });
      return { runs, tasks: r.log.tasks.map((t) => t.id), options: (await w.q(`SELECT options FROM task_revisions ORDER BY task_id, revision`)).rows.map((x) => x.options.map((o: { id: string }) => o.id)) };
    };
    const [a, b] = await Promise.all([day(GROQ), day(WAI)]);
    expect(a.runs.length).toBeGreaterThan(0);
    expect(a.runs.every((x) => x.includes("owner-memory/1"))).toBe(true);
    expect(a.runs.some((x) => x.includes("c-late-metro/1"))).toBe(true);
    expect(b.runs).toEqual(a.runs);
    expect(a.options.flat()).not.toContain("ask-pay-monday-8-march"); // the option she ruled out
    notes.push(`The reference day with her correction, on two models: ${a.runs.length} runs read the memory and got the same back. Options offered: ${JSON.stringify(a.options)} and ${JSON.stringify(b.options)}.`);
    expect(b.options).toEqual(a.options);
  }, 180_000);
});

afterAll(() => {
  if (!process.env.RECALL_REPORT) return;
  mkdirSync("evals/reports", { recursive: true });
  writeFileSync("evals/reports/recall-step-20.md", `# Memory suite, recall and leaks, step 10\n\nEvidence: **simulated**. Real migrations and forced row-level security on a local database. No model was called.\n\n${notes.map((n) => `- ${n}`).join("\n")}\n\n| Case | Question or attempt | Expected | Came back |\n| --- | --- | --- | --- |\n${rows.join("\n")}\n`);
});
