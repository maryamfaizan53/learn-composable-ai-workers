// Step 6: one definition, two exposures. A client over MCP and a runtime in process must be given the same tools and skills, to
// the letter. It also fails when a tool, a skill or a field of one is added to one side only.
import { Client } from "@modelcontextprotocol/client";
import { SkillsClient } from "@modelcontextprotocol/client/ext/skills";
import { InMemoryTransport, McpServer } from "@modelcontextprotocol/server";
import { readFileSync } from "node:fs";
import { describe, expect, it, test } from "vitest";
import { skillFiles, skillsSource } from "../../scripts/build-skills.ts";
import type { Decision } from "../../src/contracts/authorize.ts";
import type { Run } from "../../src/role/gate.ts";
import { JOB } from "../../src/role/job.ts";
import { createMemoryShopRulesStore, shopRulesSkill } from "../../src/records/ksor/shop-rules.ts";
import { SHARED_SKILLS } from "../../src/skills/shared.ts";
import { attachSkills, createLedgerSkillSource, skillsOf } from "../../src/skills/source.ts";
import type { Env } from "../../src/tools/define.ts";
import { inProcess, type LocalTool } from "../../src/tools/in-process.ts";
import { overMcp } from "../../src/tools/over-mcp.ts";
import { rolesOf, TOOLS } from "../../src/tools/registry.ts";
import { personRun } from "../role/harness.ts";

const ctx = { companyId: "shop-a", userId: "owner-a" };
/** Every part there is, so every tool is offered. `touched` says which part a handler reached for. */
function everything(run: Run, touched: string[] = []): Env {
  const part = (name: string) => new Proxy({}, { get: (_, k) => { if (typeof k === "string" && !["then", "today", "role"].includes(k)) touched.push(`${name}.${k}`); return k === "role" ? "owner" : k === "today" ? async () => undefined : undefined; } });
  return { ctx, run, book: part("book"), close: part("close"), rules: part("rules"), inbox: part("inbox"), sources: part("sources"), computer: part("computer"), skills: part("skills"), entries: part("entries"), people: part("people") } as unknown as Env;
}
/** What a client can see of a tool. The older clients' copy of the screen's address is the SDK's own addition. */
const seen = ({ execute: _, ...t }: LocalTool) => { const m = { ...t._meta } as Record<string, unknown>; delete m["ui/resourceUri"]; return { ...t, ...(t._meta ? { _meta: m } : {}) }; };

const EXPOSURES = { "in process": async (e: Env) => inProcess(e), "over MCP": (e: Env) => overMcp(e) };
const ARGS: Record<string, object> = {
  propose_udhaar: { messageId: "m", customerName: "Aslam", kind: "udhaar", amount: "500" }, confirm_udhaar: { proposalId: "p" }, answer_udhaar_from_screen: { proposalId: "p", answer: "yes" }, show_dashboard: { parts: ["waiting"] },
  inbox_item: { taskId: "t" }, inbox_act: { action: "open", taskId: "t" }, start_close: { period: "2027-02" }, get_job_status: { jobId: "j" }, approve_close: { jobId: "j" },
  set_shop_rules: { udhaarLimit: null, rules: [] }, approve_shop_rules: { version: 1 }, run_job: { job: "reconcile-bank" }, read_file: { name: "in/bank.csv" }, load_skill: { name: "using-ledger-desk" },
  inform_person: { to: "owner", taskId: "t", revision: 1, text: "It is ready." }, collect_from_person: { to: "owner", taskId: "t", revision: 1, text: "Which invoice?" }, escalate_to_person: { to: "owner", taskId: "t", revision: 1, text: "This can't wait." },
  request_approval: { taskId: "t", revision: 1, text: "Pay on Friday?" }, send_result: { to: "owner", taskId: "t", revision: 1, text: "Done." },
};

test("both exposures give the same tools: name, words, schemas, hints and screens", async () => {
  const env = everything(personRun(ctx.companyId, ctx.userId));
  const local = inProcess(env), mcp = await overMcp(env);
  expect(local.map((t) => t.name).sort()).toEqual(TOOLS.map((t) => t.name).sort());
  expect(mcp.map(seen)).toEqual(local.map(seen));
});
test("every tool is named once, and the contract says who may ask for it", () => {
  expect(new Set(TOOLS.map((t) => t.name)).size).toBe(TOOLS.length);
  for (const t of TOOLS) {
    expect(rolesOf(t).length, t.name).toBeGreaterThan(0);
    expect(JOB.contract.may.find((m) => m.name === t.action)!.kind, `${t.name} acts outside, so it needs an approval and isn't a plain tool`).not.toBe("act");
  }
});

describe.each(Object.entries(EXPOSURES))("%s", (_name, expose) => {
  const asked = (d: Decision, touched: string[]) => {
    const order: string[] = [];
    const run = { ...personRun(ctx.companyId, ctx.userId), check: async (a: { name: string }) => { order.push(`authorize ${a.name}${touched.length ? " too late" : ""}`); return d; } } as Run;
    return { order, run };
  };
  it("authorize is asked first, once, for every tool, and after a no the handler touches nothing", async () => {
    for (const t of TOOLS) {
      const touched: string[] = [], { order, run } = asked({ decision: "deny", rule: "test", reason: "the test says no" }, touched);
      const it = (await expose(everything(run, touched))).find((x) => x.name === t.name)!;
      touched.length = 0;
      const a = await it.execute(ARGS[t.name] ?? {}).catch(() => undefined);
      expect(order, t.name).toEqual([`authorize ${t.action}`]);
      if (t.evenIfRefused) { expect(t.name).toBe("stop_computer"); continue; }
      expect(a, t.name).toMatchObject({ isError: true, text: "Not allowed: the test says no. Say so; don't try another way." });
      expect(touched, t.name).toEqual([]);
    }
  });
  it("arguments that don't fit reach neither the contract nor the handler", async () => {
    const touched: string[] = [], { order, run } = asked({ decision: "allow" }, touched);
    const tools = await expose(everything(run, touched));
    touched.length = 0;
    for (const t of tools) expect((await t.execute({ company: "shop-b" })).isError, t.name).toBe(true);
    expect([order, touched]).toEqual([[], []]);
  });
});

test("both exposures give the same skills: name, words, versions and text, and only this company's", async () => {
  const store = createMemoryShopRulesStore();
  const d = await store.draft(ctx, { udhaarLimit: "5000", rules: ["Naye customer ko 1000 se zyada nahi"] });
  await store.approve(ctx, d.version);
  const of = async (companyId: string) => {
    const opts = { shopRules: () => store.latestApproved(companyId) }, server = new McpServer({ name: "t", version: "1" }), client = new Client({ name: "t", version: "1" });
    attachSkills(server, createLedgerSkillSource(opts));
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(b); await client.connect(a);
    const s = new SkillsClient(client), list = (await s.list()).skills;
    const mcp = await Promise.all(list.map(async (e) => ({ uri: e.uri, ...(e as { frontmatter: object }).frontmatter, text: (await s.read(e) as { text: string }).text })));
    return { local: await skillsOf(opts), mcp };
  };
  const a = await of("shop-a"), b = await of("shop-b");
  expect(a.mcp).toEqual(a.local);
  expect(b.mcp).toEqual(b.local);
  expect(a.local.map((s) => s.name)).toEqual(["using-ledger-desk", "shop-rules"]);
  expect(b.local.map((s) => s.name)).toEqual(["using-ledger-desk"]);
  expect(a.local[1]).toEqual(shopRulesSkill((await store.latestApproved("shop-a"))!));
});
test("the skills are plain files a runtime can load by itself, and the module is made from them", () => {
  expect(readFileSync(new URL("../../src/skills/shared.generated.ts", import.meta.url), "utf8")).toBe(skillsSource());
  expect(SHARED_SKILLS.map(({ approved: _, ...s }) => s)).toEqual(skillFiles());
  for (const s of JOB.manifest.skills) expect(SHARED_SKILLS.find((x) => x.name === s.name)).toMatchObject({ metadata: { version: s.version } });
  expect(SHARED_SKILLS.filter((s) => s.approved).map((s) => s.name).sort()).toEqual(JOB.manifest.skills.filter((s) => s.served).map((s) => s.name).sort());
});
