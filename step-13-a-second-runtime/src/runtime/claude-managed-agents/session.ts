// One session of Claude Managed Agents, from its first event to its deletion. Anthropic runs the loop; we give it our
// instructions, our tools and a cap, and answer each tool call here. The session has no built-in tool, no MCP server, no memory
// store and no network, so the only thing it can do is ask us. Async tools stay off: the work must stop while we decide.
// We read the list of events rather than the stream: it can be read again from the start, so a lost connection loses nothing.
import Anthropic from "@anthropic-ai/sdk";
import { RunStopped } from "../../contracts/runtime-port.ts";
import { textOf } from "../../results/parse.ts";
import type { LocalTool } from "../../tools/in-process.ts";
import { parametersOf } from "../../tools/parameters.ts";
import type { Limits } from "../limits.ts";

export type Managed = {
  /** From claude-lock.json, which `ant apply` writes for the files in platform/. The version is pinned. */
  agent: { id: string; version: number };
  environment: string;
  /** Tests only: the API itself, and how long to wait between two looks. */
  fetch?: typeof fetch;
  pollMs?: number;
};
/** What a million tokens cost, and an hour of a running session. Cached tokens are counted at the full price, so never too low. */
export type Price = { input: number; output: number };
export const USD_PER_RUNNING_HOUR = 0.08;
export const ANSWER = "submit_result";

export type Said = { system: string; input: string; tools: readonly LocalTool[]; /** The shape the answer must have. */ schema?: Record<string, unknown> };
export type Request = { tokensIn: number; tokensOut: number; costUsd: number; error?: string };
export type Ended = { how: "answered"; text: string; requests: Request[] } | { how: "stopped"; stop: RunStopped; requests: Request[] } | { how: "failed"; error: string; requests: Request[] };

/** The final tool takes an object, so a schema of any other shape travels inside one. */
export function answerTool(schema: Record<string, unknown>) {
  const { $schema: _, $defs, ...s } = schema, inside = s.type !== "object";
  const input = inside ? { type: "object" as const, properties: { result: s }, required: ["result"], ...($defs ? { $defs } : {}) } : { ...s, type: "object" as const, ...($defs ? { $defs } : {}) };
  return { tool: { type: "custom" as const, name: ANSWER, description: "Gives the result of this work, once, in the shape asked for. Nothing else you write is read.", input_schema: input as never }, read: (x: Record<string, unknown>) => JSON.stringify(inside ? x.result : x) };
}

export async function converse(o: { managed: Managed; apiKey: string; model: string; price: Price; said: Said; capUsd: number; limits: Limits; signal: AbortSignal }): Promise<Ended> {
  // A create that is sent twice is two sessions, so nothing is retried here: the port decides what is asked again.
  const api = new Anthropic({ apiKey: o.apiKey, authToken: null, maxRetries: 0, timeout: 30_000, ...(o.managed.fetch ? { fetch: o.managed.fetch } : {}) }).beta.sessions;
  const { said, limits } = o, answer = said.schema ? answerTool(said.schema) : undefined, tools = new Map(said.tools.map((t) => [t.name, t])), requests: Request[] = [];
  const over = () => {
    if (o.signal.aborted) throw o.signal.reason instanceof RunStopped ? o.signal.reason : new Error(`timeout: ${(o.signal.reason as Error)?.message ?? "aborted"}`);
    if (limits.left().ms <= 0) throw new RunStopped("seconds", "the run used its seconds");
  };
  const session = await api.create({
    agent: {
      type: "agent_with_overrides", id: o.managed.agent.id, version: o.managed.agent.version, model: o.model,
      system: answer ? `${said.system}\n\nGive your answer by calling ${ANSWER} once.` : said.system,
      tools: [...said.tools.map((t) => ({ type: "custom" as const, name: t.name, description: t.description, input_schema: parametersOf(t) as never })), ...(answer ? [answer.tool] : [])],
      mcp_servers: [], skills: [],
    },
    environment_id: o.managed.environment,
    budget: { type: "limit", max_list_cost: { amount: String(cents(o.capUsd)), currency: "USD" } },
    initial_events: [{ type: "user.message", content: [{ type: "text", text: said.input }] }],
  }, { signal: o.signal });

  const answered = new Set<string>(), seen = new Set<string>();
  let ended = false, misses = 0, trouble = "";
  const follow = async (): Promise<Ended> => {
    for (;;) {
      over();
      const calls = new Map<string, { id: string; name: string; input: Record<string, unknown> }>();
      let last: { type: string; stop?: { type: string; event_ids?: string[] }; why?: string } | undefined, text = "";
      try {
        for await (const e of api.events.list(session.id, { order: "asc", limit: 1000 })) {
          if (e.type === "agent.custom_tool_use") calls.set(e.id, e);
          if (e.type === "agent.message") text = textOf(e.content);
          if (e.type === "session.error" && !seen.has(e.id)) trouble = `${e.error.type}: ${e.error.message}`.slice(0, 300);
          if (e.type === "session.status_idle") last = { type: "idle", stop: e.stop_reason, ...(e.stop_details?.category ? { why: e.stop_details.category } : {}) };
          if (e.type === "session.status_running" || e.type === "session.status_terminated") last = { type: e.type.slice("session.status_".length) };
          if (e.type === "span.model_request_end" && !seen.has(e.id)) {
            const u = e.model_usage, tokensIn = u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens, r: Request = { tokensIn, tokensOut: u.output_tokens, costUsd: (tokensIn * o.price.input + u.cache_creation_input_tokens * o.price.input * 0.25 + u.output_tokens * o.price.output) / 1e6, ...(e.is_error ? { error: "model-error" } : {}) };
            requests.push(r);
            limits.after(r);
          }
          seen.add(e.id);
        }
        misses = 0;
      } catch (e) {
        over();
        if (!(e instanceof Anthropic.APIError) || (e.status !== undefined && e.status < 500 && e.status !== 429) || ++misses > 3) throw e;
      }
      const given = answer && [...calls.values()].find((c) => c.name === ANSWER);
      if (given) return { how: "answered", text: answer!.read(given.input), requests }; // it has what we need: no other request is paid for
      if (last?.type === "terminated") { ended = true; return { how: "failed", error: `the session ended by itself${trouble && `: ${trouble}`}`, requests }; }
      const stop = last?.stop;
      if (stop?.type === "end_turn") return { how: "answered", text, requests };
      if (stop?.type === "refusal") return { how: "failed", error: `refusal: ${last!.why ?? "the model declined"}`, requests };
      if (stop?.type === "budget_reached") return { how: "stopped", stop: new RunStopped("usd", `the session reached its cap of $${(cents(o.capUsd) / 100).toFixed(2)}`), requests };
      if (stop && stop.type !== "requires_action") return { how: "failed", error: `${stop.type}${trouble && `: ${trouble}`}`, requests };
      const waiting = (stop?.event_ids ?? []).filter((id) => !answered.has(id)).flatMap((id) => calls.get(id) ?? []);
      if (waiting.length) {
        limits.before(); // the model isn't asked again until these are answered, so here the run may still say no
        const results = [];
        for (const c of waiting) {
          over();
          results.push({ type: "user.custom_tool_result" as const, custom_tool_use_id: c.id, ...(await runTool(tools.get(c.name), c)) });
          answered.add(c.id);
        }
        await api.events.send(session.id, { events: results }, { signal: o.signal });
      } else await pause(Math.min(o.managed.pollMs ?? 700, Math.max(1, limits.left().ms)), o.signal);
    }
  };
  let end: Ended;
  try {
    end = await follow();
  } catch (e) {
    end = e instanceof RunStopped ? { how: "stopped", stop: e, requests } : { how: "failed", error: e instanceof Error ? e.message : String(e), requests };
  }
  const ran = await leave(api, session.id, ended || end.how === "answered");
  if (ran > 0) {
    const costUsd = (ran / 3600) * USD_PER_RUNNING_HOUR;
    limits.after({ tokensIn: 0, tokensOut: 0, costUsd });
    const r = requests.at(-1);
    if (r) r.costUsd += costUsd; else requests.push({ tokensIn: 0, tokensOut: 0, costUsd });
  }
  return end;
}

/** The budget is a whole number of cents, and a session can go over it by the one request that crosses it. */
export const cents = (usd: number) => Math.max(1, Math.floor(usd * 100 + 1e-9));
const pause = (ms: number, signal: AbortSignal) => new Promise<void>((ok) => { const t = setTimeout(done, ms); function done() { clearTimeout(t); signal.removeEventListener("abort", done); ok(); } signal.addEventListener("abort", done); });

/** The arguments are checked by the tool itself, and every action asks `authorize`, on this runtime as on any other. */
async function runTool(t: LocalTool | undefined, c: { id: string; name: string; input: Record<string, unknown> }) {
  const say = (text: string, wrong?: boolean) => ({ content: [{ type: "text" as const, text }], ...(wrong ? { is_error: true } : {}) });
  if (!t) return say(`there is no tool called ${c.name}`, true);
  try {
    // The call's own ID is the key: the same call read twice is one proposal.
    const a = await t.execute(t.stableKey ? { ...c.input, [t.stableKey]: `p:${c.id}` } : c.input);
    return say(a.text, a.isError);
  } catch (e) {
    return say(e instanceof Error ? e.message : "the tool failed", true);
  }
}

/**
 * Nothing of the company's stays at Anthropic: the session is stopped if it still runs, and deleted with its history. Returns the
 * seconds it ran, which are billed. A session that can't be deleted is named in the log, by its ID alone, so that a person can delete it (RUN-IT.md).
 */
async function leave(api: Anthropic["beta"]["sessions"], id: string, quiet: boolean): Promise<number> {
  let ran = 0;
  try {
    if (!quiet) await api.events.send(id, { events: [{ type: "user.interrupt" }] }).catch(() => {});
    for (let i = 0; i < 10; i++) {
      const s = await api.retrieve(id);
      ran = s.usage.active_seconds ?? 0;
      if (s.status === "idle" || s.status === "terminated") break;
      await new Promise((r) => setTimeout(r, 200));
    }
    await api.delete(id);
  } catch (e) {
    console.log(JSON.stringify({ at: "managed-session", left: id, error: e instanceof Error ? e.name : "error" }));
  }
  return ran;
}
