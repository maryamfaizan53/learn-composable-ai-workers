// The policy's contract, and what must never leave. The seeded values are put together at run time, so no secret is in this file.
import { describe, expect, it } from "vitest";
import { DATA_CLASSES, Policy, TraceLine } from "../../src/contracts/observability.ts";
import { Trace } from "../../src/contracts/trace.ts";
import { createExporter } from "../../src/observability/export.ts";
import { POLICY, storeGaps } from "../../src/observability/policy.ts";
import { redactText } from "../../src/observability/redact.ts";
import { inSample } from "../../src/observability/sample.ts";
import { memoryTraceStore } from "../../src/observability/store.ts";
import { createTracer, type Note } from "../../src/observability/tracer.ts";

const SECRET = ["gsk", "A1b2C3d4E5f6G7h8J9k0"].join("_"), EMAIL = ["nadia", "sunrise.example"].join("@");
const clock = { t: Date.parse("2027-03-03T08:00:00+05:00") };
function bench(over: Partial<Policy> = {}, o: { kind?: "live" | "eval"; safety?: boolean; write?: () => void } = {}) {
  const store = memoryTraceStore(), failed: string[] = [];
  const out = createExporter({ policy: { ...POLICY, ...over }, safety: o.safety, write: o.write ?? store.write, privateWords: () => ["Dr. Haroon"], failed: (e) => failed.push(e) });
  const raw: Trace[] = [], t = createTracer({ version: "t", manifest: "w@1.0.0", kind: o.kind ?? "live", now: () => clock.t, onEnd: (x) => { raw.push(structuredClone(x)); out.export(x); } });
  const run = (n: Note = {}, eventId = "sb-1") => t.run({ org: "sunrise-bakery", wake: "event", dutyId: "watch-bills", eventId }, async () => t.note({ "bricks.outcome": "skipped", ...n }));
  return { store, failed, raw, out, t, run };
}

describe("the policy", () => {
  it("is refused when a data class isn't masked, a kind of run could be dropped, or content is on", () => {
    expect(Policy.safeParse(POLICY).success).toBe(true);
    expect(Policy.safeParse({ ...POLICY, masked: DATA_CLASSES.filter((c) => c !== "email") }).success).toBe(false);
    expect(Policy.safeParse({ ...POLICY, sampling: { ordinary: 0.1, always: ["error"] } }).success).toBe(false);
    expect(Policy.safeParse({ ...POLICY, content: { capture: true } }).success).toBe(false);
    expect(Policy.safeParse({ ...POLICY, searched: ["no.such.attribute"] }).success).toBe(false);
    expect(Policy.safeParse({ ...POLICY, slos: POLICY.slos.slice(0, 1) }).success).toBe(false);
  });
  it("says what the store can't do", () => {
    expect(storeGaps(POLICY).join()).toMatch(/deleted company/);
    expect(storeGaps({ ...POLICY, retention_days: { ...POLICY.retention_days, ordinary: 3 } }).join()).toMatch(/ordinary runs should go after 3 days/);
  });
});

describe("redaction", () => {
  it("takes the seeded secret and email out of every attribute that is searched, before the store", async () => {
    const b = bench();
    for (const k of POLICY.searched.filter((x) => x.startsWith("bricks.") && x !== "bricks.request_id")) await b.run({ [k]: `x ${SECRET} ${EMAIL} Dr. Haroon` } as Note);
    expect(JSON.stringify(b.raw)).toContain(SECRET); // it was really there
    expect(b.store.lines.length).toBe(b.raw.length);
    expect(JSON.stringify(b.store.lines)).not.toMatch(new RegExp(`${SECRET}|${EMAIL}|haroon`, "i"));
  });
  it("finds keys, cards, emails and phones, and leaves the worker's own names alone", () => {
    const r = (s: string) => redactText(s, DATA_CLASSES);
    expect(r(`Bearer ${"a1".repeat(10)}`)).toBe("[secret]");
    expect(r(["eyJhbGciOi", "eyJzdWIiOjEy", "abc"].join("."))).toBe("[secret]");
    expect(r(`postgresql://app:${"pw1"}@db.example/x`)).toBe("postgresql://[secret]@db.example/x");
    expect(r(["4242", "4242", "4242", "4242"].join(" "))).toBe("[card]");
    expect(r(["+92", "300", "1234567"].join(" "))).toBe("[phone]");
    expect(r("0300" + "1234567")).toBe("[phone]");
    expect(r(`mail:${EMAIL}`)).not.toContain("nadia");
    for (const own of ["morning-brief@2027-03-03T02:30:00.000Z", "sb-bank-2027-03-03", "metro-flour-terms", "8c7f0c6e-1f0a-4d1e-9a53-0123456789ab", "deadline-could-be-missed", "openai/gpt-oss-120b"]) expect(r(own)).toBe(own);
  });
  it("refuses a trace that carries an attribute nobody declared, such as a prompt", async () => {
    const b = bench();
    await b.run({ "gen_ai.prompt": "Balance 210,000" } as Note);
    expect(b.store.lines).toEqual([]);
    expect(b.out.counts.failed).toBe(1);
  });
});

describe("sampling", () => {
  const none = { sampling: { ...POLICY.sampling, ordinary: 0 } };
  it("keeps what must be explained even at a share of 0, and drops only an ordinary run", async () => {
    const kept = async (n: Note, o = {}) => { const b = bench(none, o); await b.run(n); return b.store.lines[0]?.kept_for; };
    expect(await kept({})).toBeUndefined();
    expect(await kept({ "bricks.interruption": "notify-now" })).toBe("interruption");
    expect(await kept({ "bricks.acted": true })).toBe("acted");
    expect(await kept({ "bricks.interruption": "quarantined" })).toBe("refusal");
    expect(await kept({}, { kind: "eval" })).toBe("eval");
    expect(await kept({}, { safety: true })).toBe("safety");
    const b = bench(none);
    await expect(b.t.run({ org: "sunrise-bakery", wake: "event", dutyId: "d", eventId: "e" }, async () => { throw new TypeError(SECRET); })).rejects.toThrow(TypeError);
    await b.t.run({ org: "sunrise-bakery", wake: "event", dutyId: "d", eventId: "e" }, () => b.t.child("chat", () => ({ "gen_ai.operation.name": "chat", "gen_ai.provider.name": "none", "gen_ai.request.model": "none" }), async () => 1, () => "policy"));
    expect(b.store.lines.map((l) => l.kept_for)).toEqual(["error", "refusal"]);
    expect(JSON.stringify(b.store.lines)).not.toContain(SECRET);
  });
  it("keeps about the share asked for, the same runs each time", () => {
    const p = { ...POLICY, sampling: { ...POLICY.sampling, ordinary: 0.25 } }, ids = Array.from({ length: 4000 }, (_, i) => `sb-mail-${i}`);
    const kept = ids.filter((i) => inSample("sunrise-bakery", i, p));
    expect(kept.length / ids.length).toBeGreaterThan(0.21);
    expect(kept.length / ids.length).toBeLessThan(0.29);
    expect(ids.filter((i) => inSample("sunrise-bakery", i, p))).toEqual(kept);
  });
});

describe("a broken exporter", () => {
  it("never reaches the run, and is counted", async () => {
    const b = bench({}, { write: () => { throw new Error(SECRET); } });
    await expect(b.t.run({ org: "sunrise-bakery", wake: "event", dutyId: "d", eventId: "e" }, async () => 42)).resolves.toBe(42);
    expect(b.out.counts).toEqual({ kept: 0, dropped: 0, failed: 1 });
    expect(b.failed).toEqual(["Error"]);
  });
  it("a line can't carry another company's span", async () => {
    const b = bench();
    await b.run();
    const line = structuredClone(b.store.lines[0]);
    line.org = "crescent-sweets";
    expect(TraceLine.safeParse(line).success).toBe(false);
  });
});
