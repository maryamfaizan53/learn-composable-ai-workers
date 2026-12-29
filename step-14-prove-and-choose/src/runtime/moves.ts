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

/** Moves one company by one line of the manifest's text, or takes its line away. Every other line stays as it was. */
export function moveLine(text: string, org: string, adapter: string | null): string {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(org)) throw new Error("that isn't a company's id");
  const lines = text.split("\n").filter((l) => !l.startsWith(`  ${org}: `)), at = lines.indexOf("companies:");
  if (at < 0) throw new Error("this manifest has no companies");
  if (adapter) lines.splice(at + 1, 0, `  ${org}: ${adapter}`);
  return lines.join("\n");
}
