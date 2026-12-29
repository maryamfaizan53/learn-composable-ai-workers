// Step 14: may a company run where the manifest puts it? Read when the manifest is built, so a line that can't work never ships.
import { keptFrom, type ModelPolicy } from "../contracts/model-policy.ts";
import { runtimeOf, type RoleManifest } from "../contracts/role-manifest.ts";
import { CARRIES, policyFor } from "../models/class-policy.ts";
import { ADAPTERS } from "./index.ts";
import { PROVIDER, NAME } from "./claude-managed-agents/index.ts";

/** A runtime that runs one maker's models only. */
export const RUNS_ONLY: Readonly<Record<string, string>> = { [NAME]: PROVIDER };
/** The model work of a duty's run and of the brief. What isn't named here (a chat's words) goes through the port on its own. */
export const DUTY_WORK = ["watch-bills", "classify-events", "morning-brief"];

/** Every company that is moved, and what keeps it from going there. Empty: each may go. */
export function wrongMoves(m: Pick<RoleManifest, "runtime" | "other_runtimes" | "companies">, policies?: readonly ModelPolicy[]): string[] {
  return Object.keys(m.companies).flatMap((org) => {
    const { adapter } = runtimeOf(m, org), only = RUNS_ONLY[adapter];
    if (!ADAPTERS[adapter]) return [`${org}: no adapter is called ${adapter}`];
    if (!only) return [];
    const kept = new Set(DUTY_WORK.flatMap((d) => keptFrom(policyFor(org, policies), CARRIES[d]!, only)));
    return kept.size ? [`${org} can't run on ${adapter}: its model policy keeps ${[...kept].join(", ")} from ${only}`] : [];
  });
}
