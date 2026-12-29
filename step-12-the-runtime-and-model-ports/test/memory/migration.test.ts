// Step 10: what an owner confirmed before memory was released in versions stays in force after migration 046, and is
// released as her company's version 1. Run twice, it changes nothing.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { createNeonCorrectionStore } from "../../src/memory/store.ts";
import { recallFrom } from "../../src/memory/recall-from.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";

test("corrections from before are migrated with where they came from, and still hold", async () => {
  const db = await pgliteTenantDb(), sql = readFileSync(new URL("../../migrations/046_memory_sets.sql", import.meta.url), "utf8");
  for (const [org, user, id, status] of [["sunrise-bakery", "u-nadia", "c-old", "active"], ["sunrise-bakery", "u-nadia", "c-asked", "pending"], ["crescent-sweets", "u-sana", "c-cs-old", "active"]] as const)
    await db.raw.query(`INSERT INTO corrections (org_id, user_id, id, rule, status, scope, words, said_via, message_id, said_at, confirmed_at, expires_at, replay)
      VALUES ($1, $2, $3, '{"kind":"no-late-payment"}', $4, '{"type":"always"}', 'Never late', 'chat', 'm-1', '2027-02-20T09:00:00+05:00', '2027-02-20T09:05:00+05:00', '2027-03-20T09:00:00+05:00', '{}')`, [org, user, id, status]);
  await db.raw.exec(sql);
  await db.raw.exec(sql);
  const store = createNeonCorrectionStore(db);
  expect(await store.live("sunrise-bakery")).toMatchObject({ version: 1, records: [{ id: "c-old", version: 1 }], released: { by: "system" } });
  expect((await store.live("crescent-sweets")).records).toEqual([{ id: "c-cs-old", version: 1 }]);
  const [r] = (await recallFrom(store, { kinds: ["correction"] }, { orgId: "sunrise-bakery", personId: "u-nadia" }, "2027-03-03T08:00:00+05:00")).records;
  expect(r).toMatchObject({ id: "c-old", provenance: { source: "owner-chat", by: "u-nadia", words: "Never late", reference: "m-1" }, approval: { by: "u-nadia", at: "2027-02-20T04:05:00.000Z" }, history: [{ version: 1, what: "approved", by: "u-nadia", at: "2027-02-20T04:05:00.000Z" }] });
});
