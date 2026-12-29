// Which runtime and which worker version did the work (step 7), from the manifest. A person who presses a button used no runtime.
import type { MadeBy } from "../contracts/command.ts";
import { JOB, WORKER } from "../role/job.ts";

export const BY_WORKER: MadeBy = { runtime_adapter: JOB.manifest.runtime.adapter, worker_version: WORKER };
export const BY_PERSON: MadeBy = { runtime_adapter: "none", worker_version: WORKER };
