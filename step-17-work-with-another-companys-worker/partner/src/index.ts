// SIMULATION: the stand-in partner as a Worker of its own (deploy: cf deploy --mode partner). Secrets: PARTNER_CARD_KEY (its private
// card key, as {"kid","jwk"}), CUSTOMER_KEYS (a JSON list of the keys its customers show) and CONTROL_TOKEN, which sets its mood:
//   POST /mood with the token as the bearer and one word, such as confirm.
import { DurableObject } from "cloudflare:workers";
import { MOODS, serve, type Kept, type Mood } from "./agent.ts";

type Env = { PARTNER: DurableObjectNamespace<PartnerState>; PARTNER_CARD_KEY: string; CUSTOMER_KEYS: string; CONTROL_TOKEN: string };
export class PartnerState extends DurableObject<Env> {
  async all(): Promise<Kept[]> { return [...(await this.ctx.storage.list<Kept>({ prefix: "task:" })).values()]; }
  async put(t: Kept): Promise<void> { await this.ctx.storage.put(`task:${t.id}`, t); }
  async mood(): Promise<Mood> { return (await this.ctx.storage.get<Mood>("mood")) ?? "agree"; }
  async set(m: Mood): Promise<void> { await this.ctx.storage.put("mood", m); }
}
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const s = env.PARTNER.get(env.PARTNER.idFromName("metro-flour")), url = new URL(req.url);
    if (url.pathname === "/mood" && req.method === "POST") {
      const token = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "", m = (await req.text()).trim() as Mood;
      if (!env.CONTROL_TOKEN || env.CONTROL_TOKEN.length < 32 || token !== env.CONTROL_TOKEN) return new Response("unauthorized", { status: 401 });
      if (!MOODS.includes(m)) return new Response(`one of: ${MOODS.join(", ")}`, { status: 400 });
      await s.set(m);
      return new Response(m);
    }
    return serve({ url: url.origin, cardKey: JSON.parse(env.PARTNER_CARD_KEY), keys: JSON.parse(env.CUSTOMER_KEYS), store: { all: async () => (await s.all()) as Kept[], put: async (t) => { await s.put(t); }, mood: async () => (await s.mood()) as Mood } }, req);
  },
};
