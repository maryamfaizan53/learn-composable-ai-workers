// Step 5: the output contract, its one reader, and the check against the record. No key, no network, no model.
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { authorize, START } from "../../src/contracts/authorize.ts";
import { RunResult } from "../../src/contracts/run-result.ts";
import { workerEnvelope } from "../../src/contracts/tenant-envelope.ts";
import { JOB } from "../../src/role/job.ts";
import { againstRecord, checkResult } from "../../src/results/check.ts";
import { fromRefusal, gravest, quiet, sealed } from "../../src/results/make.ts";
import { parseResult, type RawOutput } from "../../src/results/parse.ts";
import { jsonSchemaOf, parseStored, RESULTS } from "../../src/results/registry.ts";
import { createNeonResults, rawOutputsOf, resultsOf } from "../../src/results/store.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

import type { Books } from "../../src/money/ledger.ts";

const pkr = (n: number) => ({ minor: n * 100, currency: "PKR" as const });
const NOW = "2027-03-03T08:00:00+05:00";
const offer = { id: "pay-thursday", kind: "pay_on" as const, invoice: "MF-2291", amount_pkr: 84_000, date: "2027-03-04", payday_balance: { pkr: 126_000, by: "code" as const }, sources: ["sb-doc-mf-2291"], rules: [{ id: "payroll-first", version: "1.0.0" }] };
const payload = { kind: "options" as const, task: "metro-flour-terms", revision: 1, options: [offer], interrupt: true };
const done = { version: 1 as const, status: "completed" as const, payload };

describe("the contract", () => {
  it.each([
    ["completed", done], ["a brief", { ...done, payload: { kind: "brief", sources: [], interrupt: false } }], ["quiet", quiet("a receipt")],
    ["refused", { version: 1, status: "refused", code: "model-refused", reason: "no" }], ["needs_review", { version: 1, status: "needs_review", code: "cut-off", reason: "cut" }], ["failed", { version: 1, status: "failed", code: "waiting", reason: "limit" }],
  ])("takes a valid result: %s", (_n, r) => expect(RunResult.safeParse(r).success).toBe(true));
  const of = (o: object) => ({ ...done, payload: { ...payload, options: [{ ...offer, ...o }] } });
  it.each<[string, unknown]>([
    ["a kind of option that doesn't exist", of({ kind: "pay_now" })], ["an amount as text", of({ amount_pkr: "84,000" })], ["a payday balance the model worked out", of({ payday_balance: { pkr: 126_000, by: "model" } })],
    ["a bare payday balance", of({ payday_balance: 126_000 })], ["no source", of({ sources: [] })], ["no rule", of({ rules: [] })], ["an extra field", of({ approved: true })], ["a day that isn't one", of({ date: "2027-02-30" })],
    ["an empty completed on a quiet day", { ...done, payload: { ...payload, options: [] } }], ["completed with nothing", { version: 1, status: "completed" }], ["quiet with no reason", { version: 1, status: "quiet", reason: "" }],
    ["a brief that interrupts", { ...done, payload: { kind: "brief", sources: [], interrupt: true } }], ["a review with a code nobody knows", { version: 1, status: "needs_review", code: "hm", reason: "x" }], ["another version", { ...done, version: 2 }],
  ])("refuses %s", (_n, r) => {
    expect(RunResult.safeParse(r).success).toBe(false);
    expect(sealed(r)).toMatchObject({ status: "needs_review", code: "invalid" });
  });
  it("tells a runtime the same shape, made from the same schema", () => {
    expect(JSON.stringify(jsonSchemaOf(RESULTS["bookkeeping-result@1"]))).toContain('"additionalProperties":false');
  });
});

describe("parseResult()", () => {
  const S = z.strictObject({ ok: z.boolean() });
  it.each<[string, RawOutput, string, string | undefined, string | undefined]>([
    ["a good answer", { stop: "done", content: '{"ok":true}' }, "completed", undefined, undefined],
    ["a value the runtime had parsed", { stop: "done", content: { ok: true } }, "completed", undefined, undefined],
    ["a refusal", { stop: "refusal", reason: "no" }, "refused", "model-refused", ""],
    ["a cut-off answer, even a whole one", { stop: "length", content: '{"ok":true}', tokens: 9 }, "needs_review", "cut-off", '{"ok":true}'],
    ["free text", { stop: "done", content: "Yes, approved." }, "needs_review", "free-text", "Yes, approved."],
    ["JSON in a sentence", { stop: "done", content: 'Sure: {"ok":true}' }, "needs_review", "free-text", 'Sure: {"ok":true}'],
    ["JSON in a fence", { stop: "done", content: '```json\n{"ok":true}\n```' }, "needs_review", "free-text", '```json\n{"ok":true}\n```'],
    ["the wrong shape", { stop: "done", content: '{"ok":"yes"}' }, "needs_review", "invalid", '{"ok":"yes"}'],
    ["nothing", { stop: "done", content: [] }, "needs_review", "free-text", ""],
    ["the runtime's own schema failure", { stop: "error", error: "gave up", structured: true }, "failed", "structured-output-failed", "gave up"],
    ["an error", { stop: "error", error: "503" }, "failed", "runtime-error", ""],
  ])("%s", (_n, raw, status, code, kept) => {
    let words: string | undefined;
    const r = parseResult(raw, S, (w) => { words = w; });
    expect([r.status, "code" in r ? r.code : undefined, words]).toEqual([status, code, kept]);
  });
  it("keeps its names on the way through the port", () => {
    expect(fromRefusal({ kind: "schema", code: "free-text", detail: "x" })).toMatchObject({ status: "needs_review", code: "free-text" });
    expect(fromRefusal({ kind: "timeout", detail: "x" })).toMatchObject({ status: "failed", code: "runtime-error" });
    expect(gravest(done, fromRefusal({ kind: "refused", detail: "x" })).status).toBe("refused");
  });
});

describe("a valid result is only a proposal", () => {
  const books = { problems: [], bills: [{ invoice: "MF-2291", amount: pkr(84_000), due: "2027-03-05", source: "sb-doc-mf-2291", supplier: "Metro Flour" }], payroll: { date: "2027-03-05", amount: pkr(120_000), source: "sb-doc-payroll" },
    ledger: { balance: pkr(210_000), asOf: NOW, source: "sb-bank-1", movements: [] } } as unknown as Books;
  it("passes when every figure is the record's", () => {
    expect(againstRecord(offer, books, NOW)).toEqual([]);
    expect(checkResult(done, books, NOW)).toBe(done);
  });
  it.each([["amount", { amount_pkr: 94_000 }], ["payday balance", { payday_balance: { pkr: 130_000, by: "code" as const } }], ["source", { sources: ["sb-doc-other"] }], ["books", { invoice: "XX-1000" }]])("holds one whose %s differs", (word, o) => {
    const r = checkResult({ ...done, payload: { ...payload, options: [{ ...offer, ...o }] } }, books, NOW);
    expect(r).toMatchObject({ status: "needs_review", code: "mismatch", reason: expect.stringContaining(word) });
  });
  it("holds one that was right before the money moved", () => {
    const after = { ...books, ledger: { ...books.ledger, balance: pkr(150_000) } } as Books;
    expect(checkResult(done, after, NOW)).toMatchObject({ code: "mismatch" });
  });
});

describe("the manifest's output", () => {
  const t = (version: number) => ({ envelope: workerEnvelope({ orgId: "sunrise-bakery", dutyId: "watch-bills" }), job: { ...JOB, manifest: { ...JOB.manifest, output: { schema: "bookkeeping-result", version } } }, worker: "on" as const, duty: "active", own: { may: [], runs_per_day: 500 }, role: null, runs_today: 0, rungs: {}, capped: [], stopped: null, pilot: null, pay_switch: null, commerce: null });
  it("starts a run only when the registry knows its schema", () => {
    expect(authorize({ name: START }, t(1))).toEqual({ decision: "allow" });
    expect(authorize({ name: START }, t(9))).toMatchObject({ decision: "deny", rule: "output-registered" });
  });
});

it("keeps results and raw words per company, only adds, and reads each back with its own schema", async () => {
  const db = await pgliteTenantDb(), s = createNeonResults(db), row = { duty: "watch-bills", wake: "event", eventId: "sb-1", caseId: null };
  await s.save("sunrise-bakery", { ...row, result: done }, NOW);
  await s.keep("sunrise-bakery", { duty: "watch-bills", caseId: null, eventId: "sb-1", model: "m", status: "needs_review", code: "free-text", reason: "r", raw: "pay it" }, NOW);
  expect((await resultsOf(db, "sunrise-bakery")).map((x) => x.result)).toEqual([done]);
  expect(await rawOutputsOf(db, "sunrise-bakery")).toMatchObject([{ raw: "pay it" }]);
  expect([...(await resultsOf(db, "crescent-sweets")), ...(await rawOutputsOf(db, "crescent-sweets"))]).toEqual([]);
  for (const t of ["run_results", "raw_outputs"]) await expect(db.withTenant("sunrise-bakery", (q) => q(`DELETE FROM ${t}`))).rejects.toThrow();
  expect(() => parseStored("bookkeeping-result@9", done)).toThrow("no result schema");
  await db.raw.close();
}, 60_000);
