// Shows a company's memory sets, and releases a new one after a person has seen what would change.
//   npm run memory:release -- --company sunrise-bakery                              what there is, and what a release would change
//   npm run memory:release -- --company sunrise-bakery --back-to 3                  what going back to version 3 would change
//   ... --by "<your name>" --why "<the reason>" --yes                               releases it
import { neonTenantDb } from "../src/records/db/neon.ts";
import { backTo, carryOut, withLessons } from "../src/memory/release.ts";
import { createNeonCorrectionStore } from "../src/memory/store.ts";

const arg = (f: string) => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : undefined);
const company = arg("--company"), url = process.env.DATABASE_URL;
if (!company || !url) throw new Error("needs --company, and DATABASE_URL in .env");
const db = neonTenantDb(url), store = createNeonCorrectionStore(db);
for (const s of (await store.sets(company)).slice(-5)) console.log(`version ${s.version}: ${s.records.length} memories, by ${s.released!.by} on ${s.released!.at}: ${s.released!.why}`);
const back = arg("--back-to"), p = back ? await backTo(store, company, Number(back)) : await withLessons(store, company);
const list = (xs: { id: string; version: number }[]) => xs.map((e) => `${e.id}/${e.version}`).join(", ") || "nothing";
console.log(`Would add: ${list(p.in)}.\nWould leave out: ${list(p.out)}.${p.out.some((e) => e.id.startsWith("c-")) ? " An owner confirmed that one herself, and it would stop holding until she confirms it again." : ""}`);
if (process.argv.includes("--yes")) {
  const s = await carryOut(store, company, p, { by: arg("--by") ?? "", why: arg("--why") ?? "", at: new Date().toISOString() });
  console.log(`Released: version ${s.version}.`);
} else console.log("Nothing released. Add --by, --why and --yes to release it.");
await db.end();
