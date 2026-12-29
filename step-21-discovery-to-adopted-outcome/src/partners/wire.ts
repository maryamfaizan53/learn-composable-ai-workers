// Partners on a deployed Worker (step 17): the company's file, its keys from the vault, the A2A address and the queue behind it.
import type { Partner } from "../contracts/partner.ts";
import { keyName, vault } from "../identity/keys.ts";
import { principalRow } from "../identity/principals.ts";
import { deliverAfterQuietHours } from "../inbox/quiet-hours.ts";
import { ownerPolicy } from "../inbox/contacts.ts";
import { askedAgain, askedByPartner, type AskedDeps, type PartnerEvent } from "../intake/partner.ts";
import { pakistanDate } from "../money/index.ts";
import type { TenantDb } from "../records/db/types.ts";
import type { Records } from "../records/ssor/business.ts";
import { createNeonExchanges } from "../records/ssor/partners.ts";
import type { DutyStore } from "../duties/store.ts";
import { JOB } from "../role/job.ts";
import { partnerAgent } from "./a2a/client.ts";
import { serveA2A, type Caller } from "./a2a/serve.ts";
import { livePartners, partnerOf } from "./company-file.ts";
import { nameOf, type PartnerDeps } from "./deps.ts";

export type PartnerEnv = {
  TEST_SOURCES?: string; BETTER_AUTH_URL?: string;
  PARTNER_EVENTS?: { send(e: PartnerEvent): Promise<unknown> };
  TENANT_CLOCKS?: string;
  [k: string]: unknown;
};
export const isPartnerQueue = (name: string) => /-partner-events(-dlq)?$/.test(name);

const keyOf = (env: PartnerEnv) => (orgId: string, name: string): string => {
  const service = name as `partner-${string}`;
  return vault(env).key({ orgId, keyRefs: { [service]: keyName(orgId, service) } }, service).reveal();
};
export const partnerDeps = (env: PartnerEnv, d: Pick<PartnerDeps, "db" | "records" | "duties" | "now" | "trace">, f?: typeof fetch): PartnerDeps =>
  ({ ...d, record: createNeonExchanges(d.db), book: livePartners(env), agent: partnerAgent(f), key: keyOf(env), policyOf: (org) => ownerPolicy(d.db)(org) });

const digest = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const same = (a: Uint8Array, b: Uint8Array) => { let x = a.length ^ b.length; for (let i = 0; i < a.length; i++) x |= a[i]! ^ b[i]!; return x === 0; };
/** Whose key it is. Every key is compared, and a company whose worker is off, or that isn't served here, has none. */
export function callerBy(env: PartnerEnv, db: TenantDb, orgs: readonly string[]) {
  const key = keyOf(env), book = livePartners(env);
  return async (bearer: string): Promise<Caller | undefined> => {
    const given = await digest(bearer);
    let who: Caller | undefined, service = "";
    for (const orgId of orgs) for (const p of book.get(orgId) ?? []) {
      if (!p.asks) continue;
      let k: string;
      try { k = key(orgId, p.asks.key); } catch { continue; } // not in the vault: this partner can't ask yet
      if (k.length >= 32 && same(given, await digest(k))) { who = who ? undefined : { orgId, partner: p.id }; service = p.asks.key; if (!who) return undefined; } // one key for two partners is nobody's
    }
    const me = who && (await principalRow(db, who.orgId));
    // Step 20: a stopped worker still knows who asks, and answers with a clear no (src/partners/take.ts).
    return who && me?.status === "on" && me.keyRefs[service] ? who : undefined;
  };
}

export function askedDeps(env: PartnerEnv, d: { db: TenantDb; records: Records; duties: Pick<DutyStore, "get">; now(): string }): AskedDeps {
  const book = livePartners(env);
  return {
    record: createNeonExchanges(d.db), now: d.now, partnerOf: (o, id) => partnerOf(book, o, id), midnight: (now) => `${pakistanDate(now)}T00:00:00+05:00`,
    takes: async (o, id) => { const x = await d.duties.get(o, id); return x?.status === "active" && x.spec.events.includes("partner-message"); },
    publish: async (e) => { if (!env.PARTNER_EVENTS) throw new Error("the partner queue isn't configured"); await env.PARTNER_EVENTS.send(e); },
    tooMany: async (o, p: Partner) => {
      console.log(JSON.stringify({ at: "partner-question", tenant: o, partner: p.id, out: "over the day's cap" }));
      await d.records.addInboxEntry(o, { actionKey: `partner-cap:${p.id}:${pakistanDate(d.now())}`, taskId: null, revision: null, kind: "warning", deliverAt: deliverAfterQuietHours(d.now(), { from: "22:00", to: "07:00" }, false), text: `${nameOf(p)} has asked more than ${p.asks!.a_day} questions today, which is the most I take. I answer no more of them until tomorrow. If that is odd, please ask them through the contact you already had.` });
    },
  };
}
/** `cardKey` is a secret the Worker's own wiring reads: {"kid":"...","jwk":{a private P-256 key}}. It signs our own card, and nothing else.
 *  Undefined: not an A2A address, or this deployment has none (no public address, no key for the card, no queue). */
export async function partnerRoute(req: Request, env: PartnerEnv, d: { db: TenantDb; records: Records; duties: Pick<DutyStore, "get">; now(): string; orgs: readonly string[]; cardKey: string | undefined }): Promise<Response | undefined> {
  if (!env.BETTER_AUTH_URL || !d.cardKey || !env.PARTNER_EVENTS) return undefined;
  const a = askedDeps(env, d), cardKey = JSON.parse(d.cardKey) as { kid: string; jwk: Record<string, unknown> };
  return serveA2A(req, { url: new URL(env.BETTER_AUTH_URL).origin, cardKey, version: JOB.manifest.version, callerOf: callerBy(env, d.db, d.orgs), ask: (c, q) => askedByPartner(a, c, q), look: (c, id) => askedAgain(a, c, id) });
}
