// The job this worker runs with, checked once as the Worker starts: a contract or manifest that doesn't hold stops it there.
import { checkManifest, budgetOf, RoleManifest } from "../contracts/role-manifest.ts";
import { RoleContract } from "../contracts/role-contract.ts";
import { REGISTERED } from "../results/registry.ts";
import { CONTRACT_DATA, MANIFEST_DATA } from "./role.generated.ts";

export type Job = { contract: RoleContract; manifest: RoleManifest; results: readonly string[] };
export function loadJob(contract: unknown, manifest: unknown): Job {
  const c = RoleContract.parse(contract), m = RoleManifest.parse(manifest), wrong = checkManifest(m, [c]);
  if (wrong.length) throw new Error(`the manifest doesn't fit its contract: ${wrong.join("; ")}`);
  return { contract: c, manifest: m, results: REGISTERED };
}
export const JOB: Job = loadJob(CONTRACT_DATA, MANIFEST_DATA);
export const WORKER = `${JOB.manifest.worker}@${JOB.manifest.version}`;
/** The same in a trace, without the "@": the redactor would take it for an email address. */
export const TRACE_NAME = WORKER.replace("@", "/");
export const runBudget = (duty: string) => budgetOf(JOB.manifest, duty);
/** Who may ask for or approve an action, from the contract. */
export const mayOf = (name: string) => JOB.contract.may.find((m) => m.name === name);
