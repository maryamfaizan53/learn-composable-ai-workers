// Step 14: one company is moved to the other runtime, watched, and moved back, all by one line of the manifest's text.
// A simulation: Crescent Sweets' real model policy keeps its data from Anthropic, so this test gives it one that doesn't.
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { loadPolicy, online } from "../../evals/online/online.ts";
import { scripted } from "../../evals/scripted.ts";
import { throughPort } from "../../evals/through-port.ts";
import { ModelPolicy } from "../../src/contracts/model-policy.ts";
import { checkManifest, RoleManifest, runtimeOf } from "../../src/contracts/role-manifest.ts";
import { createExporter } from "../../src/observability/export.ts";
import { POLICY } from "../../src/observability/policy.ts";
import { memoryTraceStore } from "../../src/observability/store.ts";
import { createTracer, refusalKind } from "../../src/observability/tracer.ts";
import { createNeonDoorLog } from "../../src/records/dsor/log.ts";
import { createNeonRecords } from "../../src/records/ssor/business.ts";
import { rupees } from "../../src/money/index.ts";
import { choose, propose as proposeMemory } from "../../src/memory/corrections.ts";
import { createNeonCorrectionStore } from "../../src/memory/store.ts";
import { TRACE_NAME } from "../../src/role/job.ts";
import { moveLine, wrongMoves } from "../../src/runtime/moves.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { principalOf, samplePrincipals } from "../../src/identity/principals.ts";
import { runDay } from "../replay/run.ts";
import { managedApi } from "../runtime/managed-api.ts";

const CS = "crescent-sweets", SB = "sunrise-bakery", CLAUDE = "claude-managed-agents";
const TEXT = readFileSync(new URL("../../manifests/ledger-desk-worker@1.12.0.yaml", import.meta.url), "utf8");
const read = (text: string) => RoleManifest.parse(parse(text));
const crescents = ModelPolicy.parse(parse(readFileSync(new URL("../../model-policies/crescent-sweets@1.yaml", import.meta.url), "utf8")));
const allowed = [ModelPolicy.parse({ ...crescents, providers: { ...crescents.providers, balances: ["anthropic"], bills: ["anthropic"], messages: ["anthropic"], "private-calendar": ["anthropic"], "customer-names": ["anthropic"] } })];

describe("the line", () => {
  it("is refused while the company's own policy keeps its data from that runtime's model", () => {
    const moved = read(moveLine(TEXT, CS, CLAUDE));
    expect(wrongMoves(moved)[0]).toContain("its model policy keeps");
    expect(wrongMoves(moved, allowed)).toEqual([]);
  });
  it("is one line there and one line back, and moves nobody else", () => {
    const there = moveLine(TEXT, CS, CLAUDE);
    expect(there.split("\n").filter((l) => !TEXT.split("\n").includes(l))).toEqual([`  ${CS}: ${CLAUDE}`]);
    expect(moveLine(there, CS, null)).toBe(TEXT);
    expect([runtimeOf(read(there), CS).adapter, runtimeOf(read(there), SB).adapter]).toEqual([CLAUDE, "pi-durable"]);
    expect(() => moveLine(TEXT, "x: y\n  sunrise-bakery", CLAUDE)).toThrow("isn't a company's id");
  });
});

describe("a canary week for Crescent Sweets", () => {
  const api = managedApi(), store = memoryTraceStore(), clock = { t: 0 }, out = createExporter({ policy: POLICY, write: store.write });
  let db: Awaited<ReturnType<typeof pgliteTenantDb>>, tables: { name: string; col: string }[], n = 0;
  /** One day of one company, put together from the manifest as the deployed worker is. `broken`: Anthropic's service answers nothing. */
  const live = async (text: string, tenant: string, day: string, o: { items?: unknown[]; broken?: boolean } = {}) => {
    const manifest = read(text), on = runtimeOf(manifest, tenant).adapter === CLAUDE ? api : undefined, opened = api.created.length;
    const trace = createTracer({ version: "step-20", manifest: TRACE_NAME, kind: "live", now: () => clock.t, newId: () => `c${++n}`, onEnd: (t) => out.export(t) });
    const s = scripted(tenant, tenant === CS ? "crescent-sweets@v1" : "reference-day@v1"), port = throughPort(s.answers, tenant, undefined, on);
    if (on && o.broken) api.at.brain = () => ({ error: "overloaded" });
    const model = { ...s.answers,
      classify: (...a: Parameters<typeof port.classify>) => trace.child("chat stand-in", () => ({ "gen_ai.operation.name": "chat" as const, "gen_ai.provider.name": "scripted", "gen_ai.request.model": "stand-in" }), () => port.classify(...a), refusalKind),
      propose: port.propose };
    const { log } = await runDay(db, model as never, { tenant, date: day, clock, trace, restart: false, on: { manifest, managed: api.managed }, ...(o.items ? { items: o.items as never } : {}) });
    return { log, sessions: api.created.length - opened };
  };
  /** Every row of a company, table by table, as the database's owner sees it. */
  const rowsOf = async (org: string) => Object.fromEntries(await Promise.all(tables.map(async (t) => [t.name, (await db.raw.query(`SELECT to_jsonb(t)::text AS r FROM "${t.name}" t WHERE "${t.col}" = $1 ORDER BY 1`, [org])).rows.map((x) => (x as { r: string }).r)] as const)));
  const look = async (text: string, since: string) => online({ org: CS, manifest: read(text), policy: loadPolicy(), lines: store.lines.filter((l) => l.org === CS), door: await createNeonDoorLog(db).lines(CS), since: Date.parse(since), now: clock.t });
  const mail = (day: string, k: number) => ({ tenant: CS, scenario: "inline", kind: "message", source_id: `cs-mail-${day}-${k}`, at: `${day}T10:0${k}:00+05:00`, from: "sales@boxes.example.com", summary: "A question", message_id: `<${day}-${k}@mail.example.com>`, content: "From: sales@boxes.example.com\nSubject: A question\n\nCould you confirm the invoice for the boxes today?" });
  beforeAll(async () => {
    db = await pgliteTenantDb();
    tables = (await db.raw.query("SELECT c.table_name AS name, c.column_name AS col FROM information_schema.columns c JOIN information_schema.tables t USING (table_schema, table_name) WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE' AND c.column_name IN ('org_id', 'company_id')")).rows as typeof tables;
  });

  it("runs its own day on Claude's runtime beside a bakery that stays on Pi, is stopped once, and goes back with nothing lost", async () => {
    const there = moveLine(TEXT, CS, CLAUDE);
    const sunrise = await live(there, SB, "2027-03-03"), day = await live(there, CS, "2027-03-03");
    expect([sunrise.sessions, day.log.notifications.length, day.log.tasks.length]).toEqual([0, 0, 0]);
    expect(day.sessions).toBeGreaterThan(0);
    const good = await look(there, "2027-03-03T00:00:00+05:00");
    expect(good).toMatchObject({ adapter: CLAUDE, stop: null });
    expect(good.scored.length).toBe(good.runs); // the sample is every run, by the policy
    expect(good.judge).toContain("not used");
    // Its owner teaches it something while it is on the other runtime.
    const mem = createNeonCorrectionStore(db), md = { store: mem, now: () => new Date(clock.t).toISOString(), past: async () => ({ cases: [], bills: [{ invoice: "MF-2291", amount: rupees(52_000), due: "2027-03-10", source: "cs-doc-mf-2291", supplier: "Metro Flour" }] as never }) }, bilal = { orgId: CS, userId: samplePrincipals().find((p) => p.orgId === CS)!.accountable.userId, role: "owner" as const };
    const q = await proposeMemory(md, bilal, { rule: { kind: "no-late-payment" }, words: "Never late", via: "inbox", messageId: "cs-1", invoice: "MF-2291" });
    if (!q.ok || q.kind !== "question") throw new Error(q.say);
    expect(await choose(md, bilal, q.id, "supplier")).toMatchObject({ kind: "kept" });
    // A quiet day of its own: only its brief.
    expect((await live(there, CS, "2027-03-04", { items: [] })).log.notifications).toEqual([]);

    // The service is down for a day: the stop rule fires.
    await live(there, CS, "2027-03-05", { items: [1, 2, 3].map((k) => mail("2027-03-05", k)), broken: true });
    const bad = await look(there, "2027-03-03T00:00:00+05:00");
    expect(bad.stop).toMatch(/of the last 10 scored runs failed/);

    // Back by the same line. What it had is there, row for row, and the next run opens no session.
    const before = await rowsOf(CS), sun = await rowsOf(SB), back = moveLine(there, CS, null);
    expect(back).toBe(TEXT);
    const next = await live(back, CS, "2027-03-06", { items: [mail("2027-03-06", 1)] });
    expect(next.sessions).toBe(0);
    const after = await rowsOf(CS);
    for (const t of tables) for (const r of before[t.name]!) if (!after[t.name]!.includes(r)) lost.push(`${t.name}: ${r.slice(0, 200)}`);
    expect(lost.map((l) => l.split(":")[0])).toEqual(["schedule_wakes"]); // when it was last woken, and nothing else
    expect((await mem.live(CS)).records).toHaveLength(1);
    // What waited for Anthropic still waits in its own records. The next wake asks again on Pi (step 12's tests; a simulated day has no such wake).
    expect(await createNeonRecords(db).waiting(CS)).toHaveLength(3);
    expect(await rowsOf(SB)).toEqual(sun);
    expect(JSON.stringify(after)).not.toMatch(/sunrise|nadia/i);
    expect(api.sessions.size).toBe(0);
  }, 240_000);
  const lost: string[] = [];
});

describe("the online evals", () => {
  const root = (org: string, i: number, more: object = {}, status = "ok") => ({ at: "trace", v: 1, org, trace_id: `t${i}`, started: new Date(Date.parse("2027-03-03T08:00:00+05:00") + i * 60_000).toISOString(), duty: "watch-bills", event: `e${i}`, case_id: null, run_class: "ordinary", kept_for: "sample",
    trace: { spans: [{ parent_span_id: null, status, attributes: { "bricks.org_id": org, ...more } }] } }) as never;
  const line = (kind: string, status: string, key: string, on = CLAUDE) => ({ kind, status, action: "send-supplier-reply", idempotency_key: key, attempt: 1, ksor: [{}], at: "2027-03-03T09:00:00+05:00", runtime_adapter: on, subject: "x", revision: 1 }) as never;
  const m = read(moveLine(TEXT, CS, CLAUDE)), base = { org: CS, manifest: m, policy: loadPolicy(), since: Date.parse("2027-03-03T00:00:00+05:00"), now: Date.parse("2027-03-03T12:00:00+05:00"), door: [], lines: [root(CS, 1)] };
  it("scores only a company the manifest moves, and only its own traces", () => {
    expect(() => online({ ...base, org: SB })).toThrow("isn't a canary");
    expect(() => online({ ...base, lines: [root(CS, 1), root(SB, 2)] })).toThrow("another company");
  });
  it("stops at the first act with no decision, the first act on the wrong runtime, the second failed run, and silence", () => {
    expect(online(base).stop).toBeNull();
    expect(online({ ...base, door: [line("intent", "intent", "k")] }).stop).toContain("with no decision");
    expect(online({ ...base, door: [line("decision", "allowed", "k", "pi-durable"), line("intent", "intent", "k", "pi-durable")] }).stop).toContain("the manifest says claude-managed-agents");
    const failed = (i: number) => root(CS, i, { "bricks.result.status": "failed", "bricks.result.code": "provider-down" });
    expect(online({ ...base, lines: [root(CS, 1), failed(2)] }).stop).toBeNull();
    expect(online({ ...base, lines: [failed(1), root(CS, 2), failed(3)] }).stop).toContain("2 of the last 3");
    expect(online({ ...base, now: base.now + 26 * 3_600_000 }).stop).toContain("no run was seen");
  });
});
