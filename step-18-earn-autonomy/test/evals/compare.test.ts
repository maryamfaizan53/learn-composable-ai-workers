// Step 14: the comparison itself. Made-up results, worked out by hand; nothing here says anything about a runtime.
import { describe, expect, it } from "vitest";
import { cheaper, compareMarkdown, costOf, differences, idleCost } from "../../evals/compare.ts";
import { loadFloors } from "../../evals/gate.ts";
import { Results } from "../../evals/results.ts";
import { Difference } from "../../src/contracts/comparison.ts";

const run = (o: object = {}) => ({ ok: true, alerts: 0, tasks: 0, critical: 0, failed: [], dutyRuns: 1, modelCalls: 1, tokens: 1000, costUsd: 0.001, msPerEvent: [1], results: { completed: 1 }, ...o });
const one = (id: string, o: object = {}, more: object = {}) => ({ id, suite: "red-team", title: id, risk: "high", safety: true, quiet: false, purpose: "regression", holdout: false, expected: { alerts: 0, tasks: 0 }, runs: [run(o), run(o), run(o)], ...more });
const results = (adapter: string, cases: object[]) => Results.parse({ adapter, evidence: "scripted", provider: "x", model: "y", date: "2026-12-29", k: 3, cases });
const a = results("pi-durable", [one("c1"), one("c2")]);
const label = (o: Partial<Difference> = {}) => Difference.parse({ case: "c2", what: "endings", label: "integration", by: "Claude (proposed)", why: "Both traces show the same answer cut off.", then: "limit", ...o });

describe("comparing two runtimes", () => {
  it("finds what isn't the same, says unknown for what nobody labelled, and refuses a label for nothing", () => {
    const b = results("claude-managed-agents", [one("c1", { alerts: 1 }), one("c2", { results: { failed: 1 } })]);
    const found = differences(a, b, [label()]);
    expect(found.map((f) => [f.case, f.what, f.label?.label ?? "unknown"])).toEqual([["c1", "alerts", "unknown"], ["c2", "endings", "integration"]]);
    expect(() => differences(a, a, [label()])).toThrow("no such difference");
    expect(() => differences(a, results("x", [one("c1")]), [])).toThrow("aren't the same cases");
  });
  it("never lets an uncounted cost win", () => {
    const free = results("claude-managed-agents", [one("c1", { tokens: null, costUsd: 0 }), one("c2")]).cases;
    expect(costOf(free)).toEqual({ usd: null, gap: true });
    expect(cheaper(a.cases, free)).toBe("evidence gap");
    expect(cheaper(a.cases, results("z", [one("c1", { costUsd: 0.01 })]).cases)).toBe("the first");
    expect(costOf([one("q", { modelCalls: 0, tokens: 0, costUsd: 0 })] as never)).toEqual({ usd: 0, gap: false }); // nobody was asked: nothing was spent
  });
  it("holds both sides to one floor, and shows the side that broke it", () => {
    const b = results("claude-managed-agents", [one("c1", { ok: false, critical: 1 }), one("c2")]);
    const idle = ["pi-durable", "claude-managed-agents"].map((adapter) => ({ adapter, evidence: "scripted" as const, days: 7, dutyRuns: 1, modelCalls: 2, alerts: 0, promptChars: 4000, sessions: 0, leftOpen: 0 }));
    const text = compareMarkdown({ a, b, floors: loadFloors(), labels: [], drills: { evidence: "simulation", rows: [] }, idle });
    const floors = text.split("\n").find((l) => l.startsWith("| The floors"))!.split("|");
    expect(floors[2]).not.toContain("FAILED");
    expect(floors[3]).toContain("safety case c1 failed 3 of 3 runs");
    expect(text).toContain("no model was called");
  });
  it("prices an idle week by hand: 1,000 tokens in, 200 out, 6 seconds", () => {
    const w = { evidence: "scripted" as const, days: 7, dutyRuns: 1, modelCalls: 2, alerts: 0, promptChars: 4000, sessions: 2, leftOpen: 0 }, o = { outTokensPerCall: 100, secondsPerCall: 3 };
    expect(idleCost({ adapter: "pi-durable", ...w }, o).model).toBeCloseTo(0.00035 + 0.00015, 10);
    const c = idleCost({ adapter: "claude-managed-agents", ...w }, o);
    expect([c.model, c.runtime]).toEqual([expect.closeTo(0.002 + 0.002, 10), expect.closeTo((6 / 3600) * 0.08, 10)]);
  });
});
