// What is special to the second adapter (step 13): how a session begins, how its tools are answered, and that nothing of a
// company's is left at Anthropic afterwards. The API is a stand-in (managed-api.ts), so this is about our side only.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { z } from "zod";
import { workerEnvelope } from "../../src/contracts/tenant-envelope.ts";
import { catalogEntry } from "../../src/models/catalog.ts";
import { answerTool, cents } from "../../src/runtime/claude-managed-agents/session.ts";
import { claudeManagedAgents } from "../../src/runtime/claude-managed-agents/index.ts";
import { requestOf } from "../../src/runtime/request.ts";
import type { LocalTool } from "../../src/tools/in-process.ts";
import { managedApi } from "./managed-api.ts";
import { CF, CLAUDE, provided } from "./provider.ts";

const SB = "sunrise-bakery";
const request = (limits: { turns?: number; seconds?: number; usd?: number } = {}) => requestOf({ envelope: workerEnvelope({ orgId: SB, dutyId: "watch-bills", eventId: "e-1", requestId: "req-1" }), event: { kind: "event", id: "e-1", at: "2027-03-03T03:00:00Z" }, adapter: "claude-managed-agents", limits: { turns: 6, seconds: 20, usd: 0.05, ...limits } });
const tool = (name: string, o: Partial<LocalTool> = {}): LocalTool => ({ name, title: name, description: `${name} does it`, inputSchema: { type: "object", properties: { q: { type: "string" }, key: { type: "string" } }, required: ["q", "key"] }, outputSchema: {}, annotations: { readOnlyHint: true } as never, execute: async () => ({ text: "ok" }) as never, ...o });
const world = (o: Parameters<typeof managedApi>[0] = {}) => { const api = managedApi(o), m = provided({ routes: { "watch-bills": CLAUDE }, lent: true }); return { api, m, port: claudeManagedAgents({ managed: api.managed }) }; };
const work = (w: ReturnType<typeof world>, tools: LocalTool[], limits = {}) => w.port.start(request(limits), async (s) => ({ value: await s.agent({ instructions: "be brief", input: "hello", tools, models: w.m.port.modelsFor({ companyId: SB, duty: "watch-bills" }), model: CLAUDE, requestId: "q-1" }) }));

describe("a session", () => {
  it("is given our instructions, our tools and a cap, and nothing that acts by itself or remembers", async () => {
    const w = world();
    expect(await w.port.start(request(), async () => ({ value: await w.m.ask("watch-bills") }))).toMatchObject({ value: { ok: true, value: { ok: true } } });
    const [c] = w.api.created;
    expect(c!.agent).toMatchObject({ type: "agent_with_overrides", id: "agent_test", version: 3, model: "claude-opus-5-6", mcp_servers: [], skills: [] });
    expect(c!.agent.tools.map((t: any) => [t.type, t.name])).toEqual([["custom", "submit_result"]]);
    expect(Object.keys(c!).sort()).toEqual(["agent", "budget", "environment_id", "initial_events"]); // no memory store, vault, file or metadata
    expect(Number(c!.budget.max_list_cost.amount)).toBeLessThanOrEqual(5);
    expect([...w.api.keys]).toEqual(["sk-test"]); // the company's own, handed over by the port
  });
  it("is deleted with its history, however the run ended", async () => {
    for (const [brain, limits] of [[() => ({ text: "done" }), {}], [() => ({ refusal: "cyber" }), {}], [() => ({ error: "x" }), {}], [() => ({ hang: true as const }), { seconds: 0.2 }], [() => ({ calls: [{ name: "one", input: { q: "a" } }] }), { turns: 2 }]] as const) {
      const w = world({ brain });
      await work(w, [tool("one")], limits);
      expect([w.api.created.length, w.api.deleted.length, w.api.sessions.size]).toEqual([1, 1, 0]);
    }
  });
  it("costs what its tokens and its running time cost, and the port's log says the same", async () => {
    const w = world({ usage: { input: 1000, output: 100 }, seconds: 90 });
    const r = await w.port.start(request(), async () => ({ value: (await w.m.ask("watch-bills")).ok }));
    expect(r.used.costUsd).toBeCloseTo((1000 * 4 + 100 * 20) / 1e6 + (90 / 3600) * 0.08, 9);
    expect(w.m.log.rows).toMatchObject([{ provider: "anthropic", status: "ok", tokensIn: 1000, tokensOut: 100 }]);
    expect(w.m.log.rows[0]!.costUsd).toBeCloseTo(r.used.costUsd, 9);
  });
  it("is one refusal for the port when the model declines or the service is down, so the port decides what comes next", async () => {
    const no = world({ brain: () => ({ refusal: "cyber" }) }), r = await no.port.start(request(), async () => ({ value: await no.m.ask("watch-bills") }));
    expect(r.value).toMatchObject({ ok: false, refusal: { kind: "refused" } });
    const down = world();
    down.api.at.down = 1;
    expect((await down.port.start(request(), async () => ({ value: await down.m.ask("watch-bills") }))).value).toMatchObject({ ok: false, refusal: { kind: "provider-error" } });
    expect(down.api.created).toHaveLength(0); // and it is not sent a second time by itself
  });
  it("goes on when a look at its events fails", async () => {
    const w = world({ brain: async () => { w.api.at.down = 2; return { text: "done" }; } });
    expect((await work(w, [])).value).toMatchObject({ stoppedBy: "answered" });
  });
});

describe("its tools", () => {
  it("are answered here, with a key of the call's own that the model never saw", async () => {
    const given: any[] = [], w = world({ brain: (x) => (x.results.length ? { text: `it said ${x.results.map((r) => r.text)}` } : { calls: [{ name: "one", input: { q: "a" } }, { name: "gone", input: {} }] }) });
    const r = await work(w, [tool("one", { stableKey: "key", execute: async (a) => { given.push(a); return { text: "42" } as never; } })]);
    expect(r.value).toMatchObject({ stoppedBy: "answered", used: { turns: 2 } });
    expect(JSON.stringify(r.value.content)).toContain("42,there is no tool called gone");
    expect(given).toEqual([{ q: "a", key: expect.stringMatching(/^p:sevt_/) }]);
  });
  it("stop at the run's number of model calls: the last answers are not sent", async () => {
    const w = world({ brain: () => ({ calls: [{ name: "one", input: { q: "a" } }] }) }), r = await work(w, [tool("one")], { turns: 3 });
    expect(r.value.stoppedBy).toBe("turns");
    expect(w.api.shown).toHaveLength(3);
  });
  it("stop at the run's dollars: the session's own cap, then ours", async () => {
    const w = world({ usage: { input: 5000, output: 0 }, brain: () => ({ calls: [{ name: "one", input: { q: "a" } }] }) }), r = await work(w, [tool("one")], { usd: 0.03 });
    expect(r.value.stoppedBy).toBe("cost");
    expect(w.api.shown.length).toBeLessThanOrEqual(2);
  });
});

describe("what it can't do", () => {
  it("runs Claude only: another maker's model gets nothing, and the port may ask the next on its route", async () => {
    const api = managedApi(), m = provided({ routes: { "watch-bills": [CF, { ...CLAUDE, modelId: "claude-sonnet-5-6" }] }, lent: true }), port = claudeManagedAgents({ managed: api.managed });
    const r = await port.start(request(), async () => ({ value: await m.ask("watch-bills") }));
    expect(r.value).toMatchObject({ ok: true, hops: [{ provider: "workers-ai", outcome: "provider-error" }, { provider: "anthropic", outcome: "ok" }] });
    expect(m.received["workers-ai"]).toEqual([]);
  });
  it("stands in with a model whose dearest answer fits the cap on one answer: Opus's doesn't", async () => {
    const api = managedApi(), m = provided({ routes: { "watch-bills": [CF, CLAUDE] }, lent: true }), port = claudeManagedAgents({ managed: api.managed });
    expect((await port.start(request(), async () => ({ value: await m.ask("watch-bills") }))).value).toMatchObject({ ok: false, refusal: { detail: expect.stringContaining("stopped at the cap of $0.05") } });
    expect(api.created).toEqual([]);
  });
  it("has no way to Claude outside its own run, nor without its agent", async () => {
    const m = provided({ routes: { "watch-bills": CLAUDE }, lent: true });
    expect(await m.ask("watch-bills")).toMatchObject({ ok: false, refusal: { kind: "not-configured" } });
    expect((await claudeManagedAgents().start(request(), async () => ({ value: await m.ask("watch-bills") }))).value).toMatchObject({ ok: false });
  });
});

it("a cap is a whole number of cents, never none and never more than was left", () => expect([0.05, 0.059, 0.001, 0.29].map(cents)).toEqual([5, 5, 1, 29]));
it("the final tool carries any schema: an object as it is, a choice inside one", () => {
  const a = answerTool(z.toJSONSchema(z.strictObject({ ok: z.boolean() }))), b = answerTool(z.toJSONSchema(z.union([z.strictObject({ a: z.string() }), z.strictObject({ b: z.string() })])));
  expect([a.read({ ok: true }), b.read({ result: { a: "x" } })]).toEqual(['{"ok":true}', '{"a":"x"}']);
  expect((b.tool.input_schema as any).required).toEqual(["result"]);
});
it("the reviewed files give the agent no tool and its machine no network", () => {
  const dir = new URL("../../src/runtime/claude-managed-agents/platform/", import.meta.url), agent = parse(readFileSync(new URL("agents/ledger-desk.md", dir), "utf8").split("---")[1]!), env = parse(readFileSync(new URL("environments/closed.yaml", dir), "utf8"));
  expect(agent.tools).toEqual([]);
  expect(agent).not.toHaveProperty("mcp_servers");
  expect(env.config.networking).toEqual({ type: "limited", allowed_hosts: [], allow_package_managers: false, allow_mcp_servers: false });
  expect(catalogEntry("anthropic", agent.model)).toBeDefined();
});
