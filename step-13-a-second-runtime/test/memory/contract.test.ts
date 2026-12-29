// Step 10: the memory contract, and recall and release on it.
import { describe, expect, test } from "vitest";
import { checkSet, emptySet, MemoryRecord, MemorySet, type Asker } from "../../src/contracts/memory.ts";
import { recall } from "../../src/memory/recall.ts";
import { backTo, carryOut } from "../../src/memory/release.ts";
import { choose, forget, listMine, propose, renew, type MemoryDeps } from "../../src/memory/corrections.ts";
import { MEMORY_RULES } from "../../src/memory/rules.ts";
import { createMemoryCorrectionStore, createNeonCorrectionStore } from "../../src/memory/store.ts";
import { loadJob, JOB } from "../../src/role/job.ts";
import { CONTRACT_DATA, DUTIES_DATA, MANIFEST_DATA } from "../../src/role/role.generated.ts";
import { rupees } from "../../src/money/index.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

const SB = "sunrise-bakery", NOW = "2027-03-03T08:10:00+05:00", FROM = "2027-03-01T09:00:00+05:00";
const GOOD = {
  schema: 1, id: "c-1", version: 1, org: SB, body: { kind: "correction", rule: { kind: "no-late-payment" } }, scope: { person: "u-nadia", about: { type: "supplier", supplier: "Metro Flour" } },
  provenance: { source: "owner-inbox", by: "u-nadia", words: "Never pay Metro late", reference: "m-1", at: FROM, evidence: [] }, approval: { by: "u-nadia", at: FROM }, validity: { from: FROM, until: "2027-03-30T00:00:00+05:00" },
  status: "active", history: [{ version: 1, what: "approved", by: "u-nadia", at: FROM }],
};
const LESSON = { ...GOOD, id: "lesson-1", body: { kind: "lesson", text: "Bilal Sweets is a supplier here." }, scope: { person: null, about: { type: "always" } }, provenance: { ...GOOD.provenance, source: "learned", by: "a-model", evidence: ["exp-1"] }, approval: { by: "founder", at: FROM }, validity: { from: FROM, until: null } };
const rec = (over: object = {}) => MemoryRecord.parse({ ...GOOD, ...over });
const set = (records: { id: string; version: number }[], org = SB) => MemorySet.parse({ ...emptySet(org), version: 1, records, released: { by: "u-nadia", at: FROM, why: "she confirmed it", restores: null } });
const WHO: Asker = { orgId: SB, personId: "u-nadia" };
const why = (r: MemoryRecord, s = set([{ id: r.id, version: r.version }]), about = [{ invoice: "MF-2291", supplier: "Metro Flour" }]) => recall({ kinds: ["correction", "lesson"], about, text: "Never pay Metro late" }, WHO, s, [r], NOW).blocked[0]?.why;

describe("the contract", () => {
  test("a valid correction and a valid lesson hold", () => { expect(MemoryRecord.safeParse(GOOD).success).toBe(true); expect(MemoryRecord.safeParse(LESSON).success).toBe(true); });
  test.each([
    ["no approver", { approval: undefined }], ["approved by someone else", { approval: { by: "u-imran", at: FROM } }], ["no end", { validity: { from: FROM, until: null } }], ["ends before it starts", { validity: { from: FROM, until: "2027-02-01T00:00:00+05:00" } }],
    ["from an email", { provenance: { ...GOOD.provenance, source: "email" } }], ["learned, not said", { provenance: { ...GOOD.provenance, source: "learned" } }], ["no history of this version", { version: 2 }], ["a rule that allows something", { body: { kind: "correction", rule: { kind: "auto-approve" } } }],
  ])("a correction with %s is refused", (_n, over) => expect(MemoryRecord.safeParse({ ...GOOD, ...over }).success).toBe(false));
  test("a lesson with no evidence, or approved by the model that proposed it, is refused", () => {
    expect(MemoryRecord.safeParse({ ...LESSON, provenance: { ...LESSON.provenance, evidence: [] } }).success).toBe(false);
    expect(MemoryRecord.safeParse({ ...LESSON, approval: { by: "a-model", at: FROM } }).success).toBe(false);
  });
  test("a set says who released it, holds each record once, and is refused with another company's record", () => {
    expect(MemorySet.safeParse({ ...set([]), released: null }).success).toBe(false);
    expect(MemorySet.safeParse({ ...set([]), records: [{ id: "c-1", version: 1 }, { id: "c-1", version: 2 }] }).success).toBe(false);
    expect(checkSet(set([{ id: "c-1", version: 1 }]), [rec()])).toEqual([]);
    expect(checkSet(set([{ id: "c-1", version: 1 }]), [rec({ org: "crescent-sweets" })])).toEqual(["c-1 belongs to another company"]);
  });
  test("a manifest that names an unknown set stops the worker as it starts", () => {
    expect(JOB.manifest.memory.set).toBe("owner-memory");
    expect(() => loadJob(CONTRACT_DATA, { ...MANIFEST_DATA, memory: { set: "someone-elses" } }, DUTIES_DATA)).toThrow(/no memory set is called/);
  });
});

describe("recall: what may not be used never comes back, however well it matches", () => {
  test("a good one does", () => expect(recall({ kinds: ["correction"] }, WHO, set([{ id: "c-1", version: 1 }]), [rec()], NOW).records.map((r) => r.id)).toEqual(["c-1"]));
  test("each reason", () => {
    expect(why(rec({ org: "crescent-sweets" }))).toBe("other-company");
    expect(why(rec(), set([{ id: "c-1", version: 1 }], "crescent-sweets"))).toBe("other-company");
    expect(why(rec({ scope: { ...GOOD.scope, person: "u-hina" }, approval: { by: "u-hina", at: FROM }, provenance: { ...GOOD.provenance, by: "u-hina" } }))).toBe("other-person");
    expect(why(rec({ status: "retired" }))).toBe("not-active");
    expect(why(rec({ validity: { from: FROM, until: NOW } }))).toBe("not-valid");
    expect(why(rec({ validity: { from: "2027-03-04T00:00:00+05:00", until: "2027-03-30T00:00:00+05:00" } }))).toBe("not-valid");
    expect(why(rec(), undefined, [{ invoice: "KP-1180", supplier: "Karachi Packaging" }])).toBe("out-of-scope");
    expect(why(rec(), set([]))).toBe("not-in-the-set");
    expect(why(rec({ version: 2, history: [{ version: 2, what: "approved", by: "u-nadia", at: FROM }] }), set([{ id: "c-1", version: 1 }]))).toBe("not-in-the-set");
  });
  test("a limit cuts lessons, never a correction", () => {
    const many = Array.from({ length: 12 }, (_, i) => rec({ id: `c-${i}` })), l = Array.from({ length: 5 }, (_, i) => MemoryRecord.parse({ ...LESSON, id: `lesson-${i}` }));
    const r = recall({ kinds: ["correction", "lesson"], text: "which Bilal", lessons: 2 }, WHO, set([...many, ...l].map(({ id, version }) => ({ id, version }))), [...many, ...l], NOW).records;
    expect([r.filter((x) => x.body.kind === "correction").length, r.filter((x) => x.body.kind === "lesson").length]).toEqual([12, 2]);
  });
});

describe.each(["memory", "neon"])("releases, on the %s store", (kind) => {
  const nadia = { orgId: SB, userId: "u-nadia", role: "owner" as const };
  async function world() {
    const store = kind === "neon" ? createNeonCorrectionStore(await pgliteTenantDb()) : createMemoryCorrectionStore(), clock = { t: Date.parse(NOW) };
    const d: MemoryDeps = { store, now: () => new Date(clock.t).toISOString(), rules: MEMORY_RULES, past: async () => ({ cases: [], bills: [{ invoice: "MF-2291", amount: rupees(84000), due: "2027-03-05", source: "a", supplier: "Metro Flour" }] as never }) };
    const keep = async (messageId: string) => { const q = await propose(d, nadia, { rule: { kind: "no-late-payment" }, words: "Never late", via: "inbox", messageId, invoice: "MF-2291" }); if (!q.ok || q.kind !== "question") throw new Error(q.say); expect(await choose(d, nadia, q.id, "supplier")).toMatchObject({ ok: true, kind: "kept" }); return q.id; };
    return { d, store, clock, keep, live: async () => { const s = await store.live(SB); return [s.version, s.records.map((r) => `${r.version}`).join()]; }, states: async () => (await listMine(d, nadia)).map((c) => c.state) };
  }
  test("her yes, her delete, and an end she confirms again each make a version in her name", async () => {
    const w = await world();
    expect(await w.live()).toEqual([0, ""]);
    const id = await w.keep("m-1");
    expect(await w.live()).toEqual([1, "1"]);
    expect((await w.store.live(SB)).released).toMatchObject({ by: "u-nadia", restores: null });
    w.clock.t += 31 * 86_400_000;
    expect(await renew(w.d, nadia, id)).toMatchObject({ kind: "question" });
    expect(await w.live()).toEqual([2, ""]);
    expect(await choose(w.d, nadia, id, "supplier")).toMatchObject({ kind: "kept" });
    expect(await w.live()).toEqual([3, "2"]);
    expect((await w.store.get(nadia, id))!.history.map((h) => `${h.version} ${h.what}`)).toEqual(["1 approved", "1 ended", "2 approved"]);
    expect(await forget(w.d, nadia, id)).toMatchObject({ ok: true });
    expect(await w.live()).toEqual([4, ""]);
  });
  test("going back sets a newer yes aside and says so; it never brings back what she deleted", async () => {
    const w = await world(), first = await w.keep("m-1"), second = await w.keep("m-2");
    const p = await backTo(w.store, SB, 1);
    expect(p.out).toEqual([{ id: second, version: 1 }]);
    await expect(carryOut(w.store, SB, p, { by: "", why: "x", at: NOW })).rejects.toThrow(/person's name/);
    expect(await carryOut(w.store, SB, p, { by: "u-imran", why: "the second one was a mistake", at: NOW })).toMatchObject({ version: 3, released: { restores: 1, by: "u-imran" } });
    await expect(carryOut(w.store, SB, p, { by: "u-imran", why: "again", at: NOW })).rejects.toThrow(/changed since you looked/);
    expect((await w.states()).sort()).toEqual(["active", "set aside"]);
    expect(await renew(w.d, nadia, second)).toMatchObject({ kind: "kept" });
    expect(await w.states()).toEqual(["active", "active"]);
    await forget(w.d, nadia, first);
    await carryOut(w.store, SB, await backTo(w.store, SB, 1), { by: "u-imran", why: "back to the start", at: NOW });
    expect(await w.states()).toEqual(["set aside"]);
    expect((await w.store.live(SB)).records).toEqual([{ id: first, version: 1 }]);
    expect(await w.store.get(nadia, first)).toBeUndefined();
  });
  test("two people releasing at once: one of them is told to look again", async () => {
    const w = await world();
    await w.keep("m-1");
    const go = () => w.store.release(SB, 1, { records: [], by: "u-imran", at: NOW, why: "same moment" });
    expect((await Promise.all([go(), go()])).filter(Boolean)).toHaveLength(1);
  });
});
