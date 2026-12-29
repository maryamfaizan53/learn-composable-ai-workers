import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { mayLeave, PartnerFile, StatusAnswer } from "../../src/contracts/partner.ts";
import { loadPartnerFiles, livePartners, partnerFor } from "../../src/partners/company-file.ts";
import { statusOf } from "../../src/duties/payment-status.ts";
import type { Books } from "../../src/money/ledger.ts";
import { rupees } from "../../src/money/index.ts";

const file = () => parse(readFileSync(new URL("../../partners/sunrise-bakery.yaml", import.meta.url), "utf8")) as any;
const broken = (f: (x: any) => void) => { const x = file(); f(x.partners[0]); return () => loadPartnerFiles([x]); };

describe("the partner contract", () => {
  it("loads both companies' files, each with a partner of its own", () => {
    expect(PartnerFile.parse(file()).partners.map((p) => p.id)).toEqual(["metro-flour"]);
    const both = loadPartnerFiles(["sunrise-bakery", "crescent-sweets"].map((c) => parse(readFileSync(new URL(`../../partners/${c}.yaml`, import.meta.url), "utf8"))));
    expect(new Set([...both.values()].flat().map((p) => p.id)).size).toBe(2);
    expect(partnerFor(both, "sunrise-bakery", "metro flour")).toBeUndefined(); // letter for letter
  });
  it("refuses a file with an unknown data class, no key, no company, or a duty that may not answer", () => {
    expect(broken((p) => p.may_send.push("bank-balance"))).toThrow();
    expect(broken((p) => { delete p.calls.key; })).toThrow();
    expect(broken((p) => { p.card.signed_by = []; })).toThrow();
    expect(broken((p) => { p.card.signed_by[0].jwk.d = "a private part"; })).toThrow();
    expect(broken((p) => { p.card.url = "http://metro-flour.example.com/card"; })).toThrow();
    expect(broken((p) => { p.asks.duty = "watch-bills"; })).toThrow(/isn't a duty/);
    const none = file(); delete none.company;
    expect(() => loadPartnerFiles([none])).toThrow();
    expect(() => loadPartnerFiles([file(), file()])).toThrow(/two partner files/);
  });
  it("deals with a stand-in only where test sources are on", () => {
    const all = loadPartnerFiles([file()]);
    expect(livePartners({}, all).get("sunrise-bakery")).toEqual([]);
    expect(livePartners({ TEST_SOURCES: "on" }, all).get("sunrise-bakery")).toHaveLength(1);
  });
  it("lets only named fields leave", () => {
    const p = { id: "x", may_send: ["invoice-number"] as const } as any;
    expect(mayLeave(p, { invoice: "MF-1" })).toEqual({ invoice: "MF-1" });
    expect(() => mayLeave(p, { invoice: "MF-1", due: "2027-03-05" })).toThrow(/"due"/);
    expect(StatusAnswer.safeParse({ invoice: "MF-2291", amount_pkr: 1, due: "2027-03-05", state: "open", reason: "payroll" }).success).toBe(false);
  });
});

describe("how an invoice stands", () => {
  const p = PartnerFile.parse(file()).partners[0]!, now = "2027-03-05T16:00:00+05:00";
  const books = (run?: string, supplier = "Metro Flour"): Books => ({ bills: [{ invoice: "MF-2291", amount: rupees(84000), due: "2027-03-05", source: "sb-doc-1", supplier }], problems: [], ledger: { balance: rupees(1), balanceSource: "x", asOf: now, movements: run ? [{ date: run, amount: { ...rupees(84000), minor: -8400000 }, kind: "payment", source: "sb-doc-payment-run", label: "", invoice: "MF-2291" }] : [] } });
  const debit = (o: object = {}) => ({ source_id: "sb-bank-1", at: "2027-03-05T11:00:00+05:00", summary: "Transfer to Metro Flour", kind: "bank_row", direction: "debit", amount: { amount: 84000, currency: "PKR" }, ...o }) as any;
  const state = (b: Books, rows: any[] = [], open: any[] = []) => statusOf(p, "MF-2291", { books: b, rows, open, now })?.state;
  it("says paid only when the bank shows it", () => {
    expect(state(books("2027-03-05"), [debit()])).toBe("paid");
    expect(state(books("2027-03-05"))).toBe("planned");
    expect(state(books("2027-03-04"))).toBe("open"); // the day passed and the bank shows nothing: no promise
    expect(state(books("2027-03-05"), [debit({ amount: { amount: 8400, currency: "PKR" } })])).toBe("planned");
    expect(state(books(), [debit()])).toBe("open");
  });
  it("says nothing about another supplier's bill, or one whose papers disagree", () => {
    expect(state(books(undefined, "Metro Flour Mills"))).toBeUndefined();
    expect(state({ ...books(), problems: [{ kind: "amount-mismatch", detail: "two documents for Metro Flour MF-2291 disagree", sources: [] }] })).toBeUndefined();
  });
});
