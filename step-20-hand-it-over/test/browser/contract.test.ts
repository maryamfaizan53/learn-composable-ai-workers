// Step 9: the browser contract. What a company's file may say, what stops the worker as it starts, the page limit, and what
// a visit leaves in its trace.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import config from "../../cloudflare.config.ts";
import portalWorker from "../../portal/src/index.ts";
import { equipmentSource, KINDS, out } from "../../scripts/build-equipment.ts";
import { browserFileOf, dutyBrowser, liveBrowser, loadBrowserFiles } from "../../src/browser/company-file.ts";
import { Killed } from "../../src/browser/engine.ts";
import { statementPosted } from "../../src/browser/wire.ts";
import { BrowserFile } from "../../src/contracts/browser.ts";
import { Attributes } from "../../src/contracts/trace.ts";
import { browserWorld, CS, DUTY, HOST, SB } from "./world.ts";

const text = (org: string) => readFileSync(new URL(`../../browser/${org}.yaml`, import.meta.url), "utf8");
const file = (org = SB, change: (f: any) => void = () => {}) => { const f = parse(text(org)); change(f); return f; };
const duty = (f: any) => f.duties[DUTY];

describe("a company's browser file", () => {
  it("is what the generated file holds, for the browser and the computer", () => {
    for (const k of KINDS) expect(readFileSync(out(k), "utf8")).toBe(equipmentSource(k));
  });
  it("is refused as the worker starts, with a reason", () => {
    const bad: [string, (f: any) => void, RegExp][] = [
      ["no company", (f) => { delete f.company; }, /company/],
      ["a scheme", (f) => { duty(f).sites.push("https://a.example.com"); }, /exact host name/],
      ["a path", (f) => { duty(f).sites.push("a.example.com/login"); }, /exact host name/],
      ["a port", (f) => { duty(f).sites.push("a.example.com:8443"); }, /exact host name/],
      ["a wildcard", (f) => { duty(f).sites.push("*.example.com"); }, /exact host name/],
      ["an address", (f) => { duty(f).sites.push("10.0.0.1"); }, /exact host name/],
      ["a portal off the list", (f) => { duty(f).sites = []; }, /must be on the list/],
      ["a portal nobody described", (f) => { duty(f).portals = ["other"]; }, /isn't one of this company's portals/],
      ["a submit that isn't in the Role Contract", (f) => { duty(f).submits.push("accept-terms"); }, /accept-terms isn't an action in the Role Contract/],
      ["a submit that is only a read", (f) => { duty(f).submits = ["mail_search"]; }, /exact|Invalid|isn't an action/],
      ["an action this duty may not ask for", (f) => { duty(f).submits = ["change-payment-run"]; }, /may not ask for change-payment-run/],
      ["a duty this worker doesn't have", (f) => { f.duties["browse-the-web"] = duty(f); }, /isn't a duty of this worker/],
      ["a duty that may open no portal", (f) => { f.duties["watch-bills"] = duty(f); }, /may not open a portal/],
      ["a password", (f) => { f.portals[0].password = "x"; }, /password/],
      ["no page limit", (f) => { delete duty(f).max_pages; }, /max_pages/],
      ["another version", (f) => { f.version = 2; }, /version/],
    ];
    for (const [why, change, says] of bad) expect(() => loadBrowserFiles([file(SB, change)]), why).toThrow(says);
    expect(() => loadBrowserFiles([file(), file()])).toThrow(/two files for one company/);
    expect(loadBrowserFiles([file(), file(CS)]).size).toBe(2);
  });
  it("holds no secret, and each company has its own account and mail", () => {
    for (const o of [SB, CS]) expect(text(o).replace(/^#.*$/gm, "")).not.toMatch(/password|secret|token/i);
    const [a, b] = [SB, CS].map((o) => browserFileOf(o, DUTY).portals[0]);
    expect(a.account).not.toBe(b.account);
    expect(a.mailDomain).not.toBe(b.mailDomain);
  });
  it("gives an empty list to a duty with no sites, and to a company with no file", () => {
    for (const f of [browserFileOf(SB, "watch-bills"), browserFileOf("a-new-company", DUTY), dutyBrowser(BrowserFile.parse(file()), SB, "constructor")]) expect(f).toMatchObject({ allowedDomains: [], portals: [], maxPages: 0 });
  });
});

describe("a stand-in portal", () => {
  it("is opened only where test sources are on, which production never is", async () => {
    expect(liveBrowser({ TEST_SOURCES: "on" }, SB, DUTY).allowedDomains).toEqual([HOST]);
    for (const env of [{}, { TEST_SOURCES: "off" }, { TEST_SOURCES: true }]) {
      expect(liveBrowser(env, SB, DUTY)).toMatchObject({ allowedDomains: [], portals: [] });
      expect(statementPosted(env as { TEST_SOURCES?: string }, SB, { from: "accounts@metroflour.example.com", summary: "Your statement is ready" })).toEqual([]);
    }
    const envOf = async (mode?: string) => ((await (config as any)({ mode })) as { worker: { env: Record<string, unknown> } }).worker.env;
    expect(Object.keys(await envOf("production"))).not.toContain("TEST_SOURCES");
    expect(Object.keys(await envOf())).toContain("TEST_SOURCES");
  });
  it("is a Worker of its own that shows only the portal, and says it is a simulation", async () => {
    const m = new Map<string, unknown>();
    const store = { get: async (k: string) => m.get(k), put: async (k: string, v: unknown) => void m.set(k, v), remove: async (k: string) => void m.delete(k) };
    const PORTAL = { idFromName: (n: string) => n, get: () => store, getByName: () => store } as never;
    const env = { PORTAL, PORTAL_ACCOUNTS: '{"u":{"password":"p","tenant":"sunrise-bakery"}}', PORTAL_CONTROL_TOKENS: '{"t":"sunrise-bakery"}', PORTAL_NOW: "2027-03-04T09:00:00+05:00" };
    const go = (path: string, init?: RequestInit, e: object = env) => portalWorker.fetch(new Request(`https://${HOST}${path}`, init), e);
    expect((await go("/mcp")).status).toBe(404);
    expect((await go("/portal/sign-in", undefined, {})).status).toBe(503);
    expect((await go("/portal-control", { method: "POST" })).status).toBe(401);
    expect((await go("/portal-control", { method: "POST", headers: { authorization: "Bearer constructor" } })).status).toBe(401);
    expect(await (await go("/portal/sign-in")).text()).toContain("stand-in, simulation");
  });
});

describe("one visit", () => {
  it("leaves its session and every page in the trace and the record, as host and path only", async () => {
    const w = await browserWorld(), notes: Record<string, unknown> = {};
    await w.switches(SB, { statement: "different" });
    const r = await w.sb.make({ trace: { note: (n) => void Object.assign(notes, n) } }).fetchStatement("metro-flour", "a");
    expect(r.status).toBe("done");
    expect(notes["bricks.browser.session_id"]).toBe("session-1");
    const pages = notes["bricks.browser.pages"] as string[];
    expect(pages).toEqual(["/sign-in", "/home", "/statement", "/invoices", "/invoices/MF-2291.pdf", "/invoices/MF-2304.pdf"].map((p) => `${HOST}/portal${p}`));
    expect(Attributes.shape["bricks.browser.pages"].safeParse(pages).success).toBe(true);
    for (const bad of [`${HOST}/portal?token=x`, `https://${HOST}/portal`, `${HOST}/a#b`]) expect(Attributes.shape["bricks.browser.pages"].safeParse([bad]).success, bad).toBe(false);
    const run = (await w.sb.engine.store.get(r.id))!;
    expect(run.pages).toHaveLength(6);
    expect(run.pages[1]).toMatchObject({ how: "form", path: "/portal/sign-in" });
    // Every request that left the session is a page in the record.
    const written = new Set(run.pages.flatMap((p) => [`${p.host}${p.path}`, ...(p.to ? [p.to] : [])]));
    for (const q of w.sb.browser.requests) expect(written).toContain(`${q.host}${q.path}`);
  });
  it("stops at its page limit, says so, and a restart doesn't start the count again", async () => {
    const w = await browserWorld();
    await w.switches(SB, { statement: "different" });
    const c = await w.company(SB, { ...browserFileOf(SB, DUTY), maxPages: 5 });
    await expect(c.make({ dieAfter: "statement" }).fetchStatement("metro-flour", "a")).rejects.toBeInstanceOf(Killed);
    w.later(3);
    await c.engine.wake();
    const r = (await c.engine.store.all())[0];
    expect(r).toMatchObject({ status: "stopped" });
    expect(r.reason).toContain("more than 5 pages");
    expect(r.pages).toHaveLength(5);
    expect(c.browser.tabs.size).toBe(0);
    expect((await w.inbox()).map((e) => e.kind)).toEqual(["stopped"]);
  });
  it("reads no statement and no invoice the file doesn't let its duty read", async () => {
    const w = await browserWorld(), base = browserFileOf(SB, DUTY);
    await w.switches(SB, { statement: "different" });
    const none = await w.company(SB, { ...base, portals: base.portals.map((p) => ({ ...p, reads: [] })) });
    expect((await none.engine.fetchStatement("metro-flour", "a")).reason).toContain("may read a statement");
    const some = await w.company(SB, { ...base, portals: base.portals.map((p) => ({ ...p, reads: ["statement"] })) });
    expect((await some.engine.fetchStatement("metro-flour", "b")).status).toBe("done");
    expect(some.browser.requests.some((x) => x.path.includes("invoices"))).toBe(false);
  });
});
