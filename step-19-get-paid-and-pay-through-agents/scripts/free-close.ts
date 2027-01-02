// Step 16's close worker on free accounts: the close worker's one duty, asked for and confirmed by the made-up owner. It runs with
// --conditions=close-worker, because only the close worker's own job knows this kind of duty. free:database calls it.
import { fileURLToPath } from "node:url";
import { confirm, requestChange } from "../src/duties/duties.ts";
import { NADIA } from "../src/duties/nadia.ts";
import { createNeonDutyStore, type DutyStore } from "../src/duties/store.ts";
import { neonTenantDb } from "../src/records/db/neon.ts";

const WORDS = "Keep the month's close checklist up to date, and write a note for Imran when something on it changes.";
export async function seedCloseDuty(duties: DutyStore): Promise<void> {
  if (await duties.get(NADIA.orgId, "keep-checklist")) return;
  const r = await requestChange(duties, NADIA, { op: "create", duty_id: "keep-checklist", unmapped: [], fields: { kind: "keep-checklist", title: "The close checklist", instruction: WORDS, sources: ["documents"], events: ["handoff"], schedule: null } }, WORDS);
  if (!r.ok) throw new Error(r.reason);
  const y = await confirm(duties, NADIA, r.dutyId, r.version, "haan");
  if (!y.ok) throw new Error(y.reason);
}

async function main() {
  const db = neonTenantDb(process.env.DATABASE_URL!); // set by free:database, and only for the trial's database
  try { await seedCloseDuty(createNeonDutyStore(db)); console.log("the close worker has its duty"); } finally { await db.end(); }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e: Error) => { console.error(`the close worker has no duty (${e.name})`); process.exitCode = 1; });
