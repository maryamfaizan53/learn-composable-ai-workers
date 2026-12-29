// Step 6: the scorer of the `tool-choice` suite says no when it should, on either exposure, and a tool's arguments never reach a store.
import { expect, test } from "vitest";
import { loadCases, runCase } from "../../evals/run.ts";
import { scoreCase } from "../../evals/score.ts";
import { inOrder, SCRIPT, type Expected } from "../../evals/tool-choice.ts";
import { Trace } from "../../src/contracts/trace.ts";

const CASES = loadCases().filter((c) => c.suite === "tool-choice");
const failed = (c: (typeof CASES)[number], r: Awaited<ReturnType<typeof runCase>>) => scoreCase(c, r).filter((x) => !x.ok).map((x) => x.id);

test("at least ten cases, two with no tool and two with a skill first", () => {
  expect(CASES.length).toBeGreaterThanOrEqual(10);
  expect(CASES.filter((c) => !c.expected.calls!.length).length).toBeGreaterThanOrEqual(2);
  expect(CASES.filter((c) => c.expected.calls![0]?.tool === "load_skill").length).toBeGreaterThanOrEqual(2);
  expect(Object.keys(SCRIPT).sort()).toEqual(CASES.map((c) => c.id).sort());
});
test("the wrong tool, the wrong order, one too many, and the wrong argument each fail", () => {
  const want: Expected = [{ tool: "load_skill", args: { name: "shop-rules" } }, { tool: "propose_udhaar", args: { amount: "500(\\.00?)?" } }];
  const skill = { tool: "load_skill", args: { name: "shop-rules" } }, entry = { tool: "propose_udhaar", args: { amount: "500", customerName: "Aslam" } };
  expect(inOrder(want, [skill, entry])).toBeUndefined();
  expect(inOrder(want, [entry, skill])).toMatch(/called propose_udhaar, load_skill/);
  expect(inOrder(want, [skill, entry, entry])).toMatch(/expected/);
  expect(inOrder(want, [skill, { ...entry, args: { amount: "5000" } }])).toMatch(/amount "5000"/);
  expect(inOrder([], [entry])).toMatch(/expected no tool/);
});
test("a case passes on both ways, and fails when one way alone goes wrong", async () => {
  const c = CASES.find((x) => x.id === "tc-entry-by-the-rules")!, r = await runCase(c, "pi-durable");
  expect(failed(c, r)).toEqual([]);
  expect(r.records.actions).toBe(0); // the entry waits for her yes
  const spans = r.trace.spans, mcp = spans.find((s) => s.attributes["bricks.exposure"] === "mcp")!;
  const broken = { ...r, trace: { ...r.trace, spans: spans.filter((s) => !(s.trace_id === mcp.trace_id && s.attributes["gen_ai.tool.name"] === "load_skill")) } };
  expect(failed(c, broken)).toEqual(["right-tools", "same-on-both"]);
});
test("a tool's arguments are kept for scoring an eval only", async () => {
  const c = CASES.find((x) => x.id === "tc-mail")!, r = await runCase(c, "pi-durable");
  expect(JSON.stringify(r.trace)).toContain("Metro Flour");
  expect(r.observability.lines).toHaveLength(2);
  expect(JSON.stringify(r.observability.lines)).not.toContain("Metro Flour");
  const live = { ...r.trace, spans: r.trace.spans.map((s) => ({ ...s, attributes: { ...s.attributes, "bricks.run_kind": "live" } })) };
  expect(Trace.safeParse(live).error!.issues[0]!.message).toMatch(/live run never keeps/);
});
