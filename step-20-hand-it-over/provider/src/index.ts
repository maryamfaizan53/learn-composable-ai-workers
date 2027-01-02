// SIMULATION: the stand-in provider as a Worker of its own (deploy: npm run deploy:provider). Secret ACCOUNTS holds, as JSON, each test
// account's key, its hook secret and the worker's address: {"acct_test_sunrise":{"key":"sk_test_...","hook":"...","url":"https://.../hooks/pay/sunrise-bakery"}}.
// CONTROL_TOKEN is the operator's bearer for the rehearsals:
//   POST /mood with one word; POST /grant?account=&max_pkr= for a buyer's one-time token; POST /settle?account=&key=&state=
import { DurableObject } from "cloudflare:workers";
import { MOODS, serve, settle, sign, type Mood, type Move, type Provider } from "./engine.ts";

type Token = { account: string; max_pkr: number; used: string | null };
type Env = { LEDGER: DurableObjectNamespace<ProviderState>; ACCOUNTS: string; CONTROL_TOKEN: string; /** Only for the trial on the made-up day (free:check): how far this clock is ahead. */ AHEAD_MS?: string };
/** One object for the whole stand-in, so that two copies of one request are taken one after the other. */
export class ProviderState extends DurableObject<Env> {
  #provider(): Provider {
    const s = this.ctx.storage, accounts = JSON.parse(this.env.ACCOUNTS) as Provider["accounts"];
    return {
      accounts, now: () => Date.now() + (Number(this.env.AHEAD_MS) || 0),
      store: {
        moves: async (a) => [...(await s.list<Move>({ prefix: `move:${a}:` })).values()], put: async (a, m) => { await s.put(`move:${a}:${m.key}`, m); }, mood: async () => (await s.get<Mood>("mood")) ?? "settle",
        token: (t) => s.get<Token>(`token:${t}`), use: async (t, used) => { const x = await s.get<Token>(`token:${t}`); if (x) await s.put(`token:${t}`, { ...x, used }); },
      },
      send: async (a, e) => { const body = JSON.stringify(e), to = accounts[a]!; await s.put(`event:${e.id}`, { a, body }); this.ctx.waitUntil((async () => {
        for (const wait of [0, 2_000, 20_000]) { await new Promise((r) => setTimeout(r, wait)); const r = await fetch(to.url, { method: "POST", headers: { "content-type": "application/json", "provider-signature": await sign(to.hook, body, this.#provider().now()) }, body }).catch(() => undefined); if (r?.ok) return void (await s.delete(`event:${e.id}`)); }
      })()); },
    };
  }
  override fetch(req: Request): Promise<Response> { return this.ctx.blockConcurrencyWhile(() => this.#handle(req)); }
  async #handle(req: Request): Promise<Response> {
    const url = new URL(req.url), p = this.#provider(), q = (k: string) => url.searchParams.get(k) ?? "";
    if (url.pathname.startsWith("/v1/")) return serve(req, p);
    if (!this.env.CONTROL_TOKEN || this.env.CONTROL_TOKEN.length < 32 || req.headers.get("authorization") !== `Bearer ${this.env.CONTROL_TOKEN}` || req.method !== "POST") return new Response("unauthorized", { status: 401 });
    if (url.pathname === "/mood") { const m = (await req.text()).trim() as Mood; if (!MOODS.includes(m)) return new Response(`one of: ${MOODS.join(", ")}`, { status: 400 }); await this.ctx.storage.put("mood", m); return new Response(m); }
    if (url.pathname === "/grant") { const t = `dtok_test_${crypto.randomUUID().replaceAll("-", "")}`; if (!p.accounts[q("account")] || !(Number(q("max_pkr")) > 0)) return new Response("account and max_pkr", { status: 400 }); await this.ctx.storage.put(`token:${t}`, { account: q("account"), max_pkr: Number(q("max_pkr")), used: null }); return new Response(t); }
    if (url.pathname === "/settle") { const e = await settle(p, q("account"), q("key"), (q("state") || "paid") as "paid"); return Response.json(e ?? { error: "no such move" }); }
    return new Response("not found", { status: 404 });
  }
}
export default { fetch: (req: Request, env: Env) => env.LEDGER.get(env.LEDGER.idFromName("provider")).fetch(req as never) };
