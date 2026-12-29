// The commerce contract (step 19): what is refused when a file is loaded, how an amount is worked out, and what the checkout says on the
// wire. No database is needed for any of it.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { amountDue, ClosedMandate, Commerce, ProviderEvent } from "../../src/contracts/commerce.ts";
import { COMMERCE, liveCommerce, loadCommerce } from "../../src/commerce/company-file.ts";
import { hookHolds, signHook } from "../../src/commerce/arrive.ts";
import { session } from "../../src/commerce/acp.ts";
import { differences } from "../../src/commerce/reconcile.ts";
import { isTestKey, providerClient } from "../../src/commerce/provider.ts";

const file = (c = "sunrise-bakery") => parse(readFileSync(new URL(`../../commerce/${c}.yaml`, import.meta.url), "utf8")) as any;
const broken = (f: (x: any) => void) => { const x = file(); f(x); return () => loadCommerce([x]); };
const NOW = Date.parse("2027-03-08T09:00:00Z"), SECRET = "a-made-up-hook-secret-for-this-test-01";

describe("the commerce contract", () => {
  it("loads both companies' files, each with an account and a buying agent of its own", () => {
    const both = [...COMMERCE.values()]; expect(both).toHaveLength(2);
    expect(new Set(both.map((c) => c.provider.account)).size).toBe(2); expect(new Set(both.map((c) => c.earns.buyer!.key)).size).toBe(2);
    expect(both.every((c) => c.mode === "test" && c.pays.open === null)).toBe(true);
  });
  it("refuses a file with no caps, no floor, a band without a mandate, an unknown handler or anything live", () => {
    expect(broken((c) => { delete c.pays.caps; })).toThrow();
    expect(broken((c) => { delete c.pays.caps.floor_pkr; })).toThrow();
    expect(broken((c) => { delete c.pays.bands[0].mandate; })).toThrow();
    expect(broken((c) => { c.pays.bands[0].mandate = "open"; })).toThrow(/open mandate needs its limits/);
    expect(broken((c) => { c.pays.bands[0].up_to_pkr = 150_000; })).toThrow(/past the cap/);
    expect(broken((c) => { c.pays.handlers = ["card"]; })).toThrow();
    expect(broken((c) => { c.earns.handlers = ["card"]; })).toThrow();
    expect(broken((c) => { c.mode = "live"; })).toThrow();
    expect(broken((c) => { c.provider.key = "sk_live_something"; })).toThrow();
    expect(broken((c) => { c.provider.account = "acct_sunrise"; })).toThrow();
    expect(broken((c) => { c.pays.amount_from = "message"; })).toThrow();
    expect(broken((c) => { c.a_persons = ["refund"]; })).toThrow(/always a person's/);
    const none = file(); delete none.company; expect(() => loadCommerce([none])).toThrow(); expect(() => loadCommerce([file(), file()])).toThrow();
  });
  it("two companies share no account and no buying agent", () => {
    const b = file("crescent-sweets"); b.provider.account = file().provider.account; expect(() => loadCommerce([file(), b])).toThrow();
    const k = file("crescent-sweets"); k.earns.buyer = file().earns.buyer; expect(() => loadCommerce([file(), k])).toThrow();
  });
  it("deals with a stand-in only where test sources are on", () => { expect(liveCommerce({ TEST_SOURCES: "on" }).size).toBe(2); expect(liveCommerce({}).size).toBe(0); });
  it("sends nothing with a key that isn't a test key", async () => {
    let sent = 0; const p = (key: string) => providerClient({ api: "https://provider.example.com", key: () => key, fetch: (async () => { sent++; return new Response("[]"); }) as typeof fetch });
    const LIVE = ["sk", "live", "0".repeat(30)].join("_"); expect(isTestKey(LIVE)).toBe(false);
    for (const k of [LIVE, "", "anything"]) await expect(p(k).list("a", "b")).rejects.toThrow(/not a test key/); expect(sent).toBe(0);
  });
  it("gives the discount until its day, in whole rupees, and not after it", () => {
    const e = Commerce.parse(file()).earns, on = (d: string, amount_pkr = 15_000) => amountDue(e, { amount_pkr, issued_on: "2027-03-03" }, d);
    expect(on("2027-03-08")).toMatchObject({ total_pkr: 14_700, discount_pkr: 300, discount_until: "2027-03-08" }); expect(on("2027-03-09").total_pkr).toBe(15_000); expect(on("2027-03-03", 149).discount_pkr).toBe(2);
  });
  it("a mandate has no room for a field it doesn't know", () => {
    const m = { kind: "closed", payment: "p", revision: 1, hash: "a".repeat(64), invoice: "MF-2291", supplier: "Metro Flour", amount_pkr: 84_000, payee: "payee_test_x", payee_version: 1, pay_on: "2027-03-08", left_pkr: 41_000, expires_at: "2027-03-08T15:00:00+05:00" };
    expect(ClosedMandate.safeParse(m).success).toBe(true); for (const x of [{ ...m, iban: "PK00" }, { ...m, payee: "PK36SCBL0000001123456702" }, { ...m, amount_pkr: 84_000.5 }]) expect(ClosedMandate.safeParse(x).success).toBe(false);
  });
});

describe("what the provider signs", () => {
  it("holds only for these bytes, this secret and the last five minutes", async () => {
    const h = await signHook(SECRET, "{}", NOW);
    expect(await hookHolds(SECRET, h, "{}", NOW + 299_000)).toBe(true);
    for (const [s, x, b, t] of [[SECRET, h, "{} ", NOW], [`${SECRET}2`, h, "{}", NOW], [SECRET, h, "{}", NOW + 301_000], [SECRET, null, "{}", NOW], [SECRET, h.replace("v1", "v0"), "{}", NOW], ["short", h, "{}", NOW]] as const) expect(await hookHolds(s, x, b, t)).toBe(false);
  });
  it("is read strictly", () => {
    const e = { id: "evt_test_1", type: "payment.paid", account: "acct_test_sunrise", at: "2027-03-08T09:00:00Z", move: { id: "mv_test_1", key: "k", direction: "out", state: "paid", amount_pkr: 1, reference: "MF-2291", payee: "payee_test_x", at: "2027-03-08T09:00:00Z" } };
    expect(ProviderEvent.safeParse(e).success).toBe(true); expect(ProviderEvent.safeParse({ ...e, move: { ...e.move, account_number: "1" } }).success).toBe(false); expect(ProviderEvent.safeParse({ ...e, type: "payment.approved" }).success).toBe(false);
  });
});

describe("reconciliation", () => {
  const at = "2027-03-08T09:00:00Z", now = "2027-03-08T13:00:00Z", o = { key: "k", direction: "out" as const, amount: 100, reference: "MF-1", state: "moved" as const, at }, m = { id: "mv_test_1", key: "k", direction: "out" as const, state: "paid" as const, amount_pkr: 100, reference: "MF-1", payee: null, at };
  it("is quiet when both agree, and names each way they can differ", () => {
    expect(differences([o], [m], now)).toEqual([]);
    const says = (a: any[], b: any[]) => differences(a, b, now).map((x) => x.says).join();
    expect(says([], [m])).toContain("I know nothing of it"); expect(says([o], [])).toContain("no such payment"); expect(says([o], [{ ...m, amount_pkr: 90 }])).toContain("I say Rs 100");
    expect(says([o], [{ ...m, state: "refunded" }])).toContain("refunded"); expect(says([{ ...o, state: "open" }], [m])).toContain("never reached me"); expect(says([o], [{ ...m, state: "failed" }])).toContain("it failed");
    expect(says([{ ...o, state: "not" }], [])).toBe("");
  });
  it("gives an event an hour to arrive", () => expect(differences([{ ...o, state: "open" }], [m], "2027-03-08T09:30:00Z")).toEqual([]));
});

describe("the checkout on the wire (Agentic Commerce Protocol 2026-04-17)", () => {
  const c = COMMERCE.get("sunrise-bakery")!, invoice = { id: "LD-202702", taskId: "close-2027-02", by: "u-imran", amountPkr: 15_000, issuedOn: "2027-03-03", dueOn: "2027-03-18", state: "open" as const, paidPkr: null, providerId: null, paidAt: null };
  const s = session({ checkout: { id: "cs_1", buyer: "sunrise-buyer", invoice: invoice.id, state: "ready", amountPkr: null, providerId: null, at: "2027-03-03T04:00:00Z" }, invoice, due: amountDue(c.earns, { amount_pkr: 15_000, issued_on: "2027-03-03" }, "2027-03-04") }, c, "https://worker.example.com") as any;
  it("has the fields the protocol asks for, with amounts in paisa that add up", () => {
    for (const k of ["id", "status", "currency", "line_items", "totals", "fulfillment_options", "messages", "links", "capabilities", "protocol"]) expect(s).toHaveProperty(k);
    const t = Object.fromEntries(s.totals.map((x: any) => [x.type, x.amount])); expect(t).toMatchObject({ items_base_amount: 1_500_000, discount: 30_000, subtotal: 1_470_000, tax: 0, total: 1_470_000 });
  });
  it("says nothing about the company but its own invoice", () => expect(JSON.stringify(s)).not.toMatch(/imran|nadia|balance|acct_|\bsk_/i));
});
