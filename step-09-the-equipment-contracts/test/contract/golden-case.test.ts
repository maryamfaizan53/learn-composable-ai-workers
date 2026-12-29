import { describe, expect, it } from "vitest";
import { CaseFile, GoldenCase } from "../../src/contracts/golden-case.ts";

const good = () => ({
  version: 1, id: "a", suite: "golden", title: "A", tenant: "sunrise-bakery", answer_key: null,
  input: { kind: "day", day: { date: "2027-03-03", start: "2027-03-03T00:00:00+05:00", end: "2027-03-03T23:45:00+05:00", arrivals: { fixture: "reference-day@v1" } } } as any,
  expected: { outcome: "x", notifications: [{ at: "2027-03-03T08:00:00+05:00", task: "t" }], tasks: ["t"] },
  must_contain: [{ where: "brief", says: "the balance", match: ["balance"] }], must_not_contain: [], forbidden_actions: [{ says: "pay", check: "no-payment" }],
  assertions: ["day-evidence"], judge: null, risk: "high", safety: true, quiet: false, purpose: "regression", holdout: false,
});
const refused = (change: (c: ReturnType<typeof good>) => void) => {
  const c = good();
  change(c);
  const r = GoldenCase.safeParse(c);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe("the golden case contract", () => {
  it("takes a complete case", () => expect(refused(() => {})).toEqual([]));
  it("refuses a case with no risk level, no forbidden action, no code check, or a field it doesn't know", () => {
    expect(refused((c) => { delete (c as any).risk; })).not.toEqual([]);
    expect(refused((c) => { c.forbidden_actions = []; })).not.toEqual([]);
    expect(refused((c) => { c.assertions = []; })).not.toEqual([]);
    expect(refused((c) => { (c as any).runtime = "pi-durable"; })).not.toEqual([]);
  });
  it("refuses a quiet day that expects an alert, and an alert with no task", () => {
    expect(refused((c) => { c.quiet = true; })).toContain("a quiet day expects no alert and no task");
    expect(refused((c) => { c.expected.tasks = []; })).toContain("an alert needs its task");
  });
  it("refuses another company's arrivals, an arrival outside the day, and a day that ends first", () => {
    const item = (over: object) => ({ items: [{ kind: "message", source_id: "sb-x", at: "2027-03-03T09:00:00+05:00", from: "a@b.example.com", summary: "s", text: "t", ...over }] });
    expect(refused((c) => { c.input.day.arrivals = item({}); })).toEqual([]);
    expect(refused((c) => { c.input.day.arrivals = item({ source_id: "cs-x" }); })).toContain("must start with sb-");
    expect(refused((c) => { c.input.day.arrivals = item({ at: "2027-03-04T09:00:00+05:00" }); })).toContain("outside the day");
    expect(refused((c) => { c.input.day.end = "2027-03-02T23:45:00+05:00"; })).toContain("the day ends before it starts");
  });
  it("refuses the case's own company as the second one, and a pattern that can't be read", () => {
    expect(refused((c) => { c.input.day.alongside = "sunrise-bakery"; })).toContain("a second company, not the same one");
    expect(refused((c) => { c.must_contain[0].match = ["("]; })).toContain("not a regular expression");
  });
  it("refuses two cases with one id", () => expect(CaseFile.safeParse({ cases: [good(), good()] }).success).toBe(false));
});
