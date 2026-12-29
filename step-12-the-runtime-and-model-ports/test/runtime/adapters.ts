// The adapters every conformance case runs on. A new adapter is added here and nowhere else.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { RuntimePort, WakeCondition } from "../../src/contracts/runtime-port.ts";
import { piDurable } from "../../src/runtime/pi-durable/index.ts";
import { fileStorage, openHold } from "../../src/runtime/pi-durable/storage.ts";
import type { Step } from "../../src/runtime/step.ts";

export type Host = { onRecord?: (runId: string, until: WakeCondition) => Promise<boolean>; now?: () => number };
/** `asleep`: the runs its store still holds. `close`: the process ends. A new one on the same `file` is the restart; on another, the loss. */
export type Opened = { port: RuntimePort<Step>; asleep(): Promise<string[]>; idle(): boolean; close(): Promise<void> };
export const newFile = () => join(mkdtempSync(join(tmpdir(), "run-")), "runs.sqlite");
export const ADAPTERS: { name: string; open(file: string, h?: Host): Promise<Opened> }[] = [
  {
    name: "pi-durable",
    async open(file, h = {}) {
      const hold = await openHold({ storage: await fileStorage(file), setTimer: (() => () => {}) as never, ...(h.now ? { now: h.now } : {}) });
      return { port: piDurable({ hold, ...h }), asleep: () => hold.asleep(), idle: () => !hold.next().active, close: () => hold.close() };
    },
  },
];
export const settled = () => new Promise((r) => setTimeout(r, 40));
