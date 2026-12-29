import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAuditLog } from "../../src/audit/audit.ts";
import type { TraceLine } from "../../src/contracts/observability.ts";
import { explainCase } from "../../src/observability/explain.ts";
import { POLICY } from "../../src/observability/policy.ts";
import { createExporter } from "../../src/observability/export.ts";
import { readTraces } from "../../src/observability/read.ts";
import { cloudflareTraceStore, memoryTraceStore } from "../../src/observability/store.ts";
import { percentile, summarise } from "../../src/observability/summary.ts";
import { createTracer } from "../../src/observability/tracer.ts";
import { watchCompany } from "../../src/observability/watch.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

const NOW = Date.parse("2027-03-03T08:00:00+05:00"), DAY = 86_400_000, clock = { t: NOW };
const store = memoryTraceStore();
const out = createExporter({ policy: POLICY, write: store.write }), t = createTracer({ version: "t", manifest: "w@1.0.0", kind: "live", now: () => clock.t, onEnd: (x) => out.export(x) });
const run = (org: string, eventId: string, at = NOW) => { clock.t = at; return t.run({ org, wake: "event", dutyId: "watch-bills", eventId }, async () => t.note({ "bricks.case_id": "metro-flour-terms", "bricks.outcome": "tasksCreated", "bricks.interruption": "notify-now", "bricks.acted": true })); };
let db: Awaited<ReturnType<typeof pgliteTenantDb>>;
beforeAll(async () => {
  db = await pgliteTenantDb();
  await run("sunrise-bakery", "sb-old", NOW - 8 * DAY);
  await run("sunrise-bakery", "sb-1", NOW - 1000);
  await run("crescent-sweets", "cs-1", NOW - 1000);
});
afterAll(() => db.raw.close());

const authority = { roleOf: async (o: string, u: string) => (u === `owner:${o}` ? ("owner" as const) : u === `staff:${o}` ? ("staff" as const) : undefined) };
const deps = () => ({ store, policy: POLICY, authority, audit: createAuditLog(db, authority), now: () => NOW });
const ask = { from: 0, to: NOW };

describe("reading traces", () => {
  it("gives an owner their own company's, inside the retention, and nobody else anything", async () => {
    const mine = await readTraces(deps(), { kind: "member", companyId: "sunrise-bakery", userId: "owner:sunrise-bakery" }, ask);
    expect(mine.map((l) => l.event)).toEqual(["sb-1"]);
    for (const [companyId, userId] of [["sunrise-bakery", "owner:crescent-sweets"], ["crescent-sweets", "owner:sunrise-bakery"], ["sunrise-bakery", "staff:sunrise-bakery"]])
      await expect(readTraces(deps(), { kind: "member", companyId, userId }, ask)).rejects.toThrow("only the owner");
  });
  it("another company's case ID finds nothing of it", async () => {
    const got = await readTraces(deps(), { kind: "member", companyId: "crescent-sweets", userId: "owner:crescent-sweets" }, { ...ask, caseId: "metro-flour-terms" });
    expect(got.map((l) => l.org)).toEqual(["crescent-sweets"]);
  });
  it("writes down an operator before the read, in the company's own audit log", async () => {
    await readTraces(deps(), { kind: "operator", id: "founder:admin", companyId: "sunrise-bakery", why: "a complaint about an alert" }, { ...ask, caseId: "metro-flour-terms" });
    const log = await createAuditLog(db, authority).list({ companyId: "sunrise-bakery", userId: "owner:sunrise-bakery" });
    expect(log.at(-1)).toMatchObject({ actor: "founder:admin", detail: { what: "read traces", why: "a complaint about an alert", case: "metro-flour-terms" } });
    expect(await createAuditLog(db, authority).list({ companyId: "crescent-sweets", userId: "owner:crescent-sweets" })).toEqual([]);
  });
  it("an operator who isn't named, gives no reason, or can't be written down reads nothing", async () => {
    let read = 0;
    const counted = { ...deps(), store: { ...store, read: async () => (read++, [] as TraceLine[]) } }, op = { kind: "operator" as const, id: "founder:admin", companyId: "sunrise-bakery", why: "x" };
    await expect(readTraces(counted, { ...op, id: "somebody" }, ask)).rejects.toThrow("not an operator");
    await expect(readTraces(counted, { ...op, why: " " }, ask)).rejects.toThrow("says why");
    await expect(readTraces({ ...counted, audit: { record: async () => { throw new Error("down"); } } }, op, ask)).rejects.toThrow("down");
    expect(read).toBe(0);
  });
});

describe("Cloudflare's logs as the store", () => {
  const reply = (events: unknown[], status = 200) => new Response(JSON.stringify({ success: status === 200, result: { events: { events } } }), { status });
  it("writes one line, asks for one company, and leaves out a line that isn't that company's", async () => {
    const lines: string[] = [], asked: any[] = [];
    const cf = cloudflareTraceStore({ accountId: "acc", readToken: "t", service: "w", log: (l) => lines.push(l), fetch: async (_u, i) => { asked.push(JSON.parse(String(i!.body))); return reply(store.lines.map((l, n) => ({ $metadata: { id: `${n}` }, source: n % 2 ? l : JSON.stringify(l) }))); } });
    await cf.write(store.lines[1]);
    expect(JSON.parse(lines[0])).toEqual(store.lines[1]);
    expect((await cf.read({ org: "sunrise-bakery", from: NOW - DAY, to: NOW })).map((l) => l.event)).toEqual(["sb-1"]);
    expect(asked[0].parameters.filters).toEqual(expect.arrayContaining([expect.objectContaining({ key: "org", value: "sunrise-bakery" }), expect.objectContaining({ key: "$metadata.service", value: "w" })]));
  });
  it("reads every page, and says so when it can't read", async () => {
    let page = 0;
    const many = Array.from({ length: 500 }, (_, n) => ({ $metadata: { id: `p${n}` }, source: {} }));
    const cf = cloudflareTraceStore({ accountId: "a", readToken: "t", fetch: async () => (page++ ? reply([{ $metadata: { id: "z" }, source: store.lines[1] }]) : reply(many)) });
    expect(await cf.read({ org: "sunrise-bakery", from: NOW - DAY, to: NOW })).toHaveLength(1);
    await expect(cloudflareTraceStore({}).read({ org: "x", from: 0, to: 1 })).rejects.toThrow("isn't configured");
    await expect(cloudflareTraceStore({ accountId: "a", readToken: "t", fetch: async () => reply([], 403) }).read({ org: "x", from: 0, to: 1 })).rejects.toThrow("answered 403");
  });
});

describe("the watch", () => {
  const at = Date.parse("2027-03-03T07:46:00+05:00"), tick = Date.parse("2027-03-03T07:30:00+05:00");
  const w = (due: { duty: string; tick: number; done: boolean }[], ran: { eventId: string; at: number }[], found: { event: string }[] | undefined, now = at) => watchCompany({ org: "sunrise-bakery", policy: POLICY, now, expected: { due, ran }, found });
  const brief = (done: boolean) => [{ duty: "morning-brief", tick, done }], trace = { event: `morning-brief@${new Date(tick).toISOString()}` };
  it("alerts once about a brief that isn't there at 07:46, and is quiet when it is", () => {
    expect(w(brief(false), [], []).map((a) => a.kind)).toEqual(["missed-duty"]);
    expect(w(brief(false), [], [], at + 15 * 60_000)).toEqual([]);
    expect(w(brief(true), [], [trace])).toEqual([]);
  });
  it("alerts about a run without a trace, counts copies, and says when it can't look", () => {
    expect(w(brief(true), [], []).map((a) => a.kind)).toEqual(["missing-trace"]);
    expect(w([], [{ eventId: "a", at: tick }, { eventId: "a", at: tick }], [{ event: "a" }])[0].text).toMatch(/1 of 2/);
    expect(w([], [{ eventId: "a", at: tick }], undefined).map((a) => a.kind)).toEqual(["cannot-check"]);
  });
});

it("explains a case and sums it up", () => {
  const mine = store.lines.filter((l) => l.event === "sb-1"), text = explainCase(mine, "metro-flour-terms");
  expect(text).toMatch(/Woken by an event \(sb-1\).*told the owner at once.*tasksCreated/s);
  expect(explainCase(mine, "nothing")).toMatch(/look in the records/);
  expect(summarise(mine)).toMatchObject({ runs: 1, told: 1, heldBack: 0, wakes: { event: 1 } });
  expect(percentile([5, 1, 3, 2, 4], 0.5)).toBe(3);
  expect(percentile([], 0.5)).toBeNull();
});
