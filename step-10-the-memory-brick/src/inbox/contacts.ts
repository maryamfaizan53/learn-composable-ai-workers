// Whom the worker may reach at a company (step 8), read under the company's own row-level security. The app role can't write
// it: a new version is loaded by the database owner. What a person can always do themselves is say stop.
import { ContactContract, type Channel, type Contact } from "../contracts/contact.ts";
import type { Query, TenantDb } from "../records/db/types.ts";

/** Undefined when the company has none, or it no longer fits its contract: then nobody is reached and nothing approved. */
export async function contactsTx(q: Query): Promise<ContactContract | undefined> {
  const r = (await q(`SELECT contract, org_id FROM contact_contracts ORDER BY seq DESC LIMIT 1`)).rows[0];
  const p = ContactContract.safeParse(r?.contract);
  return p.success && p.data.org === r.org_id ? p.data : undefined;
}
export const contactsOf = (db: TenantDb, org: string) => db.withTenant(org, contactsTx);
/** The database owner's own connection. */
export async function saveContacts(q: Query, c: unknown, at: string): Promise<void> {
  const x = ContactContract.parse(c);
  await q(`INSERT INTO contact_contracts (org_id, contract, loaded_at) VALUES ($1, $2, $3)`, [x.org, JSON.stringify(x), at]);
}

/** "Stop" counts at once, on that channel; only the signed-in person starts it again. */
export const setOptOut = (db: TenantDb, org: string, userId: string, channel: Channel, out: boolean, how: string, at: string) =>
  db.withTenant(org, async (q) => { await q(`INSERT INTO contact_opt_outs (org_id, user_id, channel, out, how, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5)`, [userId, channel, out, how.slice(0, 200), at]); });
export async function optedOutTx(q: Query, userId: string): Promise<Channel[]> {
  return (await q(`SELECT DISTINCT ON (channel) channel, out FROM contact_opt_outs WHERE user_id = $1 ORDER BY channel, seq DESC`, [userId])).rows.filter((r) => r.out).map((r) => r.channel);
}
/** The words that stop messages, in the languages the shop writes. */
export const saysStop = (text: string) => /^\s*(stop|unsubscribe|band karo|band kar do|mat bhejo)\s*[.!]?\s*$/i.test(text);
/** The owner's own policy: alerts go to the person who answers for the worker. */
export const ownerPolicy = (db: TenantDb) => async (org: string) => (await contactsOf(db, org))?.people.find((p) => p.role === "owner")?.interruption;
export const personOf = (c: ContactContract | undefined, userId: string): Contact | undefined => c?.people.find((p) => p.user_id === userId);
