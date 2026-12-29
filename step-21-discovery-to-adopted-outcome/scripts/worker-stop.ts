// Step 20: an operator's stop, by the database owner, when the page can't be reached. It only stops: the owner starts the worker on /stop.
//   npm run worker:stop -- --company sunrise-bakery --by "who you are" --reason "why" [--worker close-worker]
//   npm run worker:stop -- --company sunrise-bakery          shows the switch
import { Pool } from "../src/records/db/pool.ts";
import { MAIN_WORKER, movesOf, stopWorker } from "../src/stop/switch.ts";
import type { TenantDb } from "../src/records/db/types.ts";

const began = Date.now(), arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const org = arg("company"), by = arg("by"), reason = arg("reason"), worker = arg("worker") ?? MAIN_WORKER;
if (!org || !process.env.DATABASE_URL || !by !== !reason) {
  console.log('Usage: npm run worker:stop -- --company <id> [--worker <name>] [--by "<name>" --reason "<why>"], with DATABASE_URL in .env');
  process.exit(1);
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = { withTenant: async (id: string, f: (q: unknown) => Promise<unknown>) => {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("SELECT set_config('app.company_id', $1, true)", [id]);
    const out = await f((t: string, v?: unknown[]) => c.query(t, v as unknown[]));
    await c.query("COMMIT");
    return out;
  } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; } finally { c.release(); }
} } as unknown as TenantDb;
try {
  if (by && reason) await stopWorker(db, org, { by: `operator:${by}`, reason, at: new Date().toISOString(), worker });
  const last = (await movesOf(db, org, worker)).at(-1);
  console.log(`${worker} at ${org}: ${last ? `${last.to} by ${last.by} at ${last.at} (${last.reason})` : "running, never stopped"}. ${((Date.now() - began) / 1000).toFixed(1)} seconds.`);
} catch (e) { console.log((e as Error).message); process.exitCode = 1; } finally { await pool.end(); }
