// How a run sleeps on Pi Durable: a task asleep on a signal, with a time it wakes at the latest. No process is held. Pi tells the
// host through `onWake` when it next has something to do, so a Durable Object sets its alarm and sleeps too. Which run sleeps in
// which task is kept in a document of the same store, written in the same commit.
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { createRegistry, defineDoc, defineExtension, defineSignal, defineTask, Harness, type TaskId } from "@earendil-works/pi-durable";
import { noModels } from "../../models/no-models.ts";
import { obj, str } from "@earendil-works/pi-schema";
import type { WakeCondition, WakeEvent } from "../../contracts/runtime-port.ts";
import type { Storage, Wake } from "./loop.ts";

export interface Hold {
  park(runId: string, until: WakeCondition): Promise<void>;
  /** True: it was asleep here, and this event woke it. False: this store has no such run, or it was woken before. */
  wake(runId: string, by: Pick<WakeEvent, "id" | "kind">): Promise<boolean>;
  drop(runId: string): Promise<boolean>;
}

const Woken = defineSignal({ name: "ledger.wake", version: 1, schema: obj({ id: str(), kind: str() }) }), KEY = "wake";
type Input = { runId: string; until: number };
export const RunWait = defineTask<Input, { phase: "wait" } | { phase: "woken" }, { by: string }>({
  name: "ledger.run-wait",
  version: 1,
  initial: () => ({ phase: "wait" }),
  phases: {
    wait: (task, runtime, context) => runtime.commit(() => ({ status: "sleeping", signals: [Woken.key(KEY)], until: task.input.until, checkpoint: { phase: "woken" } }), context),
    woken: async (_task, runtime, context) => {
      const s = await runtime.readSignal(Woken, KEY, context);
      await runtime.commit(() => ({ status: "terminal", outcome: { status: "completed", result: { by: s?.kind === "value" ? s.value.id : "time" } } }), context);
    },
  },
  abort: (_task, runtime, context) => runtime.commit(() => ({ status: "terminal", outcome: { status: "aborted" } }), context),
});
const Parked = defineDoc<{ runs: Record<string, string> }>({ kind: "ledger.parked", version: 1, scope: "conversation", history: "latest", fork: "initial", initial: () => ({ runs: {} }), checkpointWhen: () => true });

/** `now` and `setTimer` let a test run a clock of its own. */
export async function openHold(o: { storage: Storage; onWake?(w: Wake): void; now?: () => number; setTimer?: NonNullable<Parameters<typeof Harness.open>[1]["setTimer"]> }): Promise<Hold & { alarm(): void; next(): Wake; asleep(): Promise<string[]>; close(): Promise<void> }> {
  const context = BACKGROUND_CONTEXT, registry = createRegistry();
  registry.install(defineExtension({ name: "ledger-run-wait", tasks: [RunWait] }));
  const harness = await Harness.open(o.storage, { models: noModels(), registry, ...(o.onWake ? { onWake: o.onWake } : {}), ...(o.now ? { now: o.now } : {}), ...(o.setTimer ? { setTimer: o.setTimer } : {}) }, context);
  const root = await harness.root(context);
  const find = async (runId: string) => (await harness.snapshot(Parked, root.id, context))?.runs[runId] as unknown as TaskId | undefined;
  const forget = (runId: string) => root.commit(async (tx) => { delete (await tx.doc(Parked, root.id)).runs[runId]; }, context);
  const hold: Hold = {
    async park(runId, until) {
      const old = await find(runId);
      if (old) await harness.abortTask(old, context);
      await root.commit(async (tx) => {
        const doc = await tx.doc(Parked, root.id), id = tx.createTask(RunWait, { runId, until: Date.parse(until.until) }, { ownership: { kind: "conversation" }, background: true });
        doc.runs[runId] = String(await id);
      }, context);
      harness.resume(); // the task runs its first phase and sleeps
    },
    async wake(runId, by) {
      const id = await find(runId);
      if (!id) return false;
      const r = await harness.signal(id, Woken, KEY, { id: by.id, kind: by.kind }, context);
      await forget(runId);
      // `closed`: its time came first. The run was here all the same, and this wake is the one that goes on with it.
      return ["delivered", "closed"].includes((r as { kind?: string }).kind ?? String(r));
    },
    async drop(runId) {
      const id = await find(runId);
      if (!id) return false;
      await harness.abortTask(id, context);
      await forget(runId);
      return true;
    },
  };
  return { ...hold, alarm: () => harness.resume(), next: () => harness.wake(), asleep: async () => Object.keys((await harness.snapshot(Parked, root.id, context))?.runs ?? {}), close: () => harness.close(context) };
}
