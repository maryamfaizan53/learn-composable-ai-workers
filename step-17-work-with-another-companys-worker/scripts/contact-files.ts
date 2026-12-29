// The contact contracts kept in contacts/ (step 8), read and checked. The worker reads them from its database, never from here.
//   npm run contacts:seed            shows them and writes nothing
//   npm run contacts:seed -- --yes   writes a new version of each (as the database owner; the app can't)
import { readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import { ContactContract } from "../src/contracts/contact.ts";
import { saveContacts } from "../src/inbox/contacts.ts";
import { Pool } from "../src/records/db/pool.ts";

const DIR = new URL("../contacts/", import.meta.url);
/** Step 15: another worker's companies are in a folder of their own. */
export const contactFiles = (dir = DIR): ContactContract[] => readdirSync(dir).filter((f) => f.endsWith(".yaml")).sort().map((f) => {
  const c = ContactContract.parse(parse(readFileSync(new URL(f, dir), "utf8")));
  if (f !== `${c.org}.yaml`) throw new Error(`contacts/${f} is for ${c.org}`);
  return c;
});

if (process.argv[1]?.endsWith("contact-files.ts")) {
  const all = contactFiles();
  for (const c of all) for (const p of c.people) console.log(`${c.org}: ${p.name} (${p.role}), ${p.channels.map((x) => x.channel).join(" then ")}, for ${p.intents.join(", ")}${p.approves.length ? `; approves ${p.approves.map((b) => `up to Rs ${b.up_to_pkr} with ${b.proof}`).join(", ")}` : "; approves nothing"}`);
  if (!process.argv.includes("--yes")) console.log("Nothing written. Add --yes to write them.");
  else if (!process.env.DATABASE_URL) { console.log("DATABASE_URL is missing from .env"); process.exitCode = 1; }
  else {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    try { for (const c of all) await saveContacts((t, v) => pool.query(t, v as unknown[]), c, new Date().toISOString()); console.log(`Written: ${all.length}.`); } finally { await pool.end(); }
  }
}
