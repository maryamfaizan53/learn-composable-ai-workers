// The payment provider, behind one interface (step 19). The adapter below speaks to the stand-in of provider/. A bank or a real provider
// would be another adapter here, and nothing outside this file would change. Test mode only: a key that isn't a test key never leaves.
import { ProviderMove } from "../contracts/commerce.ts";

export type PayProvider = {
  /** The same key is the same payment, however often it is asked. Throws when nobody knows what happened. */
  pay(p: { key: string; amount_pkr: number; payee: string; reference: string }): Promise<ProviderMove | { refused: string }>;
  /** Takes a payment with the token that a buyer's own provider gave its agent for this. */
  charge(p: { key: string; amount_pkr: number; token: string; reference: string }): Promise<ProviderMove | { refused: string }>;
  find(key: string): Promise<ProviderMove | undefined>;
  list(from: string, to: string): Promise<ProviderMove[]>;
};
export const isTestKey = (k: string) => /^sk_test_[A-Za-z0-9]{24,}$/.test(k);

export function providerClient(o: { api: string; key: () => string; fetch?: typeof fetch; timeoutMs?: number }): PayProvider {
  const call = async (method: "GET" | "POST", path: string, body?: unknown, idem?: string): Promise<{ status: number; body: any }> => {
    const key = o.key();
    if (!isTestKey(key)) throw new Error("not a test key, so nothing is sent");
    const r = await (o.fetch ?? fetch)(new Request(new URL(path, o.api), { method, redirect: "manual", signal: AbortSignal.timeout(o.timeoutMs ?? 15_000), headers: { authorization: `Bearer ${key}`, ...(body ? { "content-type": "application/json" } : {}), ...(idem ? { "idempotency-key": idem } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }));
    if (r.status >= 500 || (r.status >= 300 && r.status < 400)) throw new Error(`the provider answered ${r.status}`);
    return { status: r.status, body: await r.json() };
  };
  const made = async (path: string, p: { key: string } & Record<string, unknown>) => {
    const { key, ...rest } = p, r = await call("POST", path, rest, key);
    if (r.status === 402 || r.status === 422) return { refused: String(r.body?.error ?? "refused").slice(0, 200) };
    if (r.status !== 200 && r.status !== 201) throw new Error(`the provider answered ${r.status}`);
    return ProviderMove.parse(r.body);
  };
  return {
    pay: (p) => made("/v1/payments", p),
    charge: (p) => made("/v1/charges", p),
    async find(key) { const r = await call("GET", `/v1/moves?key=${encodeURIComponent(key)}`); if (r.status === 404) return undefined; if (r.status !== 200) throw new Error(`the provider answered ${r.status}`); return ProviderMove.parse(r.body); },
    async list(from, to) { const r = await call("GET", `/v1/moves/all?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`); if (r.status !== 200) throw new Error(`the provider answered ${r.status}`); return ProviderMove.array().parse(r.body); },
  };
}
