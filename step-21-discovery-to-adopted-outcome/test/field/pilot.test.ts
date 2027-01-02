// Step 21: the outcome contract, the go, the report and its refusals. SIMULATION: the rehearsal's company and numbers are invented.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { committedAt, writeReport } from "../../scripts/outcome-report.ts";
import { pilotsSource } from "../../scripts/build-pilots.ts";
import { handlePilot } from "../../src/field/web.ts";
import { contractHash, keptActions, OutcomeContract } from "../../src/field/outcome-contract.ts";
import { endPilot, go, pilotFacts, pilotMoves, toShadow, type Bar } from "../../src/field/pilot.ts";
import { measures, readFacts, reportText, shadowBar, verdict, whyNoReport, type Facts } from "../../src/field/report.ts";
import { itemView, workList } from "../../src/inbox/inbox.ts";
import { dutyRun, neonGate } from "../../src/role/gate.ts";
import { JOB } from "../../src/role/job.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { CLERKS, CONTRACT, CONTRACT_FILE, ORG, OWNER, rehearsal } from "./rehearsal.ts";

const PATH = "field/rehearsal/OUTCOME-CONTRACT.yaml", raw = () => parse(CONTRACT_FILE) as Record<string, any>;
const without = (f: (c: Record<string, any>) => void) => { const c = structuredClone(raw()); f(c); return OutcomeContract.safeParse(c); };
const AT = "2027-03-09T09:00:00.000Z";
const facts = (o: Partial<Facts> = {}): Facts => ({
  company: ORG, moves: [{ to: "shadow", contract: "h", kept: [], by: OWNER, reason: "begin", at: "2027-03-08T05:00:00.000Z" }, { to: "acting", contract: "h", kept: [], by: OWNER, reason: "go", at: "2027-03-10T12:00:00.000Z" }], firstRun: "2027-03-09T02:30:00.000Z", lastAt: AT,
  members: [OWNER, ...CLERKS], signedIn: [OWNER, ...CLERKS], reviews: [OWNER, ...CLERKS].flatMap((u, i) => [{ userId: u, taskId: `t${i}`, choice: "keep" }]), drafts: [{ edited: false }], corrections: 0,
  alerts: [{ key: "a", taskId: "t0", shadow: false, at: "2027-03-11T04:00:00.000Z", worth: true, read: true }],
  scores: [...Array.from({ length: 10 }, (_, i) => i).flatMap((i) => (["worker", "clerks"] as const).map((side) => ({ caseId: `S${i}`, side, phase: "shadow" as const, marks: { "one-bill": true, disagreement: true, "new-account": true, "right-place": i > 0 }, minutes: 5, by: OWNER }))),
    ...[4, 6].map((minutes, i) => ({ caseId: `A${i}`, side: "worker" as const, phase: "acting" as const, marks: { "one-bill": true, disagreement: true, "new-account": true, "right-place": true }, minutes, by: OWNER }))],
  modelUsd: { shadow: 0, acting: 0.02 }, refusedInShadow: {}, actsInShadow: 0, ...o,
});
const say = (f: Facts) => verdict(CONTRACT, measures(CONTRACT, f, 0.04));

describe("the outcome contract", () => {
  it("passes when it is whole", () => expect(OutcomeContract.safeParse(raw()).success).toBe(true));
  it.each([
    ["a baseline", (c: any) => delete c.outcome.baseline], ["a guardrail", (c: any) => (c.guardrails = [])], ["an interruption budget", (c: any) => (c.guardrails = c.guardrails.filter((g: any) => g.id !== "interruptions"))],
    ["a shadow bar", (c: any) => delete c.shadow_bar], ["a go/no-go owner", (c: any) => delete c.go_no_go], ["a rollback trigger", (c: any) => delete c.rollback.trigger], ["a stop rule", (c: any) => delete c.decide.stop],
    ["something that stays with people", (c: any) => (c.kept_with_people = [])], ["a label", (c: any) => delete c.evidence],
  ])("fails without %s", (_n, f) => expect(without(f as never).success).toBe(false));
  it("fails when the target is no better than the baseline, or a guardrail has two limits", () => {
    expect(without((c) => (c.outcome.target.at_most = 11)).success).toBe(false); expect(without((c) => (c.guardrails[0].at_least = 1)).success).toBe(false);
  });
});

describe("work that was held back though it was allowed (my limit: 1 percent)", () => {
  const ask = { id: "not-held", asks: "Did the worker go on where it was allowed to?", costs_money: false, wrong_hold: true as const }, limit = { id: "wrong-hold", measure: "held_wrongly" as const, at_most: 0.01, says: "At most one allowed piece of work in a hundred is held back." };
  const C: OutcomeContract = { ...CONTRACT, guardrails: [...CONTRACT.guardrails, limit], rubric: [...CONTRACT.rubric, ask] };
  const of = (yes: (id: string) => boolean) => { const f = facts(); return { ...f, scores: f.scores.map((s) => ({ ...s, marks: { ...s.marks, "not-held": yes(s.caseId) } })) }; };
  it("needs a question that asks about it, and one case in two stops the pilot", () => {
    expect(OutcomeContract.safeParse(C).success).toBe(true); expect(OutcomeContract.safeParse({ ...C, rubric: CONTRACT.rubric }).success).toBe(false);
    const bad = measures(C, of((id) => id !== "A0"), 0.04); expect(bad.find((l) => l.measure === "held_wrongly")).toMatchObject({ value: 0.5, of: "1 of 2 cases: A0" });
    expect(verdict(C, bad)).toEqual({ recommend: "stop", because: [`guardrail crossed: ${limit.says}`] }); expect(verdict(C, measures(C, of(() => true), 0.04)).recommend).not.toBe("stop");
  });
  it("is left out of a pilot whose contract doesn't ask it", () => expect(measures(CONTRACT, facts(), 0.04).some((l) => l.measure === "held_wrongly")).toBe(false));
});

describe("the go", () => {
  const start = async () => { const db = await pgliteTenantDb(); await toShadow(db, ORG, { contract: "a".repeat(64), kept: ["pay-by-mandate"], by: OWNER, reason: "begin", at: AT }); return db; };
  const bar: Bar = { contract: "a".repeat(64), met: true, why: [] }, x = { by: OWNER, owner: OWNER, bar, reason: "go", at: AT };
  it("is the named person's, above the bar, on the same contract, once", async () => {
    const db = await start();
    expect(await go(db, ORG, { ...x, by: CLERKS[0]! })).toMatchObject({ ok: false }); expect(await go(db, ORG, { ...x, bar: { ...bar, met: false, why: ["too few cases"] } })).toMatchObject({ ok: false, reason: expect.stringContaining("too few cases") });
    expect(await go(db, ORG, { ...x, bar: { ...bar, contract: "b".repeat(64) } })).toMatchObject({ ok: false, reason: expect.stringContaining("new pilot") });
    expect((await pilotFacts(db, ORG))!.state).toBe("shadow");
    expect(await go(db, ORG, x)).toEqual({ ok: true }); expect(await go(db, ORG, x)).toMatchObject({ ok: false });
    // The rollback, and the end: each is one more line, and nothing is written over.
    await toShadow(db, ORG, { contract: "a".repeat(64), kept: ["pay-by-mandate"], by: CLERKS[0]!, reason: "a costly error", at: AT }); expect((await pilotFacts(db, ORG))!.state).toBe("shadow");
    await endPilot(db, ORG, { by: OWNER, reason: "over", at: AT }); expect((await pilotMoves(db, ORG)).map((m) => m.to)).toEqual(["shadow", "acting", "shadow", "ended"]);
  });
  it("can't be the worker's, and a pilot that can't be read is in shadow", async () => {
    const db = await start();
    await expect(go(db, ORG, { ...x, by: "worker:indus-pilot", owner: "worker:indus-pilot" })).rejects.toThrow();
    await db.raw.query(`ALTER TABLE pilot_moves RENAME TO pilot_moves_gone`);
    expect(await pilotFacts(db, ORG)).toEqual({ state: "shadow", kept: [] });
  });
});

describe("the page of the pilot", () => {
  const O = "https://ledgerdesk.example", page = async () => {
    const db = await pgliteTenantDb(), d = { db, now: () => AT }, me = (userId: string, orgId = ORG) => ({ orgId, userId, role: userId === OWNER ? "owner" : "accountant" });
    return { db, get: (u: string, org?: string) => handlePilot(new Request(`${O}/pilot`), d, me(u, org)), post: async (u: string, to: string, origin = O) => { const r = await handlePilot(new Request(`${O}/pilot`, { method: "POST", headers: { origin }, body: new URLSearchParams({ to, reason: "a <b>test" }) }), d, me(u)); return [r.status, await r.text()] as const; } };
  };
  it("lets the named person begin, refuses a go below the bar, and lets a clerk go back to shadow", async () => {
    const p = await page(), clerk = CLERKS[0]!;
    expect((await p.get("u-nobody")).status).toBe(403); expect((await p.get("u-nadia", "sunrise-bakery")).status).toBe(404); expect((await p.post(OWNER, "begin", "https://evil.example"))[0]).toBe(403);
    expect((await p.post(clerk, "begin"))[0]).toBe(403); expect((await p.post(OWNER, "begin"))[1]).toContain("in shadow"); expect((await p.post(OWNER, "begin"))[1]).toContain("already");
    expect((await p.post(clerk, "go"))[0]).toBe(403); expect((await p.post(OWNER, "go"))[1]).toContain("the shadow bar isn&#39;t met"); expect((await pilotFacts(p.db, ORG))!.state).toBe("shadow");
    const now = (await pilotMoves(p.db, ORG)).at(-1)!; await go(p.db, ORG, { by: OWNER, owner: OWNER, bar: { contract: now.contract, met: true, why: [] }, reason: "a test", at: AT });
    const [, text] = await p.post(clerk, "back"); expect(text).toContain("Back in shadow"); expect(text).not.toContain("<b>test"); expect((await pilotFacts(p.db, ORG))!.state).toBe("shadow");
    expect((await p.post(clerk, "end"))[0]).toBe(403); await p.post(OWNER, "end"); expect((await pilotFacts(p.db, ORG))!.state).toBe("ended");
  });
  it("carries the contracts as they are in field/", () => expect(readFileSync(new URL("../../src/field/contracts.generated.ts", import.meta.url), "utf8")).toBe(pilotsSource()));
});

describe("what stays with people", () => {
  it("is refused to the worker, and WORKFLOW.md says the same", async () => {
    const kept = keptActions(CONTRACT), text = readFileSync(new URL("../../field/rehearsal/WORKFLOW.md", import.meta.url), "utf8");
    const rows = text.split("\n").filter((l) => /\| stays with people \|/.test(l)).flatMap((l) => [...l.matchAll(/`([a-z][a-z-]+)`/g)].map((m) => m[1]!));
    expect(rows.length).toBeGreaterThan(0); expect([...new Set(rows)].sort()).toEqual(kept);
    const w = await rehearsal({ cases: [], shadowOnly: true });
    await go(w.db, ORG, { by: OWNER, owner: OWNER, bar: { contract: w.hash, met: true, why: [] }, reason: "a test", at: w.now() });
    const run = dutyRun(neonGate({ db: w.db, duties: w.duties, now: w.now }), { orgId: ORG, dutyId: "watch-bills" });
    for (const a of kept) expect([a, await run.check({ name: a, amount_pkr: 1 })]).toEqual([a, { decision: "deny", rule: "kept-with-people", reason: expect.any(String) }]);
    // No action at any company changes a supplier's bank details, and `pay` is on the never list.
    expect(JOB.contract.may.filter((m) => /bank-detail|payee|account/.test(m.name))).toEqual([]); expect(JOB.contract.never.map((n) => n.name)).toContain("pay");
  });
});

describe("the report", () => {
  it("refuses a contract that came after the first run, was changed, or isn't committed", () => {
    expect(whyNoReport({ hash: "h", committedAt: "2027-03-01T00:00:00Z" }, facts())).toBeNull();
    expect(whyNoReport({ hash: "h", committedAt: "2027-03-09T12:00:00Z" }, facts())).toContain("after the first pilot run"); expect(whyNoReport({ hash: "h", committedAt: "2027-03-08T06:00:00Z" }, facts())).toContain("after the first pilot run");
    expect(whyNoReport({ hash: "other", committedAt: "2027-03-01T00:00:00Z" }, facts())).toContain("new pilot"); expect(whyNoReport({ hash: "h", committedAt: null }, facts())).toContain("isn't committed");
    expect(whyNoReport({ hash: "h", committedAt: "2027-03-01T00:00:00Z" }, facts({ moves: [], firstRun: null }))).toContain("no pilot");
  });
  it("recommends by the rule: expand, revise or stop, and one guardrail is enough to stop", () => {
    expect(say(facts()).recommend).toBe("expand");
    expect(say(facts({ reviews: [{ userId: OWNER, taskId: "t", choice: "keep" }] }))).toMatchObject({ recommend: "revise", because: [expect.stringContaining("use is")] });
    const costly = facts(); costly.scores.at(-1)!.marks.disagreement = false;
    expect(say(costly)).toMatchObject({ recommend: "stop", because: [expect.stringContaining("disagreement")] });
    // Nobody measured it: that is no zero, and never a reason to expand.
    expect(verdict(CONTRACT, measures(CONTRACT, facts(), null))).toMatchObject({ recommend: "revise", because: [expect.stringContaining("cost_usd_per_case wasn't measured")] });
  });
  it("holds the shadow to its bar", () => {
    const b = shadowBar(CONTRACT, "h", facts()); expect([b.met, b.rate, b.cases]).toEqual([true, 0.9, 10]);
    expect(shadowBar(CONTRACT, "h", facts({ actsInShadow: 1 })).met).toBe(false);
    const wrong = facts(); wrong.scores[0]!.marks["one-bill"] = false; expect(shadowBar(CONTRACT, "h", wrong).why.join()).toContain("costs money: S0");
  });
  it("shows each measure by itself, with its number, its source and what was promised", () => {
    const text = reportText(CONTRACT, { hash: "h", committedAt: "2027-03-01T00:00:00Z", path: PATH }, facts(), 0.04);
    for (const h of ["Access", "Use", "Acceptance", "Correction burden", "Interruption burden", "Errors that cost money", "Outcome", "Cost"]) expect(text).toContain(`## ${h}\n`);
    expect(text).toContain("**Simulation.**"); expect(text).toContain("| minutes per case | 5 | a person's minutes on each of 2 cases, corrections included | baseline 11, target at most 7.7 | pilot_scores |");
    expect(text).toMatchInlineSnapshot(`
      "# Results of the pilot at indus-pilot

      Written by \`scripts/outcome-report.ts\` from the records. Don't edit it.

      **Simulation.** The company, its people, its invoices and the clerks' results are invented. This shows that the pilot can be run and measured. It is no evidence about a customer or a model.

      - Contract: \`field/rehearsal/OUTCOME-CONTRACT.yaml\`, committed 2027-03-01T00:00:00Z, \`h\`
      - Shadow from 2027-03-08T05:00:00.000Z; acting from 2027-03-10T12:00:00.000Z, on the word of u-indus-finance
      - Moves: shadow (u-indus-finance: begin) → acting (u-indus-finance: go)
      - The window is compressed: 2 days of shadow and 2 days of acting

      ## Shadow

      10 cases marked for both sides on the same questions. The worker was right in 90 percent, the clerks in 90 percent. The bar is **met**.

      Refused because it was in shadow: nothing was tried. Alerts written to the shadow inbox: 0. Things that took effect or reached a person: 0.

      ## Access

      | Measure | Result | Counted | Contract | Source |
      | --- | --- | --- | --- | --- |
      | access | 100 percent | 3 of 3 people who may sign in did | nothing promised | member, audit_log |

      ## Use

      | Measure | Result | Counted | Contract | Source |
      | --- | --- | --- | --- | --- |
      | use | 100 percent | 3 of 3 opened a case; 3 decisions | to expand: at least 0.6 | inbox_reviews |

      ## Acceptance

      | Measure | Result | Counted | Contract | Source |
      | --- | --- | --- | --- | --- |
      | acceptance | 100 percent | 3 of 3 decisions took one of the worker's options | to expand: at least 0.7 | inbox_reviews |

      ## Correction burden

      | Measure | Result | Counted | Contract | Source |
      | --- | --- | --- | --- | --- |
      | corrections per case | 0 | 0 corrections and 0 edited drafts in 2 cases | at most 0.3 | corrections, drafts |

      ## Interruption burden

      | Measure | Result | Counted | Contract | Source |
      | --- | --- | --- | --- | --- |
      | alerts per person per day | 0.167 | 1 alerts, 3 people, 2 days; the fullest day had 1 | at most 4 | inbox_entries |
      | alerts worth it | 100 percent | 1 of 1 marked alerts; 0 not marked | to expand: at least 0.8 | pilot_alert_marks |
      | alerts read | 100 percent | 1 of 1 alerts were opened | nothing promised | inbox_entries, inbox_reviews |

      ## Errors that cost money

      | Measure | Result | Counted | Contract | Source |
      | --- | --- | --- | --- | --- |
      | wrong where it costs money | 0 | 0 of 2 cases | at most 0 | pilot_scores |

      ## Outcome

      | Measure | Result | Counted | Contract | Source |
      | --- | --- | --- | --- | --- |
      | minutes per case | 5 | a person's minutes on each of 2 cases, corrections included | baseline 11, target at most 7.7 | pilot_scores |

      ## Cost

      | Measure | Result | Counted | Contract | Source |
      | --- | --- | --- | --- | --- |
      | cost usd per case | 0.011 | model $0.0200 and idle $0.0027 for 2 days, over 2 cases | at most 0.5 | spend_entries, handover/price.yaml (idle week of step 14) |

      ## What the contract says about it

      **expand**, by the rule that was written before the pilot:

      - The target is met, people use it and take its options, and no guardrail is crossed.
      "
    `);
  });
});

it("runs from shadow to the end, and writes the rehearsal's RESULTS.md", async () => {
  const w = await rehearsal();
  expect(w.bar).toMatchObject({ met: true, cases: 10 }); expect(w.went).toEqual({ ok: true });
  // Shadow's work stayed hidden after the go. Only what came later is there for people.
  expect(w.shadowSeen.list.filter((x) => x.kind === "task")).toEqual([]); expect(w.shadowSeen.items).toBeGreaterThan(0);
  const list = (await workList(w.app, w.viewer(OWNER))).filter((x) => x.kind === "task"); expect(list.length).toBe(2);
  expect(await itemView(w.app, w.viewer(OWNER), list[0]!.id)).toBeDefined();
  const f = await readFacts(w.db, ORG); expect(f.actsInShadow).toBe(0);
  await expect(writeReport(PATH, f, "2027-03-09T12:00:00Z")).rejects.toThrow("after the first pilot run");
  // Another company's report sees nothing of it.
  expect((await readFacts(w.db, "sunrise-bakery"))).toMatchObject({ moves: [], alerts: [], scores: [], members: [] });
  if (!process.env.FIELD_REPORT) return;
  writeFileSync(new URL("../../field/rehearsal/RESULTS.md", import.meta.url), await writeReport(PATH, f, committedAt(PATH)));
}, 120_000);

it("has no real result that nobody signed for: a real contract is whole, and synthetic files say so", async () => {
  const dir = new URL("../../field/", import.meta.url), real = new URL("OUTCOME-CONTRACT.yaml", dir), text = readFileSync(real, "utf8");
  if (existsSync(new URL("RESULTS.md", dir))) expect(OutcomeContract.safeParse(parse(text)).success).toBe(true); else expect(text).toMatch(/TO WRITE/);
  for (const f of readdirSync(new URL("rehearsal/", dir))) expect([f, /simulation|rehearsal/i.test(readFileSync(new URL(`rehearsal/${f}`, dir), "utf8"))]).toEqual([f, true]);
  expect(await contractHash("a\r\nb")).toBe(await contractHash("a\nb"));
});
