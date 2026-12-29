// The first adapter: Pi Durable. It turns the port's five calls into Pi's own ways: a harness runs each model loop, and a
// durable task holds a run that sleeps. Everything that decides anything is outside this folder.
import { checkedResult, NotOnRecord, RunRequest, RunStopped, WakeCondition, type RunReport, type RuntimePort, type Work } from "../../contracts/runtime-port.ts";
import { answeredBy, type Answered, type Turn } from "../../models/turn.ts";
import { limitsOf, type Limits } from "../limits.ts";
import { createRunLog, whose } from "../run-log.ts";
import type { AgentEnd, Step } from "../step.ts";
import type { Hold } from "./hold.ts";
import { ask, close, open, type Asked, type Open, type Session } from "./loop.ts";

export const NAME = "pi-durable";
export type PiOptions = {
  /** Where runs sleep. Absent: this adapter can't put one to sleep, and says so. */
  hold?: Hold;
  /** Is it on the record what this run waits for? Asked before it sleeps. */
  onRecord?: (runId: string, until: WakeCondition) => Promise<boolean>;
  /** The store of the conversations that go on. Absent: every question starts fresh. */
  session?: Session;
  now?: () => number;
};

export function piDurable(o: PiOptions = {}) {
  const now = o.now ?? Date.now, log = createRunLog(now), running = new Map<string, Limits>(), sessions = new Map<string, Promise<Open>>();

  async function run<T>(given: RunRequest, work: Work<Step, T>, from?: "session" | "record"): Promise<RunReport<T>> {
    const r = RunRequest.parse(given), limits = limitsOf(r.budget), own = whose(r, NAME);
    if (r.manifest.adapter !== NAME) throw new Error(`this run is for ${r.manifest.adapter}, not ${NAME}`);
    const told = (a: Asked) => log.add(r.runId, { what: "asked", attributes: { ...own, "gen_ai.operation.name": "chat", "gen_ai.provider.name": a.provider, "gen_ai.request.model": a.model, "gen_ai.usage.input_tokens": a.tokensIn, "gen_ai.usage.output_tokens": a.tokensOut, "bricks.cost_usd": a.costUsd, ...(a.error ? { "error.type": a.error } : {}) } });
    // A turn of the model port: one question, no tools, and the port reads the last message whatever it says.
    const turn: Turn = async (models, model, said, options) => {
      limits.before(); // asked here, so that a run at its limit stops and isn't taken for a provider that is down
      const at = await open({ instructions: said.system, tools: [], models, model: { provider: model.provider, modelId: model.id } }, { limits: { ...limits, before: () => {} }, options, told });
      const end = await ask(at, said.user, crypto.randomUUID());
      await close(at);
      if (end.stoppedBy === "seconds") throw new RunStopped("seconds", `the run used its ${r.budget.seconds} seconds`);
      if (!at.last) throw new Error(end.error ?? "the runtime gave no answer");
      return at.last as Answered;
    };
    const step: Step = {
      used: limits.used,
      async agent(a) {
        const before = limits.used(), make = (session?: Session) => open(a, { limits, maxTurns: Math.max(1, limits.left().turns), told, ...(session ? { session } : {}) });
        let at: Open;
        if (a.session && o.session) {
          if (!sessions.has(a.session)) sessions.set(a.session, make(o.session));
          at = await sessions.get(a.session)!;
          Object.assign(at, { limits, told });
        } else at = await make();
        const end: Omit<AgentEnd, "used"> = await ask(at, a.input, a.requestId), u = limits.used();
        if (!a.session || !o.session) await close(at);
        const used = { turns: u.turns - before.turns, tokensIn: u.tokensIn - before.tokensIn, tokensOut: u.tokensOut - before.tokensOut, costUsd: u.costUsd - before.costUsd };
        // Pi doesn't stop a run on its cost, so an answer that went over doesn't count.
        return end.stoppedBy === "answered" && u.costUsd > r.budget.usd ? { ...end, stoppedBy: "cost", content: undefined, used } : { ...end, used };
      },
    };
    running.set(r.runId, limits);
    log.add(r.runId, { what: from ? "woken" : "started", ...(from ? { from } : {}), detail: r.event.kind, attributes: own });
    try {
      const done = await answeredBy(turn, () => work(step)), result = checkedResult(done.result);
      log.add(r.runId, { what: "ended", attributes: { ...own, "bricks.cost_usd": limits.used().costUsd, ...(result ? { "bricks.result.status": result.status } : {}) } });
      return { runId: r.runId, used: limits.used(), result, value: done.value, ...(from ? { from } : {}) };
    } catch (e) {
      log.add(r.runId, { what: "stopped", detail: e instanceof RunStopped ? e.by : e instanceof Error ? e.name : "error", attributes: { ...own, "bricks.cost_usd": limits.used().costUsd } });
      throw e;
    } finally {
      running.delete(r.runId);
    }
  }

  const port: RuntimePort<Step> = {
    name: NAME,
    capabilities: ["acts-between-model-calls", "uses-the-model-port", ...(o.hold ? (["resumes-the-same-run", "waits-for-days"] as const) : [])],
    start: (r, work) => run(r, work),
    async sleep(runId, until) {
      const w = WakeCondition.parse(until);
      if (!o.hold) throw new Error(`${NAME} has no store to sleep in here`);
      if (!(await o.onRecord?.(runId, w))) throw new NotOnRecord(`${runId} may not sleep: the record doesn't say what it waits for`);
      await o.hold.park(runId, w);
      log.add(runId, { what: "slept", detail: `${w.for.join(", ")} until ${w.until}`, attributes: { "bricks.case_id": w.task.id, "bricks.adapter": NAME } });
    },
    // Pi may have lost it (a new store, a deleted object). The caller built the request from the record, so it goes on either way.
    async wake(r, work) {
      const here = await o.hold?.wake(r.runId, r.event).catch(() => false);
      return run(r, work, here ? "session" : "record");
    },
    async cancel(runId, reason) {
      running.get(runId)?.cancel();
      await o.hold?.drop(runId);
      log.add(runId, { what: "cancelled", detail: reason.slice(0, 300), attributes: { "bricks.adapter": NAME } });
    },
    events: async (runId) => log.of(runId),
  };
  /** For the Durable Object that hosts a conversation: when Pi next has something to do, and the push to do it. */
  const host = {
    open: (a: Parameters<typeof open>[0] & { session: string }, limits: Limits) => {
      if (!sessions.has(a.session)) sessions.set(a.session, open(a, { limits, told: () => {}, ...(o.session ? { session: o.session } : {}) }));
      return sessions.get(a.session)!;
    },
    async each<T>(f: (at: Open) => T): Promise<T[]> { return Promise.all([...sessions.values()].map(async (s) => f(await s))); },
    async close() { for (const s of sessions.values()) await close(await s); sessions.clear(); },
  };
  return { ...port, host };
}
