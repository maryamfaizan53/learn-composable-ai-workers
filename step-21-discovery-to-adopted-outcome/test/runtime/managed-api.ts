// A stand-in for the Claude Managed Agents API: sessions, their events and their end, in memory, spoken to by the real SDK over a
// fake fetch. Written from the docs read on 29 December 2026. It proves our side of the conversation, and nothing about Anthropic's.
type Json = Record<string, any>;
/** What the "model" is shown, and what it says. A text is given through the final tool when there is one and the text is JSON. */
export type Shown = { model: string; system: string; input: string; tools: { name: string; description: string; input_schema: Json }[]; results: { name: string; text: string; error: boolean }[] };
export type Says = { text: string } | { calls: { name: string; input: Json }[] } | { error: string } | { refusal: string } | { hang: true };
export type Brain = (x: Shown) => Says | Promise<Says>;
type Session = { id: string; body: Json; status: "running" | "idle" | "terminated"; events: Json[]; waiting: Map<string, string>; results: Shown["results"]; spent: number; seconds: number };

export function managedApi(o: { brain?: Brain; usage?: { input: number; output: number }; seconds?: number } = {}) {
  const at = { brain: o.brain ?? (() => ({ text: '{"ok":true}' })) as Brain, usage: o.usage ?? { input: 100, output: 20 }, seconds: o.seconds ?? 0, /** Answers the next requests with this status. */ down: 0, status: 529 };
  const sessions = new Map<string, Session>(), shown: Shown[] = [], created: Json[] = [], keys = new Set<string>(), /** What left for Anthropic to open a session, with the key it carried. */ left: { key: string; body: string }[] = [], deleted: string[] = [];
  let n = 0;
  const id = (p: string) => `${p}_${String(++n).padStart(6, "0")}`;
  const add = (s: Session, type: string, rest: Json = {}) => { const e = { id: id("sevt"), type, processed_at: "2027-03-03T03:00:00Z", ...rest }; s.events.push(e); return e; };
  const idle = (s: Session, stop: Json, details: Json | null = null) => { s.status = "idle"; add(s, "session.status_idle", { stop_reason: stop, stop_details: details }); };
  const alive = (s: Session) => s.status === "running" && sessions.has(s.id);

  async function turn(s: Session): Promise<void> {
    s.status = "running";
    add(s, "session.status_running");
    const cap = Number(s.body.budget?.max_list_cost?.amount ?? Infinity) / 100;
    if (s.spent >= cap) return idle(s, { type: "budget_reached" });
    const a = s.body.agent, x: Shown = { model: a.model, system: a.system, input: s.body.initial_events[0].content[0].text, tools: a.tools, results: [...s.results] };
    shown.push(x);
    add(s, "span.model_request_start");
    const said = await Promise.resolve().then(() => at.brain(x)).catch((e): Says => ({ error: e instanceof Error ? e.message : String(e) }));
    if (!alive(s) || "hang" in said) return;
    s.seconds += at.seconds;
    const bad = "error" in said;
    add(s, "span.model_request_end", { is_error: bad, model_usage: { input_tokens: bad ? 0 : at.usage.input, output_tokens: bad ? 0 : at.usage.output, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } });
    if (!bad) s.spent += (at.usage.input * 4 + at.usage.output * 20) / 1e6;
    if ("error" in said) { add(s, "session.error", { error: { type: "model_request_failed_error", message: said.error } }); return idle(s, { type: "retries_exhausted" }); }
    if ("refusal" in said) return idle(s, { type: "refusal" }, { type: "refusal", category: said.refusal, explanation: null });
    let calls = "calls" in said ? said.calls : [];
    if ("text" in said) {
      const final = a.tools.find((t: Json) => t.name === "submit_result");
      try { const v = JSON.parse(said.text); if (final && v && typeof v === "object") calls = [{ name: "submit_result", input: final.input_schema.properties?.result && final.input_schema.required?.length === 1 && !("result" in v) ? { result: v } : v }]; } catch { /* it wrote words */ }
      if (!calls.length) { add(s, "agent.message", { content: [{ type: "text", text: said.text }] }); return idle(s, { type: "end_turn" }); }
    }
    for (const c of calls) s.waiting.set(add(s, "agent.custom_tool_use", { name: c.name, input: c.input, evaluated_permission: "allow" }).id, c.name);
    idle(s, { type: "requires_action", event_ids: [...s.waiting.keys()] });
  }

  const reply = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { "content-type": "application/json" } });
  const wrong = (status: number, message: string) => reply({ type: "error", error: { type: status === 404 ? "not_found_error" : "invalid_request_error", message } }, status);
  const fetcher = (async (url: string | URL | Request, init: RequestInit = {}) => {
    const u = new URL(String(url instanceof Request ? url.url : url)), h = new Headers(init.headers), body = init.body ? (JSON.parse(String(init.body)) as Json) : {};
    if (init.signal?.aborted) throw new DOMException("aborted", "AbortError");
    keys.add((h.get("authorization") ?? "").replace("Bearer ", ""));
    if (!h.get("anthropic-beta")?.includes("managed-agents-2026-04-01")) return wrong(404, "no beta header");
    if (at.down > 0) { at.down--; return reply({ type: "error", error: { type: "overloaded_error", message: "overloaded" } }, at.status); }
    const [, , , sid, sub] = u.pathname.split("/");
    if (!sid && init.method === "POST") {
      if (!/^[1-9]\d*$/.test(body.budget?.max_list_cost?.amount ?? "1")) return wrong(400, "amount: a whole number of cents");
      for (const t of body.agent.tools) if (t.type !== "custom" || t.input_schema?.type !== "object" || /^(mcp__|ant__)/.test(t.name)) return wrong(400, `tools: ${t.name}`);
      const s: Session = { id: id("sesn"), body, status: "running", events: [], waiting: new Map(), results: [], spent: 0, seconds: 0 };
      sessions.set(s.id, s);
      created.push(body);
      left.push({ key: h.get("authorization") ?? "", body: JSON.stringify(body) });
      void turn(s);
      return reply({ type: "session", id: s.id, status: "running", usage: {} });
    }
    const s = sessions.get(sid!);
    if (!s) return wrong(404, "no such session");
    if (sub === "events" && init.method === "POST") {
      for (const e of body.events as Json[]) {
        if (e.type === "user.interrupt") { if (s.status === "running" || s.waiting.size) { s.waiting.clear(); idle(s, { type: "end_turn" }); } continue; }
        if (e.type !== "user.custom_tool_result" || !s.waiting.has(e.custom_tool_use_id)) return wrong(400, "nothing waits for this");
        s.results.push({ name: s.waiting.get(e.custom_tool_use_id)!, text: e.content[0].text, error: !!e.is_error });
        s.waiting.delete(e.custom_tool_use_id);
        add(s, e.type, e);
      }
      if (body.events.some((e: Json) => e.type === "user.custom_tool_result") && !s.waiting.size) void turn(s);
      return reply({ data: [] });
    }
    if (sub === "events") return reply({ data: structuredClone(s.events), next_page: null });
    if (init.method === "DELETE") {
      if (s.status === "running") return wrong(400, "cannot delete while running");
      sessions.delete(s.id);
      deleted.push(s.id);
      return reply({ id: s.id, type: "session_deleted" });
    }
    return reply({ type: "session", id: s.id, status: s.status, usage: { active_seconds: s.seconds } });
  }) as typeof fetch;
  return { at, fetch: fetcher, /** One line for each request the model got. */ shown, created, left, sessions, deleted, keys, managed: { agent: { id: "agent_test", version: 3 }, environment: "env_test", fetch: fetcher, pollMs: 2 } };
}
export type ManagedApi = ReturnType<typeof managedApi>;
