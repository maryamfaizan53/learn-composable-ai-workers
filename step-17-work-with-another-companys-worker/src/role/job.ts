// The job this worker runs with, checked once as the Worker starts: a contract or manifest that doesn't hold stops it there.
// Which worker it is, is chosen when it is built (step 15): "#role" in package.json names one generated file for each worker. A
// deployed Worker holds one job and has never heard of the other.
import { checkManifest, budgetOf, RoleManifest } from "../contracts/role-manifest.ts";
import { RoleContract } from "../contracts/role-contract.ts";
import { REGISTERED } from "../results/registry.ts";
import { DutyRegistry } from "../contracts/duty.ts";
import { CONTRACT_DATA, DUTIES_DATA, MANIFEST_DATA } from "#role";

export type Job = { contract: RoleContract; manifest: RoleManifest; duties: DutyRegistry["duties"]; results: readonly string[] };
export function loadJob(contract: unknown, manifest: unknown, registry: unknown): Job {
  const c = RoleContract.parse(contract), m = RoleManifest.parse(manifest), r = DutyRegistry.parse(registry), wrong = checkManifest(m, [c], r);
  if (wrong.length) throw new Error(`the manifest doesn't fit its contract: ${wrong.join("; ")}`);
  return { contract: c, manifest: m, duties: r.duties, results: REGISTERED };
}
export const JOB: Job = loadJob(CONTRACT_DATA, MANIFEST_DATA, DUTIES_DATA);
export const WORKER = `${JOB.manifest.worker}@${JOB.manifest.version}`;
/** The same in a trace, without the "@": the redactor would take it for an email address. */
export const TRACE_NAME = WORKER.replace("@", "/");
export const runBudget = (duty: string) => budgetOf(JOB.manifest, DutyRegistry.parse(DUTIES_DATA), duty);
/** Who may ask for or approve an action, from the contract. */
export const mayOf = (name: string) => JOB.contract.may.find((m) => m.name === name);
