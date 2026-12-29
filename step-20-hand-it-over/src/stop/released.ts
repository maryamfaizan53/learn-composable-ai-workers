// What a person let through after a stop (step 20). Each is taken in again by the same door, with the same checks as the first time;
// intake sees the person's yes and lets it by once. Nothing here decides anything.
import type { CommerceDeps } from "../commerce/deps.ts";
import { take } from "../commerce/arrive.ts";
import { ProviderEvent } from "../contracts/commerce.ts";
import { open } from "../intake/envelope.ts";
import { handleOne, type IntakeDeps } from "../intake/queue.ts";
import type { TenantDb } from "../records/db/types.ts";
import type { ResultStore } from "../results/store.ts";
import { heldAt, MAIN_WORKER, whyHalted } from "./switch.ts";

const waiting = async (db: TenantDb, org: string) => ((await whyHalted(db, org)) ? [] : heldAt(db, org, MAIN_WORKER, ["released"]));
export const releasedSlots = async (db: TenantDb, org: string) => (await waiting(db, org)).filter((h) => h.source === "schedule").map((h) => ({ duty: h.duty, tick: Date.parse(h.occurredAt) }));
export async function runReleased(d: IntakeDeps, money: CommerceDeps & { results: ResultStore }, db: TenantDb, org: string): Promise<number> {
  let n = 0;
  for (const h of (await waiting(db, org)).filter((x) => x.source !== "schedule")) {
    if (h.source === "provider") { if (money.book.has(org)) await take(money, org, ProviderEvent.parse(h.raw)); n++; continue; }
    const o = await open(h.raw, d.signingKey, d.isTenant);
    if (o.ok && o.envelope.tenant === org) { await handleOne(o.envelope, d); n++; }
  }
  return n;
}
