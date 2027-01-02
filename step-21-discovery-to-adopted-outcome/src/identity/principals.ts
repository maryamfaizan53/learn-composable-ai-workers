// Step 10: the worker's principal at a company: who it is there, who answers for it, its address, the names of its keys
// and its limits. Read under the company's row-level security; the app role can't write one.
import { Principal } from "../contracts/principal.ts";
import { whyHalted } from "../stop/switch.ts";
import type { Query, TenantDb } from "../records/db/types.ts";
import { portalsOf } from "../browser/company-file.ts";
import { buyerKeysOf } from "../commerce/keys.ts";
import { partnerKeysOf } from "../partners/keys.ts";
import { STARTING_LIMITS } from "./introduction.ts";
import { keyName, type Service } from "./keys.ts";

export { Principal };

const row = (r: any): Principal => Principal.parse({ orgId: r.org_id, id: r.id, name: r.name, accountable: r.accountable, address: r.address, recipients: r.recipients, keyRefs: r.key_refs, limits: r.own_limits ?? r.limits, status: r.status });

/** Inside a transaction whose company is set: that company's principal, with the limits its owner set, if she has. */
export async function principalTx(q: Query): Promise<Principal | undefined> {
  const r = (await q(`SELECT p.*, (SELECT l.limits FROM spending_limits l WHERE l.org_id = p.org_id ORDER BY l.seq DESC LIMIT 1) AS own_limits FROM worker_principals p WHERE p.org_id = current_setting('app.company_id', true)`)).rows[0];
  return r && row(r);
}
/** The row as it stands, without the stop switch. */
export const principalRow = (db: TenantDb, orgId: string) => db.withTenant(orgId, principalTx);
/** Step 20: a worker that a person stopped is off, for everyone who asks. */
export async function principalOf(db: TenantDb, orgId: string): Promise<Principal | undefined> {
  const [p, halted] = await Promise.all([principalRow(db, orgId), whyHalted(db, orgId)]);
  return p && halted ? { ...p, status: "off" } : p;
}

/** The database owner loads a principal (never the app role, which may only read one). */
export async function savePrincipal(q: Query, p: Principal): Promise<void> {
  const x = Principal.parse(p);
  await q(
    `INSERT INTO worker_principals (org_id, id, name, accountable, address, recipients, key_refs, limits, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (org_id) DO UPDATE SET name = $3, accountable = $4, address = $5, recipients = $6, key_refs = $7, limits = $8, status = $9`,
    [x.orgId, x.id, x.name, JSON.stringify(x.accountable), x.address, JSON.stringify(x.recipients), JSON.stringify(x.keyRefs), JSON.stringify(x.limits), x.status],
  );
}

/** Step 19: the database owner switches a company's worker off or on (scripts/worker-switch.ts). Off, it does nothing and what arrives waits. */
export async function setWorkerStatus(q: Query, orgId: string, status: "on" | "off"): Promise<boolean> {
  return (await q(`UPDATE worker_principals SET status = $2 WHERE org_id = $1 RETURNING org_id`, [orgId, status])).rows.length === 1;
}

/**
 * Step 19: the stop for every shop at once, as PILOT.md asks. It says so when it can see no worker at all: with the wrong
 * database user, row-level security hides every row, and "0 switched off" would look like a stop. Switching back on is one
 * shop at a time (setWorkerStatus), so a shop that was off before stays off.
 */
export async function switchEveryoneOff(q: Query): Promise<{ shops: string[]; changed: number }> {
  if (!(await q(`SELECT org_id FROM worker_principals`)).rows.length) throw new Error("I can see no worker here, so nothing was switched off. Use the database owner's address.");
  const changed = (await q(`UPDATE worker_principals SET status = 'off' WHERE status <> 'off' RETURNING org_id`)).rows.length;
  const now = (await q(`SELECT org_id, status FROM worker_principals ORDER BY org_id`)).rows as { org_id: string; status: string }[];
  const on = now.filter((x) => x.status !== "off").map((x) => x.org_id);
  if (on.length) throw new Error(`still on: ${on.join(", ")}`);
  return { shops: now.map((x) => x.org_id), changed };
}

const SERVICES: Service[] = ["sources", "actions", "approvals", "workers-ai", "ai-gateway"];
const refs = (orgId: string) => Object.fromEntries([...SERVICES, ...portalsOf(orgId).map((p) => p.signIn as Service), ...partnerKeysOf(orgId), ...buyerKeysOf(orgId)].map((s) => [s, keyName(orgId, s)]));

/** Both sandbox bakeries' principals (synthetic people). One address per company (my design call); the domain comes from the seed command. */
export function samplePrincipals(domain?: string): Principal[] {
  const make = (orgId: string, short: string, who: Principal["accountable"], others: string[]): Principal => ({
    orgId, id: `worker:${orgId}`, name: "Ledger Desk bookkeeping worker", accountable: who, address: domain ? `worker@${short}.${domain}` : null,
    recipients: [who.email, ...others], keyRefs: refs(orgId), limits: { ...STARTING_LIMITS }, status: "on",
  });
  return [
    make("sunrise-bakery", "sunrise", { userId: "u-nadia", name: "Nadia", email: "nadia@sunrise-bakery.example.com" }, ["imran@accounts.example.com"]),
    make("crescent-sweets", "crescent", { userId: "u-sana", name: "Sana", email: "sana@crescent-sweets.example.com" }, []),
    // Step 21: the pilot's company in the rehearsal. Invented people, named by what they do.
    make("indus-pilot", "indus", { userId: "u-indus-finance", name: "Finance director", email: "finance@indus-pilot.example.com" }, ["clerks@indus-pilot.example.com"]),
  ];
}
