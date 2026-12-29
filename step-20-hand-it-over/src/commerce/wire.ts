// Money on a deployed Worker (step 19): each company's file, its test keys from the vault, the provider's address and the checkout's.
import type { AutonomyDeps } from "../autonomy/deps.ts";
import { keyName, vault, type Service } from "../identity/keys.ts";
import { principalOf } from "../identity/principals.ts";
import { signer } from "../inbox/evidence.ts";
import type { IntakeLog } from "../intake/log.ts";
import type { TenantDb } from "../records/db/types.ts";
import { arrive } from "./arrive.ts";
import type { ResultStore } from "../results/store.ts";
import { LIST, PATH, serveCheckout } from "./acp.ts";
import type { Client } from "./checkout.ts";
import { liveCommerce, type CommerceBook } from "./company-file.ts";
import type { CommerceDeps } from "./deps.ts";
import { providerClient } from "./provider.ts";

export type CommerceEnv = { TEST_SOURCES?: string; [k: string]: unknown };
const keyOf = (env: CommerceEnv) => (orgId: string, service: Service): string => vault(env).key({ orgId, keyRefs: { [service]: keyName(orgId, service) } }, service).reveal();

export function commerceDeps(env: CommerceEnv, a: AutonomyDeps, roleOf: CommerceDeps["roleOf"], x: { log?: IntakeLog; fetch?: typeof fetch; book?: CommerceBook } = {}): CommerceDeps {
  const key = keyOf(env), book = x.book ?? liveCommerce(env);
  return {
    db: a.db, records: a.records, duties: a.duties, gate: a.gate, now: a.now, sources: a.sources, ...(a.trace ? { trace: a.trace } : {}), autonomy: a, book, roleOf, ...(x.log ? { log: x.log } : {}),
    provider: (org) => providerClient({ api: book.get(org)!.provider.api, key: () => key(org, "provider"), ...(x.fetch ? { fetch: x.fetch } : {}) }),
    signer: (org) => signer(key(org, "approvals")),
  };
}

const digest = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const same = (a: Uint8Array, b: Uint8Array) => { let x = a.length ^ b.length; for (let i = 0; i < a.length; i++) x |= a[i]! ^ b[i]!; return x === 0; };
/** Whose buying agent it is. Every key is compared; one key for two companies is nobody's; and the company's worker has to be on. */
export function clientBy(env: CommerceEnv, db: TenantDb, orgs: readonly string[], book: CommerceBook = liveCommerce(env)) {
  const key = keyOf(env);
  return async (bearer: string): Promise<Client | undefined> => {
    const given = await digest(bearer), found: (Client & { service: string })[] = [];
    for (const orgId of orgs) {
      const b = book.get(orgId)?.earns.buyer;
      if (!b) continue;
      let k: string;
      try { k = key(orgId, b.key as Service); } catch { continue; } // not in the vault: this agent can't buy yet
      if (k.length >= 32 && same(given, await digest(k))) found.push({ orgId, buyer: b.id, service: b.key });
    }
    const me = found.length === 1 ? await principalOf(db, found[0]!.orgId) : undefined;
    return me?.status === "on" && me.keyRefs[found[0]!.service] ? { orgId: found[0]!.orgId, buyer: found[0]!.buyer } : undefined;
  };
}

export const HOOKS = "/hooks/pay/";
export const isCommercePath = (p: string) => p.startsWith(HOOKS) || p === LIST || p === PATH || p.startsWith(`${PATH}/`);
/** The provider's signed events, and Ledger Desk's checkout. Neither has a person behind it, and neither is ever one. */
export async function commerceRoute(req: Request, env: CommerceEnv, d: CommerceDeps & { results: ResultStore }, orgs: readonly string[]): Promise<Response> {
  const url = new URL(req.url);
  if (!url.pathname.startsWith(HOOKS)) return serveCheckout(req, d, clientBy(env, d.db, orgs, d.book));
  const org = url.pathname.slice(HOOKS.length), refused = new Response("not a signed event of this company", { status: 401 });
  if (req.method !== "POST" || !orgs.includes(org) || !d.book.has(org)) return refused;
  let secret: string | undefined;
  try { secret = keyOf(env)(org, "provider-hook"); } catch { return refused; }
  const r = await arrive(d, org, secret, req.headers.get("provider-signature"), await req.text());
  return new Response(r.say, { status: r.status });
}
