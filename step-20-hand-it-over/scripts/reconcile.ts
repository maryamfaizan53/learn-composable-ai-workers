// Step 19: compares the provider's own list with the company's records, by hand, and prints what differs. The duty `reconcile-money` does
// the same every day and tells a person; this script only reads, writes nothing and tells nobody.
//   npm run reconcile -- <company>          the company's own database and test key (.env)
import { COMMERCE } from "../src/commerce/company-file.ts";
import { providerClient } from "../src/commerce/provider.ts";
import { compare } from "../src/commerce/reconcile.ts";
import { neonTenantDb } from "../src/records/db/neon.ts";

const company = process.argv[2] ?? "", c = COMMERCE.get(company), key = process.env[`KEY_${company.toUpperCase().replaceAll("-", "_")}__PROVIDER`];
if (!c || !key || !process.env.DATABASE_URL) { console.error("usage: npm run reconcile -- <company>, with DATABASE_URL and the company's test key in .env"); process.exit(1); }
const db = neonTenantDb(process.env.DATABASE_URL);
try {
  const r = await compare(db, company, providerClient({ api: c.provider.api, key: () => key }), new Date().toISOString());
  console.log(`${company}: ${r.checked} movements at the provider (${c.provider.id}, test mode), ${r.differences.length} differences`);
  for (const x of r.differences) console.log(`- ${x.says}`);
  if (r.differences.length) process.exitCode = 1;
} finally { await db.end(); }
