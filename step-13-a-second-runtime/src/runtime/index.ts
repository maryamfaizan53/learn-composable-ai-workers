// The adapter a manifest names (step 12). One that can't do what the manifest needs is refused here, before anything runs.
import { unfit, type RuntimePort } from "../contracts/runtime-port.ts";
import type { RoleManifest } from "../contracts/role-manifest.ts";
import { claudeManagedAgents, type ManagedOptions } from "./claude-managed-agents/index.ts";
import { piDurable, type PiOptions } from "./pi-durable/index.ts";
import type { Step } from "./step.ts";

export type Host = PiOptions & ManagedOptions;
export const ADAPTERS: Record<string, (host: Host) => RuntimePort<Step>> = { "pi-durable": piDurable, "claude-managed-agents": claudeManagedAgents };
export function adapterFor(manifest: Pick<RoleManifest, "runtime">, host: Host = {}, adapters = ADAPTERS): RuntimePort<Step> {
  const make = adapters[manifest.runtime.adapter];
  if (!make) throw new Error(`no adapter is called ${manifest.runtime.adapter}`);
  const port = make(host), wrong = unfit(manifest.runtime, port);
  if (wrong.length) throw new Error(`this manifest can't run here: ${wrong.join("; ")}`);
  return port;
}
