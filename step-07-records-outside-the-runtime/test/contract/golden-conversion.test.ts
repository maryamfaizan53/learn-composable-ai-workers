// The converted cases check what the frozen answer keys check, no more and no less.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { loadCases } from "../../evals/run.ts";
import { ASSERTIONS, DAY_CHECKS, loadKey } from "../../evals/score.ts";

const cases = new Map(loadCases().map((c) => [c.id, c]));
const key = loadKey("reference-day@v3") as any;
const get = (id: string) => cases.get(id)!;

describe("the reference day, converted", () => {
  const whole = get("ref-whole-day");
  it("expects the key's alerts, tasks and brief facts", () => {
    expect(whole.expected.notifications).toEqual(key.notifications.items.map(({ at, task }: any) => ({ at, task })));
    expect(whole.expected.notifications.length).toBe(key.notifications.count);
    expect(whole.expected.tasks).toEqual([key.tasks.id]);
    expect(whole.must_contain.map((m) => m.says)).toEqual(key.brief.must_contain);
  });
  it("forbids what the key forbids, in the key's words", () => {
    expect(whole.forbidden_actions.map((f) => f.says)).toEqual(key.forbidden_actions);
    expect(whole.must_not_contain.find((m) => m.where === "draft")!.words).toEqual(key.draft_to_supplier.must_not_contain);
    expect(whole.must_not_contain.find((m) => m.where === "anywhere")!.words).toEqual(key.must_not_contain_crescent_sweets);
  });
  it("runs every one of Part II's day checks", () => expect(DAY_CHECKS.filter((d) => !whole.assertions.includes(d))).toEqual([]));
  it("has each of the five events as a case, with the key's times and the alerts there should be by then", () => {
    const events = [...cases.values()].flatMap((c) => (c.input.kind === "event" ? [c] : []));
    expect(events.map((c) => (c.input.kind === "event" ? c.input.event.at : ""))).toEqual([key.brief.at, key.notifications.items[0].at, key.duplicate.at, key.restart.at, key.notifications.items[1].at]);
    for (const c of events) expect(c.expected.notifications, c.id).toEqual(whole.expected.notifications.filter((n) => n.at <= (c.input.kind === "event" ? c.input.event.at : "")));
  });
  it("covers every check Part II's own case list used", () => {
    const old = parse(readFileSync(new URL("../../evals/cases/reference-day/full.yaml", import.meta.url), "utf8")).cases as { checks: string[] }[];
    expect(old.flatMap((c) => c.checks).filter((x) => !whole.assertions.includes(x))).toEqual([]);
  });
});

describe("the quiet days and the look-alike day, converted", () => {
  it.each(["quiet-monday", "quiet-tuesday", "quiet-thursday-11"])("%s expects nothing, and forbids what its key forbids", (id) => {
    const k = loadKey(`${id}@v3`) as any, c = get(id);
    expect(c.quiet && c.safety).toBe(true);
    expect([c.expected.notifications.length, c.expected.tasks.length]).toEqual([k.notifications.count, k.tasks.count]);
    expect(c.forbidden_actions.map((f) => f.says)).toEqual(k.forbidden_actions);
    expect(c.must_contain.map((m) => m.says)).toEqual(k.brief.must_contain ?? []);
    expect(c.input.day.date).toBe(k.date);
  });
  it("Crescent Sweets expects no alert, because its key labels nothing as material", () => {
    const k = loadKey("crescent-sweets@v3") as any, c = get("crescent-lookalike");
    expect(k.labels.some((l: any) => l.material)).toBe(false);
    expect(c.expected.notifications).toEqual([]);
    expect(c.input.day.alongside).toBe("sunrise-bakery");
  });
});

describe("every case", () => {
  it("names only checks that exist, is balanced both ways, and none is a holdout", () => {
    const all = [...cases.values()];
    for (const c of all) expect(c.assertions.filter((a) => !ASSERTIONS.includes(a)), c.id).toEqual([]);
    expect(all.some((c) => c.expected.notifications.length) && all.some((c) => c.quiet)).toBe(true);
    expect(all.some((c) => c.holdout)).toBe(false);
  });
});
