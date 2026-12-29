// The autonomy bricks with their real connections. The worker's tick and the inbox build the same thing.
import type { AutonomyDeps } from "./deps.ts";
import { neonGate } from "../role/gate.ts";
import { inboxRoleOf } from "../inbox/wire.ts";

export const autonomyDeps = (o: Omit<AutonomyDeps, "gate"> & Partial<Pick<AutonomyDeps, "gate">>): AutonomyDeps => ({ ...o, gate: o.gate ?? neonGate({ db: o.db, duties: o.duties, now: o.now, roleOf: inboxRoleOf(o.db) }) });
