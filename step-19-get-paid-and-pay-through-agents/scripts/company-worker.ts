// Which workers a company has besides the one that keeps its books (step 16), and whether each is on. A close worker that is off or
// missing is never given work: npm run company:worker -- sunrise-bakery close-worker on|off
// It needs the owner's DATABASE_URL (.env), because the deployed workers may read this table and never write it.
import { Pool } from "../src/records/db/pool.ts";
import { saveCompanyWorker } from "../src/records/ssor/handoffs.ts";

const [org, worker, status] = process.argv.slice(2);
if (!org || !worker || (status !== "on" && status !== "off")) { console.error("usage: npm run company:worker -- <company> <worker> on|off"); process.exit(1); }
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL isn't set (.env)"); process.exit(1); }
const c = new Pool({ connectionString: process.env.DATABASE_URL });
try { await saveCompanyWorker((t, v) => c.query(t, v as unknown[]) as never, org, worker, status); console.log(`${org}: the ${worker} is ${status}`); } finally { await c.end(); }
