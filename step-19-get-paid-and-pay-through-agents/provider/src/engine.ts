// SIMULATION: a stand-in for a payment provider in test mode (step 19). It holds no money and knows no bank. It shares no code with the
// worker in src/, so its records are a second opinion. Its `mood` says how it behaves, so the bad days can be rehearsed.
export const MOODS = ["settle", "lose-answer", "silent", "refuse", "fail", "hold"] as const;
//   settle: takes it and sends the signed event. lose-answer: takes it, and the answer never arrives. silent: nothing arrives, nothing
//   is taken. refuse: says no. fail: takes it, and the bank fails it. hold: takes it, and sends no event yet.
export type Mood = (typeof MOODS)[number];
export type Move = { id: string; key: string; direction: "out" | "in"; state: "pending" | "paid" | "failed" | "refunded"; amount_pkr: number; reference: string; payee: string | null; at: string };
export type Event = { id: string; type: string; account: string; at: string; move: Move };
export type Store = { moves(account: string): Promise<Move[]>; put(account: string, m: Move): Promise<void>; mood(): Promise<Mood>; /** The amount a token was made for, and whether it was used. */ token(t: string): Promise<{ account: string; max_pkr: number; used: string | null } | undefined>; use(t: string, key: string): Promise<void> };
export type Provider = { store: Store; accounts: Record<string, { key: string; hook: string; url: string }>; now(): number; send(account: string, e: Event): Promise<void> };

const id = (p: string) => `${p}_test_${crypto.randomUUID().replaceAll("-", "")}`;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const enc = new TextEncoder();
export async function sign(secret: string, body: string, at: number): Promise<string> {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), t = Math.floor(at / 1000);
  return `t=${t},v1=${[...new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(`${t}.${body}`)))].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}
export const eventFor = (account: string, m: Move, now: number): Event => ({ id: id("evt").replaceAll("-", ""), type: m.state === "failed" ? "payment.failed" : m.state === "refunded" ? "payment.refunded" : m.direction === "in" ? "payment.received" : "payment.paid", account, at: new Date(now).toISOString(), move: m });
/** The bank has decided: the move is settled and its event goes out. */
export async function settle(p: Provider, account: string, key: string, state: "paid" | "failed" | "refunded" = "paid"): Promise<Event | undefined> {
  const m = (await p.store.moves(account)).find((x) => x.key === key);
  if (!m) return undefined;
  const done = { ...m, state }, e = eventFor(account, done, p.now());
  await p.store.put(account, done);
  await p.send(account, e);
  return e;
}

export async function serve(req: Request, p: Provider): Promise<Response> {
  const url = new URL(req.url), bearer = /^Bearer (\S+)$/.exec(req.headers.get("authorization") ?? "")?.[1], account = Object.keys(p.accounts).find((a) => bearer && p.accounts[a]!.key === bearer);
  if (!account || !bearer!.startsWith("sk_test_")) return json(401, { error: "no such test key" });
  const all = await p.store.moves(account);
  if (req.method === "GET" && url.pathname === "/v1/moves") { const m = all.find((x) => x.key === url.searchParams.get("key")); return m ? json(200, m) : json(404, { error: "no such move" }); }
  if (req.method === "GET" && url.pathname === "/v1/moves/all") { const [a, b] = [Date.parse(url.searchParams.get("from") ?? ""), Date.parse(url.searchParams.get("to") ?? "")]; return json(200, all.filter((x) => Date.parse(x.at) >= a && Date.parse(x.at) <= b)); }
  const out = url.pathname === "/v1/payments";
  if (req.method !== "POST" || (!out && url.pathname !== "/v1/charges")) return json(404, { error: "not found" });
  const key = req.headers.get("idempotency-key") ?? "", b = (await req.json().catch(() => ({}))) as { amount_pkr?: number; payee?: string; token?: string; reference?: string };
  if (!key || !Number.isInteger(b.amount_pkr) || b.amount_pkr! <= 0 || (out && !/^payee_test_/.test(b.payee ?? ""))) return json(422, { error: "incomplete" });
  const before = all.find((x) => x.key === key);
  if (before) return json(200, before); // the same key is the same payment
  const mood = await p.store.mood();
  if (mood === "silent") return json(503, { error: "try later" });
  if (mood === "refuse") return json(402, { error: "declined" });
  if (!out) {
    const t = await p.store.token(b.token ?? "");
    if (!t || t.account !== account || (t.used && t.used !== key) || t.max_pkr < b.amount_pkr!) return json(402, { error: "declined" });
    await p.store.use(b.token!, key);
  }
  const m: Move = { id: id("mv"), key, direction: out ? "out" : "in", state: "pending", amount_pkr: b.amount_pkr!, reference: String(b.reference ?? "").slice(0, 80), payee: out ? b.payee! : null, at: new Date(p.now()).toISOString() };
  await p.store.put(account, m);
  if (mood !== "hold") await settle(p, account, key, mood === "fail" ? "failed" : "paid");
  return mood === "lose-answer" ? json(504, { error: "gateway timeout" }) : json(201, m);
}
export function memoryStore(): Store & { set(m: Mood): void; grant(account: string, max_pkr: number): string } {
  const moves = new Map<string, Move[]>(), tokens = new Map<string, { account: string; max_pkr: number; used: string | null }>();
  let mood: Mood = "settle";
  return {
    moves: async (a) => structuredClone(moves.get(a) ?? []),
    put: async (a, m) => { const l = moves.get(a) ?? moves.set(a, []).get(a)!, i = l.findIndex((x) => x.key === m.key); if (i < 0) l.push(m); else l[i] = m; },
    mood: async () => mood, set: (m) => { mood = m; },
    token: async (t) => tokens.get(t), use: async (t, k) => { tokens.get(t)!.used = k; },
    grant: (account, max_pkr) => { const t = `dtok_test_${crypto.randomUUID().replaceAll("-", "")}`; tokens.set(t, { account, max_pkr, used: null }); return t; },
  };
}
