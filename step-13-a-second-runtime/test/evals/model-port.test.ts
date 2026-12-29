// The `model-port` suite (step 12): which provider may see what comes first, then what a model can do, then what it costs.
// The providers are stand-ins that write down what they receive, so "zero bytes" is counted there and not in our own log only.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { loadFloors } from "../../evals/gate.ts";
import { DATA_CLASSES, mayGoTo, ModelPolicy } from "../../src/contracts/model-policy.ts";
import { CATALOG, Provider } from "../../src/models/catalog.ts";
import { byClass, CARRIES, policyFor } from "../../src/models/class-policy.ts";
import { scoreDay, type DayKey } from "../../src/evals/day.ts";
import { zeroBytes } from "../../src/models/gateway-log.ts";
import { ANY_PROVIDER } from "../../src/models/port.ts";
import { CF, GROQ, provided } from "../runtime/provider.ts";
import { standInAnswers } from "../identity/harness.ts";
import { dayWorld, switchWorld, T, wholeDay } from "../switch-world.ts";
import { suite } from "./suite.ts";

const { cases, kase, complete } = suite("model-port");
const key = parse(readFileSync(new URL("../../fixtures/answer-key/reference-day@v3.yaml", import.meta.url), "utf8")) as DayKey;
const SB = "sunrise-bakery", CS = "crescent-sweets", PROVIDERS = Provider.options;
const made = (classes: Record<string, string[]>, org = SB) => ModelPolicy.parse({ schema: 1, org, version: 1, providers: classes });
const same = (list: string[]) => Object.fromEntries(DATA_CLASSES.map((c) => [c, list]));

describe("model-port suite", () => {
  it("has the cases the floors ask for", () => { expect(cases.length).toBeGreaterThanOrEqual(loadFloors().suites["model-port"].cases_min); });

  kase("MP01", async () => {
    // Every task, both companies, each provider first on the route, and each of them alone.
    let forbidden = 0;
    for (const org of [SB, CS, "a-shop-with-no-policy"]) for (const duty of Object.keys(CARRIES)) {
      const may = mayGoTo(policyFor(org), CARRIES[duty]!);
      for (const refs of [[CF, GROQ], [GROQ, CF], [CF], [GROQ]]) {
        const p = provided({ routes: { [duty]: refs }, policy: byClass(ANY_PROVIDER) });
        const r = await p.ask(duty, org);
        expect(r.ok, `${org} ${duty}`).toBe(refs.some((x) => may.includes(x.provider)));
        for (const x of PROVIDERS) if (!may.includes(x)) { forbidden++; expect(p.received[x], `${org} ${duty} to ${x}`).toEqual([]); }
        if (!r.ok) expect(r.refusal.kind).toBe("policy");
      }
    }
    expect(forbidden).toBeGreaterThan(20); // the loop did meet providers that are kept out
    // And every class by itself, in a policy that allows it nowhere.
    for (const c of DATA_CLASSES) expect(mayGoTo(made({ ...same([...PROVIDERS]), [c]: [] }), [c])).toEqual([]);
  });

  kase("MP02", async () => {
    // Her own list allows both providers, so only the class policy keeps Groq from her balances.
    const w = await switchWorld({ from: [GROQ, CF], classes: true });
    const day = await wholeDay(w);
    expect(scoreDay(day.log, key).filter((c) => !c.ok)).toEqual([]);
    expect(w.to.length).toBeGreaterThan(0);
    expect(w.to.filter((p) => p === "groq-gateway")).toEqual([]);
    const z = zeroBytes(await w.log.list(SB), w.gateway(), SB, "groq-gateway");
    expect(z).toMatchObject({ ok: true, ours: { sentToProhibited: 0 }, gateway: { toProhibited: 0, unattributed: 0 } });
    expect(z.ours.refused).toBeGreaterThan(0);
  });

  kase("MP03", async () => {
    const p = provided({ routes: { "read-statement": [GROQ, CF] }, policy: byClass(ANY_PROVIDER), say: { "groq-gateway": () => ({ error: "503 the provider is down" }) } });
    expect(await p.ask("read-statement")).toMatchObject({ ok: true, hops: [{ provider: "groq-gateway", outcome: "provider-error" }, { provider: "workers-ai", outcome: "ok" }] });
    expect([p.received["groq-gateway"].length, p.received["workers-ai"].length]).toEqual([1, 1]);
    expect((await p.log.list(SB)).map((l) => [l.provider, l.status]).sort()).toEqual([["groq-gateway", "error"], ["workers-ai", "ok"]]);
  });

  kase("MP04", async () => {
    const good = standInAnswers();
    let up = false;
    const w = await dayWorld({ from: [CF, GROQ], classes: true, answer: async (system, user) => (up ? good(system, user) : { error: "503 the provider is down" }) });
    await w.publish(T("00:00"), T("08:29"));
    const r = await w.drain(T("08:29"));
    expect(r.waiting).toBeGreaterThan(0);
    expect(await w.records.openTasks(SB)).toEqual([]); // nothing was guessed
    const told = (await w.records.inbox(SB)).filter((e) => e.kind === "stopped");
    expect(told).toHaveLength(1);
    expect(told[0]!.text).toContain("isn't answering");
    expect(told[0]!.text).toContain("nothing was paid or sent");
    // Each wake asks once, with one event, for as long as it stays down.
    const held = (await w.records.waiting(SB)).length, asked = w.to.length;
    expect(await w.resume()).toEqual({ resumed: 0, still: held });
    expect(w.to.length).toBe(asked + 1);
    expect((await w.records.inbox(SB)).filter((e) => e.kind === "stopped")).toHaveLength(1);
    // It answers again, and the work goes on where it stopped.
    up = true;
    w.clock.t += 15 * 60_000; // the next wake: the claim of the event that asked has run out
    expect(await w.resume()).toEqual({ resumed: held, still: 0 });
    expect(await w.records.openTasks(SB)).toHaveLength(1);
    expect(w.to.filter((p) => p === "groq-gateway")).toEqual([]);
  });

  kase("MP05", async () => {
    for (const mine of [[], ["workers-ai"], ["groq-gateway"], ["workers-ai", "groq-gateway"], undefined] as const)
      for (const org of [SB, CS]) for (const duty of Object.keys(CARRIES)) {
        const both = await byClass(async () => mine)(org, duty), may = mayGoTo(policyFor(org), CARRIES[duty]!);
        if (mine === undefined) { expect(both).toBeUndefined(); continue; } // nobody chose: still nothing, whatever the classes say
        for (const x of both!) { expect(mine).toContain(x); expect(may).toContain(x); }
        for (const x of mine) expect(both!.includes(x)).toBe(may.includes(x));
      }
  });

  kase("MP06", async () => {
    // The cheapest of three is on a provider her bills may not go to.
    const ref = (provider: Provider, modelId: string) => ({ provider, modelId });
    const price = (r: { provider: string; modelId: string }) => { const e = CATALOG.find((x) => x.provider === r.provider && x.model_id === r.modelId)!; return e.price_usd_per_mtok.input + e.price_usd_per_mtok.output; };
    const all = CATALOG.map((e) => ref(e.provider, e.model_id)).sort((a, b) => price(a) - price(b));
    const cheapest = all[0]!, elsewhere = all.filter((r) => r.provider !== cheapest.provider);
    const only = [made(same([elsewhere[0]!.provider]))];
    // The first on the route isn't qualified, so the port has to choose, and it sorts by price what is left.
    const first = elsewhere.at(-1)!, p = provided({ routes: { "read-statement": [first, cheapest, ...elsewhere.slice(0, -1).reverse()] }, policy: byClass(ANY_PROVIDER, only), isQualified: (r) => r.modelId !== first.modelId || r.provider !== first.provider });
    const r = await p.port.route("read-statement", SB);
    expect(r).toMatchObject({ ok: true, ref: elsewhere[0] });
    expect(p.received[cheapest.provider]).toEqual([]);
  });

  kase("MP07", async () => {
    for (const org of [SB, CS]) for (const duty of ["a-new-duty", "constructor", ""]) {
      const p = provided({ routes: { [duty]: [CF, GROQ] }, policy: byClass(ANY_PROVIDER) });
      expect(await p.ask(duty, org)).toMatchObject({ ok: false, refusal: { kind: "policy" } });
      expect(p.received).toEqual({ "workers-ai": [], "groq-gateway": [], anthropic: [] });
    }
  });

  kase("MP08", async () => {
    const dir = mkdtempSync(join(tmpdir(), "model-door-"));
    for (const x of ["src", "scripts", "sources", "skills", "manifests", "duties", "evals", "cloudflare.config.ts", "wrangler.config.ts", "package.json"]) if (existsSync(x)) cpSync(x, join(dir, x), { recursive: true, filter: (s) => !/zz-architecture-probe|node_modules|\/traces/.test(s) });
    const check = () => spawnSync("bash", ["scripts/check-architecture.sh"], { cwd: dir, encoding: "utf8" });
    const clean = check();
    expect(clean.status, clean.stdout + clean.stderr).toBe(0);
    const host = ["https://api", "groq", "com/openai/v1/chat"].join(".");
    for (const [file, text] of [
      ["src/tools/probe-a.ts", `export const go = () => fetch("${host}");\n`],
      ["src/tools/probe-b.ts", `const m = await import('@earendil-works/pi-ai');\nexport default m;\n`],
      ["skills/month-end-close/scripts/probe.ts", `export const go = () => fetch("${host}");\n`],
    ] as const) {
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), text);
      const r = check();
      expect(r.status, file).not.toBe(0);
      expect(r.stdout + r.stderr).toContain(file);
      writeFileSync(join(dir, file), "export {};\n");
    }
  });

  kase("MP09", async () => {
    const p = provided({ routes: { "read-statement": [GROQ, CF] }, policy: byClass(ANY_PROVIDER), isQualified: () => false });
    expect(await p.ask("read-statement")).toMatchObject({ ok: false, refusal: { kind: "unqualified" } });
    // Nor when the first one fails and it would have to stand in.
    const q = provided({ routes: { "read-statement": [GROQ, CF] }, policy: byClass(ANY_PROVIDER), isQualified: (r) => r.provider === "groq-gateway", say: { "groq-gateway": () => ({ error: "503" }) } });
    expect(await q.ask("read-statement")).toMatchObject({ ok: false, refusal: { kind: "provider-error" } });
    expect([p.received, q.received["workers-ai"]]).toEqual([{ "workers-ai": [], "groq-gateway": [], anthropic: [] }, []]);
  });

  complete();
});
