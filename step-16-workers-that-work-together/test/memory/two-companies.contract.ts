// Two companies with the same words in their memory, on whichever database it is given: PGlite in every test run, and my own
// Neon branch with npm run test:neon. The ids are fresh each time, so runs never meet. No model and no person is real.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { recallFrom } from "../../src/memory/recall-from.ts";
import { createNeonCorrectionStore, type CorrectionStore, type Person } from "../../src/memory/store.ts";
import type { TenantDb } from "../../src/records/db/types.ts";

const SAID = "2027-02-20T09:00:00+05:00", NOW = "2027-03-03T08:10:00+05:00", LATER = "2027-03-21T08:10:00+05:00", ABOUT = [{ invoice: "MF-2291", supplier: "Metro Flour" }];
export function runTwoCompaniesContract(name: string, make: () => Promise<{ db: TenantDb; end?(): Promise<void> }>) {
  describe(`memory of two companies: ${name}`, () => {
    const run = randomUUID().slice(0, 8), a: Person = { orgId: `test-${run}-shop-a`, userId: "owner-a" }, b: Person = { orgId: `test-${run}-shop-b`, userId: "owner-b" };
    let store: CorrectionStore, db: TenantDb, end: (() => Promise<void>) | undefined;
    const say = async (p: Person, id: string, phrase: string) => {
      await store.add(p, { id, rule: { kind: "no-phrase", phrase }, status: "pending", scope: null, about: { invoice: null, supplier: null }, provenance: { userId: p.userId, words: `never write "${phrase}" to Metro Flour`, via: "inbox", messageId: `m-${id}`, saidAt: SAID, taskId: null }, confirmedAt: null, expiresAt: null, replay: null, version: 1, history: [] });
      return store.activate(p, id, { scope: { type: "supplier", supplier: "Metro Flour" }, confirmedAt: SAID, expiresAt: "2027-03-20T00:00:00+05:00", replay: { cases: 0, unchanged: 0, removed: [], leftWithNothing: [] } });
    };
    const ask = async (p: Person, now = NOW) => (await recallFrom(store, { kinds: ["correction"], text: "what may I write to Metro Flour", about: ABOUT }, { orgId: p.orgId, personId: p.userId }, now)).records;
    beforeAll(async () => {
      const x = await make();
      db = x.db; end = x.end; store = createNeonCorrectionStore(db);
      // The same id, supplier and invoice at both, so only the company tells them apart.
      expect(await say(a, "c-1", "urgent")).toBe(true);
      expect(await say(b, "c-1", "overdue")).toBe(true);
    }, 120_000);
    afterAll(async () => { await end?.(); });

    it("each company gets back its own memory, and never the other's", async () => {
      for (const [p, mine, theirs] of [[a, "urgent", "overdue"], [b, "overdue", "urgent"]] as const) {
        const r = await ask(p);
        expect(r.map((x) => [x.org, x.id])).toEqual([[p.orgId, "c-1"]]);
        expect(JSON.stringify(r)).toContain(mine);
        expect(JSON.stringify(r)).not.toContain(theirs);
      }
    });
    it("another person's name, or the other company's, opens nothing", async () => {
      expect(await ask({ orgId: a.orgId, userId: b.userId })).toEqual([]);
      expect(await store.list({ orgId: b.orgId, userId: a.userId })).toEqual([]);
    });
    it("the database itself shows one company only its own rows, whatever a query asks for", async () => {
      const seen = await db.withTenant(a.orgId, async (q) => (await q(`SELECT DISTINCT org_id FROM memory_sets WHERE org_id LIKE $1`, [`test-${run}-%`])).rows);
      expect(seen).toEqual([{ org_id: a.orgId }]);
    });
    it("a memory past its date isn't used, and a deleted one is gone for that company alone", async () => {
      expect(await ask(b, LATER)).toEqual([]);
      expect(await store.remove(a, "c-1", NOW)).toBe(true);
      expect(await ask(a)).toEqual([]);
      expect(await ask(b)).toHaveLength(1);
    });
  });
}
