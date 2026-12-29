// The second adapter: Claude Managed Agents, the runtime from the other world. Anthropic holds the loop; everything that decides
// anything is outside this folder, as for the first adapter. It keeps nothing between two wakes: each one starts again from the
// record, and says so.
import { checkedResult, NotOnRecord, RunRequest, RunStopped, WakeCondition, type RunReport, type RuntimePort, type Work } from "../../contracts/runtime-port.ts";
import { catalogEntry } from "../../models/catalog.ts";
import { MAX_OUTPUT_TOKENS, mostUsd } from "../../models/port.ts";
import { answeredBy, type Answered, type Turn } from "../../models/turn.ts";
import { limitsOf, type Limits } from "../limits.ts";
import { createRunLog, whose } from "../run-log.ts";
import type { AgentEnd, Step } from "../step.ts";
import { cents, converse, type Managed, type Said } from "./session.ts";

export const NAME = "claude-managed-agents", PROVIDER = "anthropic";
export type ManagedOptions = { managed?: Managed; onRecord?: (runId: string, until: WakeCondition) => Promise<boolean>; now?: () => number };
/** Where this deployment's agent is: `agent_...@version` and `env_...`, both from the lock file of `ant apply`. Neither is a secret. */
export function managedIn(env: { MANAGED_AGENT?: string; MANAGED_ENVIRONMENT?: string }): Managed | undefined {
  const m = /^(agent_\w+)@(\d+)$/.exec(env.MANAGED_AGENT ?? "");
  return m && env.MANAGED_ENVIRONMENT ? { agent: { id: m[1]!, version: Number(m[2]) }, environment: env.MANAGED_ENVIRONMENT } : undefined;
}
type Given = { tools: Said["tools"] };

export function claudeManagedAgents(o: ManagedOptions = {}): RuntimePort<Step> {
  const log = createRunLog(o.now ?? Date.now), running = new Map<string, { limits: Limits; stop: AbortController }>();

  async function run<T>(given: RunRequest, work: Work<Step, T>, from?: "record"): Promise<RunReport<T>> {
    const r = RunRequest.parse(given), limits = limitsOf(r.budget), own = whose(r, NAME), stop = new AbortController();
    if (r.manifest.adapter !== NAME) throw new Error(`this run is for ${r.manifest.adapter}, not ${NAME}`);
    let stopped: RunStopped | undefined;
    // What the port gets instead of an address: one session, as one request. The port has asked the policy, taken the key, reserved
    // the money and written the log before this is called, and closes all four with what it says.
    const session = async function* (model: any, said: any, options: any): AsyncGenerator<any, void> {
      const token = /^Bearer (.+)$/.exec(options.headers?.Authorization ?? "")?.[1], price = catalogEntry(PROVIDER, model.id)?.price_usd_per_mtok, given = options.session as Given | undefined;
      const base = { role: "assistant", api: NAME, provider: PROVIDER, model: model.id, timestamp: Date.now() };
      const fail = (error: string) => ({ type: "error", reason: "error", error: { ...base, content: [], usage: usageOf([]), stopReason: "error", errorMessage: error } });
      if (!o.managed) return yield fail(`${NAME} has no agent and environment here (platform/, ant apply)`);
      if (!token || !price) return yield fail(token ? `no price for ${model.id}` : "no key for Claude");
      const last = said.messages.at(-1)?.content, input = typeof last === "string" ? last : (last ?? []).map((c: any) => c.text ?? "").join("");
      const end = await converse({ managed: o.managed, apiKey: token, model: model.id, price, capUsd: options.capUsd, limits, signal: options.signal ? AbortSignal.any([options.signal, stop.signal]) : stop.signal,
        said: { system: said.systemPrompt, input, tools: given?.tools ?? [], ...(options.schemaText ? { schema: JSON.parse(options.schemaText) } : {}) } });
      for (const q of end.requests) log.add(r.runId, { what: "asked", attributes: { ...own, "gen_ai.operation.name": "chat", "gen_ai.provider.name": PROVIDER, "gen_ai.request.model": model.id, "gen_ai.usage.input_tokens": q.tokensIn, "gen_ai.usage.output_tokens": q.tokensOut, "bricks.cost_usd": q.costUsd, ...(q.error ? { "error.type": q.error } : {}) } });
      const usage = usageOf(end.requests);
      if (end.how === "answered") return yield { type: "done", reason: "stop", message: { ...base, content: [{ type: "text", text: end.text }], usage, stopReason: "stop" } };
      if (end.how === "stopped") stopped = end.stop;
      yield { type: "error", reason: "error", error: { ...base, content: [], usage, stopReason: "error", errorMessage: end.how === "stopped" ? `the run stopped: ${end.stop.message}` : end.error } };
    };
    const room = (usd: number) => cents(Math.min(Math.ceil(usd * 100) / 100, limits.left().usd)) / 100;
    /** Asks through the port's registry. A model of another maker is an answer the port knows what to do with, not a fault. */
    const ask = async (models: any, model: any, system: string, user: string, options: Record<string, unknown>): Promise<Answered> => {
      if (model?.provider !== PROVIDER) return { role: "assistant", api: NAME, provider: model?.provider, model: model?.id, content: [], usage: usageOf([]), stopReason: "error", errorMessage: `${NAME} runs Claude only`, timestamp: Date.now() } as unknown as Answered;
      limits.before();
      stopped = undefined;
      const said = await models.complete(model, { systemPrompt: system, messages: [{ role: "user", content: user, timestamp: Date.now() }] }, options);
      if (stopped) throw stopped;
      return said;
    };
    const turn: Turn = (models, model, said, options) => ask(models, model, said.system, said.user, { ...options, capUsd: model.provider === PROVIDER ? room(mostUsd(catalogEntry(PROVIDER, model.id), { maxTokens: MAX_OUTPUT_TOKENS }, said, options as { schemaText?: string })) : 0 });
    const step: Step = {
      used: limits.used,
      async agent(a) {
        const before = limits.used(), model = (a.models as any).getModel(a.model.provider, a.model.modelId);
        let end: Omit<AgentEnd, "used">;
        try {
          const said = await ask(a.models, model ?? { provider: a.model.provider, id: a.model.modelId }, a.instructions, a.input, { capUsd: room(limits.left().usd), session: { tools: a.tools } satisfies Given });
          end = said.stopReason === "error" ? { stoppedBy: "error", content: undefined, error: said.errorMessage ?? "error" } : { stoppedBy: "answered", content: said.content };
        } catch (e) {
          end = e instanceof RunStopped && e.by !== "cancelled" ? { stoppedBy: e.by === "usd" ? "cost" : e.by, content: undefined, error: e.message } : { stoppedBy: "error", content: undefined, error: e instanceof Error ? e.message : String(e) };
        }
        const u = limits.used(), used = { turns: u.turns - before.turns, tokensIn: u.tokensIn - before.tokensIn, tokensOut: u.tokensOut - before.tokensOut, costUsd: u.costUsd - before.costUsd };
        // The cap can be passed by one request, and an answer that went over doesn't count.
        return end.stoppedBy === "answered" && u.costUsd > r.budget.usd ? { stoppedBy: "cost", content: undefined, used } : { ...end, used };
      },
    };
    running.set(r.runId, { limits, stop });
    log.add(r.runId, { what: from ? "woken" : "started", ...(from ? { from } : {}), detail: r.event.kind, attributes: own });
    try {
      const done = await answeredBy(turn, () => work(step), { provider: PROVIDER, stream: session }), result = checkedResult(done.result);
      log.add(r.runId, { what: "ended", attributes: { ...own, "bricks.cost_usd": limits.used().costUsd, ...(result ? { "bricks.result.status": result.status } : {}) } });
      return { runId: r.runId, used: limits.used(), result, value: done.value, ...(from ? { from } : {}) };
    } catch (e) {
      log.add(r.runId, { what: "stopped", detail: e instanceof RunStopped ? e.by : e instanceof Error ? e.name : "error", attributes: { ...own, "bricks.cost_usd": limits.used().costUsd } });
      throw e;
    } finally {
      running.delete(r.runId);
    }
  }

  return {
    name: NAME,
    // Not `acts-between-model-calls`: between two rounds of tools we are asked, but the loop is Anthropic's, and may ask the model
    // again by itself after an error. Not `uses-the-model-port`: a session goes through the port, and what it asks inside doesn't.
    // Not `resumes-the-same-run`: a session could be kept, and then its history would be too, in someone else's store.
    capabilities: ["waits-for-days"],
    start: (r, work) => run(r, work),
    // There is nothing to put to sleep: no session is open. What it waits for is on the record, and the company's own Cron reads it.
    async sleep(runId, until) {
      const w = WakeCondition.parse(until);
      if (!(await o.onRecord?.(runId, w))) throw new NotOnRecord(`${runId} may not sleep: the record doesn't say what it waits for`);
      log.add(runId, { what: "slept", detail: `${w.for.join(", ")} until ${w.until}`, attributes: { "bricks.case_id": w.task.id, "bricks.adapter": NAME } });
    },
    wake: (r, work) => run(r, work, "record"),
    async cancel(runId, reason) {
      const at = running.get(runId);
      at?.limits.cancel();
      at?.stop.abort(new RunStopped("cancelled", "the run was cancelled"));
      log.add(runId, { what: "cancelled", detail: reason.slice(0, 300), attributes: { "bricks.adapter": NAME } });
    },
    events: async (runId) => log.of(runId),
  };
}

function usageOf(requests: { tokensIn: number; tokensOut: number; costUsd: number }[]) {
  const sum = (k: "tokensIn" | "tokensOut" | "costUsd") => requests.reduce((s, x) => s + x[k], 0), input = sum("tokensIn"), output = sum("tokensOut");
  return { input, output, cacheRead: 0, cacheWrite: 0, totalTokens: input + output, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: sum("costUsd") } };
}
