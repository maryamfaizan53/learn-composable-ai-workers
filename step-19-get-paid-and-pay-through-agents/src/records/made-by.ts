// Which runtime and which worker version did the work (step 7). A person who presses a button used no runtime. Since step 14 a
// company may run on another runtime than the rest, so inside a run the run itself says which; outside one it is the manifest's own.
import { AsyncLocalStorage } from "node:async_hooks";
import type { MadeBy } from "../contracts/command.ts";
import { JOB, WORKER } from "../role/job.ts";

const running = new AsyncLocalStorage<string>();
/** Everything written while `work` lasts says that this runtime did it. */
export const madeOn = <T>(adapter: string, work: () => Promise<T>): Promise<T> => running.run(adapter, work);
export const BY_WORKER: MadeBy = { get runtime_adapter() { return running.getStore() ?? JOB.manifest.runtime.adapter; }, worker_version: WORKER };
export const BY_PERSON: MadeBy = { runtime_adapter: "none", worker_version: WORKER };
