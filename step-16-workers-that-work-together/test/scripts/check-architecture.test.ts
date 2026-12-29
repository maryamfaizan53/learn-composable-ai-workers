// Work item 5: the architecture check catches a model client outside src/models/ in every spelling,
// and accepts the same import inside the port.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const ROOT = join(__dirname, "..", "..");
const PROBE_OUTSIDE = join(ROOT, "src", "zz-architecture-probe.ts");
const PROBE_INSIDE = join(ROOT, "src", "models", "zz-architecture-probe.ts");
const check = () => spawnSync("bash", ["scripts/check-architecture.sh"], { cwd: ROOT, encoding: "utf8" });

afterEach(() => {
  rmSync(PROBE_OUTSIDE, { force: true });
  rmSync(PROBE_INSIDE, { force: true });
});

// Each row starts a shell that reads the whole of src/. Beside other tests that can pass the usual 30 seconds.
vi.setConfig({ testTimeout: 180_000 });

describe("scripts/check-architecture.sh", () => {
  it("passes on the code as it is", () => {
    const r = check();
    expect(r.stdout + r.stderr).toContain("passed");
    expect(r.status).toBe(0);
  });

  it.each([
    ['double quotes', 'import { createModels } from "@earendil-works/pi-ai";'],
    ["single quotes", "import { createModels } from '@earendil-works/pi-ai';"],
    ["a dynamic import()", 'const pi = await import("@earendil-works/pi-ai");'],
    ["a require()", 'const OpenAI = require("openai");'],
    ["a side-effect import", "import 'openai';"],
    ["a provider URL", 'await fetch("https://api.groq.com/openai/v1/models");'],
    ["a Workers AI call", 'await env.AI.run("@cf/meta/llama", {});'],
    ["the AI binding passed on", "const ai = env.AI;"],
    ["an AI Gateway URL", 'await fetch("https://gateway.ai.cloudflare.com/v1/a/g/groq/chat/completions");'],
    ["the Workers AI REST API", 'await fetch(`https://api.cloudflare.com/client/v4/accounts/${id}/ai/v1/chat/completions`);'],
    ["a provider key", "const key = env.GROQ_API_KEY;"],
    ["an OpenAI subpath import", 'import { x } from "openai/resources";'],
    ["a harness outside its adapter", 'import { Harness } from "@earendil-works/pi-durable";'],
    ["a harness loaded another way", "const h = await import('@anthropic-ai/claude-agent-sdk');"],
    ["a plain call to Claude", 'const r = await client.messages.create({ model });'],
    ["Anthropic's SDK outside its adapter", 'import Anthropic from "@anthropic-ai/sdk";'],
    ["the platform's agent loop", 'const { Agent } = require("agents");'],
    ["a harness's helper package", "import { on } from '@earendil-works/chord';"],
    ["a write to the outbound log", 'await q("INSERT INTO outbound_requests (id) VALUES ($1)", [id]);'],
    ["a task written outside src/records/", 'await q("INSERT INTO tasks (org_id, id) VALUES ($1, $2)", [a, b]);'],
    ["a model named outside the port", 'const m = "@cf/openai/gpt-oss-120b";'],
    ["a model chosen by a duty", "const m = 'openai/gpt-oss-20b';"],
    ["the league inside the worker", 'import { decide } from "./league/league.ts";'],
    ["a provider policy written outside src/switch/", 'await q("INSERT INTO provider_policies (org_id) VALUES ($1)", [a]);'],
    ["a route written outside src/switch/", "await q(`UPDATE duty_routes SET refs = '[]'`);"],
    ["the policy set from anywhere but her page", 'import { setPolicy } from "./switch/policy.ts";'],
    ["a key rotated by the worker", 'import { rotateKey } from "./switch/key-refs.ts";'],
    ["any provider allowed in the worker", 'import { ANY_PROVIDER } from "./models/port.ts";'],
    ["a duty written outside src/duties/", "await q(`UPDATE duties SET status = 'active'`);"],
    ["a duty version written outside src/duties/", 'await q("INSERT INTO duty_versions (org_id) VALUES ($1)", [a]);'],
    ["a draft updated outside src/records/", "await q(`UPDATE drafts SET status = 'withdrawn'`);"],
    ["event_keys read outside src/intake/event-keys.ts", 'const seen = await q("SELECT 1 FROM event_keys WHERE key = $1", [k]);'],
    ["event_keys written outside src/intake/event-keys.ts", "await q(`INSERT INTO event_keys (org_id, key) VALUES ($1, $2)`);"],
    ["an inbox entry written outside src/records/", "await q(`INSERT INTO inbox_entries (org_id) VALUES ($1)`);"],
    ["a scheduled run written outside src/wake/", "await q(`INSERT INTO duty_runs (org_id) VALUES ($1)`);"],
    ["a brief item written outside src/records/", "await q(`INSERT INTO brief_items (org_id) VALUES ($1)`);"],
    ["a review time written outside src/records/", "await q(`UPDATE inbox_reviews SET decided_at = now()`);"],
    ["a code fence taken off an answer", 'const json = answer.replace(/^```(?:json)?\\s*/i, "");'],
    ["JSON cut out of a sentence", 'const json = said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1);'],
    ["the text picked out of an answer", 'const said = content.filter((p) => p.type === "text").map((p) => p.text);'],
    ["a provider's answer read directly", "const said = j.choices?.[0]?.message?.content;"],
    ["a runtime's final output read directly", "const said = result.finalOutput;"],
    ["a tool defined outside src/tools/", 'const t = defineTool({ name: "x" });'],
    ["a tool added to the MCP server by hand", 'server.registerTool("x", {}, async () => ({ content: [] }));'],
    ["a tool's handler run without asking authorize()", "await TOOLS[0]!.run(env, {}, NOBODY);"],
    ["the database driver used outside src/records/", 'import { Pool } from "@neondatabase/serverless";'],
    ["the driver loaded another way", "const { Client } = await import('pg');"],
    ["a vendor called outside src/records/", 'await go("https://graph.facebook.com/v23.0/1/messages");'],
    ["the door's book written outside src/records/", "await q(`INSERT INTO door_lines (org_id) VALUES ($1)`);"],
    ["the credit book written outside src/records/", "await q(`INSERT INTO udhaar_movements (company_id) VALUES ($1)`);"],
    ["a label read from the answer keys in src/", 'const key = readFileSync("fixtures/answer-key/reference-day@v3.yaml", "utf8");'],
    ["a correction written outside src/memory/", "await q(`INSERT INTO corrections (org_id) VALUES ($1)`);"],
    ["a memory set written outside src/memory/", "await q(`INSERT INTO memory_sets (org_id) VALUES ($1)`);"],
    ["memory read around the recall", "await q(`SELECT rule FROM corrections`);"],
    ["lessons found by likeness alone", "await learning.searchLessons(ctx, embedder, text);"],
    ["a runtime's own memory", "const session = new MemorySession();"],
    ["another table's rows removed outside the company deletion", 'const p = { store: "tasks", run: "DELETE FROM tasks WHERE org_id = $1" };'],
    ["a principal written outside src/identity/", "await q(`UPDATE worker_principals SET limits = $1`);"],
    ["an activity record written outside src/identity/", "await q(`INSERT INTO activity_records (org_id) VALUES ($1)`);"],
    ["an activity record changed", "await q(`UPDATE activity_records SET detail = 'x'`);"],
    ["a spend row written outside src/identity/", "await q(`UPDATE spend_entries SET cost_usd = 0`);"],
    ["waiting work written outside src/records/", "await q(`UPDATE waiting_work SET resumed_at = now()`);"],
    ["a company's key read outside the vault", "const k = env.KEY_SUNRISE_BAKERY__SOURCES;"],
    ["a company's key read by its name in brackets", 'const k = env["KEY_SUNRISE_BAKERY__SOURCES"];'],
    ["another secret read outside the Worker's wiring", "const k = env.CLOUDFLARE_API_TOKEN;"],
    ["a stop written outside src/stops/", "await q(`INSERT INTO stop_records (org_id) VALUES ($1)`);"],
    ["a stop lifted by code that isn't the owner's", 'await liftTx(q, "spending", "u-nadia", at);'],
    ["a source connected again by code that isn't the owner's", 'await setConnector(db, who, "mail", true, at);'],
    ["an item put aside outside src/quarantine/", "await q(`DELETE FROM quarantined_items WHERE event_key = $1`);"],
    ["an approval written outside src/records/dsor/policy/", "await q(`INSERT INTO approvals (org_id) VALUES ($1)`);"],
    ["an action's record changed outside src/records/dsor/policy/", "await q(`UPDATE authorised_actions SET status = 'done'`);"],
    ["an action performed outside the gate", "await d.actions.perform('send-supplier-reply', a);"],
    ["the actions connection opened elsewhere", "const c = await connectActions({ url, token });"],
    ["approve.ts reached from outside the inbox", 'import { approve } from "./policy/approve.ts";'],
    ["the intake log written outside src/intake/log.ts", "await q(`INSERT INTO intake_log (org_id) VALUES ($1)`);"],
    ["an event taken in somewhere else", "await receive<string>({}, e, o);"],
    ["a contact changed outside src/inbox/", "await q(`UPDATE contact_contracts SET doc = $1`);"],
    ["approval evidence written outside src/inbox/evidence.ts", "await q(`INSERT INTO approval_evidence (org_id) VALUES ($1)`);"],
    ["a key opened where no service is called", "const text = `the key is ${key.reveal()}`;"],
    ["a spending limit set outside src/identity/", "await q(`INSERT INTO spending_limits (org_id) VALUES ($1)`);"],
    ["an email sent outside src/records/dsor/email-out.ts", "await env.WORKER_EMAIL.send(m);"],
    ["a browser session opened elsewhere", 'import { Browser } from "agents/browser";'],
    ["a browser driven with another library", 'const p = await import("@cloudflare/puppeteer");'],
    ["the browser binding used elsewhere", "const b = env.BROWSER;"],
    ["the browser's record written outside its store", "await q(`UPDATE browser_runs SET status = 'done'`);"],
    ["a submit made without the policy", "await engine.submitAdvice({ action_key, params });"],
    ["the live link asked for elsewhere", "const u = await sessions.liveView(run);"],
    ["a company's container used elsewhere", "const box = this.ctx.container;"],
    ["a computer started with the internet on", "box.start({ image, enableInternet: true });"],
    ["a second machine made elsewhere", "const m = computerMachine({ box, storage, file, now });"],
    ["the sandbox package used beside it", 'import { getSandbox } from "@cloudflare/sandbox";'],
    ["the computer's record written outside its store", "await q(`UPDATE computer_runs SET status = 'done'`);"],
    ["a check counted outside src/allowance/", "await q(`INSERT INTO allowance_uses (org_id) VALUES ($1)`);"],
    ["the export reachable from the worker", 'import { exportCompany } from "../portability/export.ts";'],
    ["the alerts templates read in src/", 'const t = readFileSync("evals/alerts/templates.yaml", "utf8");'],
  ])("fails on %s outside src/models/", (_label, line) => {
    writeFileSync(PROBE_OUTSIDE, `${line}\n`);
    const r = check();
    expect(r.status).toBe(1);
    expect(r.stdout).toContain("zz-architecture-probe.ts");
  });

  it.each([["duties"], ["intake"], ["wake"], ["inbox/interrupt"], ["models"]])("fails when src/%s can reach the code that keeps a correction", (dir) => {
    const probe = join(ROOT, "src", dir, "zz-architecture-probe.ts");
    try {
      writeFileSync(probe, `import { choose } from "${dir.includes("/") ? "../" : ""}../memory/corrections.ts";\n`);
      const r = check();
      expect(r.status).toBe(1);
      expect(r.stdout).toContain("zz-architecture-probe.ts");
    } finally {
      rmSync(probe, { force: true });
    }
  });

  it.each([
    ["innerHTML", "root.innerHTML = item.summary;"],
    ["insertAdjacentHTML", 'root.insertAdjacentHTML("beforeend", row);'],
    ["outerHTML", "el.outerHTML += draft.body;"],
  ])("fails on a screen writing HTML from a string (%s)", (_label, line) => {
    const probe = join(ROOT, "src", "screens", "inbox", "zz-architecture-probe.ts");
    try {
      writeFileSync(probe, `${line}\n`);
      const r = check();
      expect(r.status).toBe(1);
      expect(r.stdout).toContain("zz-architecture-probe.ts");
    } finally {
      rmSync(probe, { force: true });
    }
  });

  it.each(["duties", "intake", "wake", "inbox/interrupt", "sources", "models", "records", "memory"])("fails when src/%s imports the policy", (dir) => {
    const probe = join(ROOT, "src", dir, "zz-architecture-probe.ts");
    try {
      for (const line of ['import { approve } from "../policy/approve.ts";', "const p = await import('../policy/authorize.ts');"]) {
        writeFileSync(probe, `${line}\n`);
        const r = check();
        expect(r.status, line).toBe(1);
        expect(r.stdout).toContain(`src/${dir}/zz-architecture-probe.ts`);
      }
    } finally {
      rmSync(probe, { force: true });
    }
  });

  it.each(["tools", "runtime/pi-durable", "runtime/openai-agents", "runtime/claude-managed-agents"].flatMap((dir) => [
    [dir, "a table it writes", "await q(`UPDATE company_settings SET plan = 'free'`);"],
    [dir, "a database it opens", "await db.withTenant(org, work);"],
    [dir, "a network call", 'const r = await fetch("https://metroflour.example.com/pay");'],
    [dir, "an alarm", "await this.ctx.storage.setAlarm(Date.now() + 1000);"],
    [dir, "a process it starts", 'import { spawn } from "node:child_process";'],
  ]))("fails when src/%s has %s of its own", (dir, _what, line) => {
    const probe = join(ROOT, "src", dir, "zz-architecture-probe.ts");
    try {
      writeFileSync(probe, `${line}\n`);
      const r = check();
      expect(r.status).toBe(1);
      expect(r.stdout).toContain(`src/${dir}/zz-architecture-probe.ts`);
    } finally {
      rmSync(probe, { force: true });
    }
  });

  it("fails on a script for the computer that reaches the network", () => {
    const probe = join(ROOT, "computer", "jobs", "zz-architecture-probe.ts");
    try {
      writeFileSync(probe, 'await fetch("https://example.com");\n');
      const r = check();
      expect(r.status).toBe(1);
      expect(r.stdout).toContain("computer/jobs/zz-architecture-probe.ts");
    } finally {
      rmSync(probe, { force: true });
    }
  });

  it("fails on a portal of ours that isn't marked as a stand-in", () => {
    const dir = mkdtempSync(join(tmpdir(), "browser-files-"));
    try {
      writeFileSync(join(dir, "x.yaml"), "portals:\n  - id: x\n    host: x-portal.example.workers.dev\n    simulation: false\n");
      const r = spawnSync("bash", ["scripts/check-architecture.sh"], { cwd: ROOT, encoding: "utf8", env: { ...process.env, BROWSER_FILES: dir } });
      expect(r.status).toBe(1);
      expect(r.stdout).toContain("simulation: false");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it("fails on a browser session opened by a tool or a runtime", () => {
    writeFileSync(PROBE_OUTSIDE, 'import { browserTool } from "agents/browser/pi";\n');
    expect(check().status).toBe(1);
  });

  it.each([
    ["a duty that queues a handoff itself", "src/duties/zz-handoff-probe.ts", 'await enqueue(queues, "close-worker", m);'],
    ["a runtime that hands work over", "src/runtime/zz-handoff-probe.ts", 'import { handOff } from "../handoff/send.ts";'],
    ["a close worker that reads a source", "src/close/zz-handoff-probe.ts", 'import { connectSources } from "../sources/client.ts";'],
    ["a duty that does the close worker's work", "src/duties/zz-handoff-probe.ts", 'import { closeWork } from "../close/work.ts";'],
  ])("fails on %s", (_what, file, line) => {
    const probe = join(ROOT, file);
    try {
      writeFileSync(probe, `${line}\n`);
      const r = check();
      expect(r.status).toBe(1);
      expect(r.stdout).toContain(file);
    } finally {
      rmSync(probe, { force: true });
    }
  });

  it("fails on I/O in src/money/", () => {
    const probe = join(ROOT, "src", "money", "zz-architecture-probe.ts");
    try {
      writeFileSync(probe, 'import { neonTenantDb } from "../db/neon.ts";\n');
      const r = check();
      expect(r.status).toBe(1);
      expect(r.stdout).toContain("src/money/zz-architecture-probe.ts");
    } finally {
      rmSync(probe, { force: true });
    }
  });

  it("accepts the same import inside src/models/", () => {
    mkdirSync(join(ROOT, "src", "models"), { recursive: true });
    writeFileSync(PROBE_INSIDE, 'import { createModels } from "@earendil-works/pi-ai";\n');
    expect(check().status).toBe(0);
  });
});
