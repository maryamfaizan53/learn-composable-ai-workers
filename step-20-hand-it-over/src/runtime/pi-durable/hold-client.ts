// How the worker reaches the object where a company's runs sleep. The company is read from the run's own ID.
import type { WakeCondition, WakeEvent } from "../../contracts/runtime-port.ts";
import type { Hold } from "./hold.ts";

type Stub = { park(company: string, runId: string, until: WakeCondition): Promise<void>; wake(company: string, runId: string, by: Pick<WakeEvent, "id" | "kind">): Promise<boolean>; drop(company: string, runId: string): Promise<boolean> };
export type HoldNamespace = { get(id: any): Stub; idFromName(name: string): any };
export function holdIn(ns: HoldNamespace): Hold {
  const of = (runId: string) => { const company = runId.slice(0, runId.indexOf("/")); return { company, at: ns.get(ns.idFromName(company)) }; };
  return {
    park: (runId, until) => { const x = of(runId); return x.at.park(x.company, runId, until); },
    wake: (runId, by) => { const x = of(runId); return x.at.wake(x.company, runId, { id: by.id, kind: by.kind }); },
    drop: (runId) => { const x = of(runId); return x.at.drop(x.company, runId); },
  };
}
