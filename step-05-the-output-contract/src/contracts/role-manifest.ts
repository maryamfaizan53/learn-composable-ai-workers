// The role manifest, schema version 2 (step 4; step 5 added `output`): how one version of the worker is put together. It can only narrow the Role
// Contract it names: checkManifest refuses one that asks for more.
import { z } from "zod";
import { Name, Version, type RoleContract } from "./role-contract.ts";

export const ROLE_MANIFEST_SCHEMA = 2;
const Budget = z.strictObject({ turns: z.number().int().min(1).max(50), seconds: z.number().int().min(1).max(3600), usd: z.number().min(0).max(5), runs_per_day: z.number().int().min(1).max(10_000) });

export const RoleManifest = z.strictObject({
  schema: z.literal(ROLE_MANIFEST_SCHEMA),
  worker: Name,
  version: Version,
  contract: z.strictObject({ id: Name, version: Version }),
  /** Step 5: the schema of what every run ends in, by name and version. */
  output: z.strictObject({ schema: Name, version: z.number().int().positive() }),
  /** Part II's duties, listed for now. Step 8 makes them a registry. */
  duties: z.array(z.strictObject({ id: Name, may: z.array(Name), processes: z.array(Name), budget: Budget.partial().optional() })).min(1),
  skills: z.array(z.strictObject({ name: Name, version: z.string().min(1), served: z.boolean() })),
  servers: z.array(z.strictObject({ name: Name, tools: z.array(Name).min(1) })),
  /** Step 10. */
  memory: z.strictObject({ set: z.string().nullable() }),
  /** Step 8. Until then the company's provider policy and the qualified routes decide, as in Part II. */
  model_policy: z.string().nullable(),
  /** Of one run. A duty may have less, or more time. */
  budget: Budget,
  runtime: z.strictObject({ adapter: Name }),
});
export type RoleManifest = z.infer<typeof RoleManifest>;

/** Everything wrong between a manifest and its contract, in words. Empty means the worker may start. */
export function checkManifest(m: RoleManifest, contracts: RoleContract[]): string[] {
  const c = contracts.find((x) => x.id === m.contract.id && x.version === m.contract.version);
  if (!c) return [`no contract is called ${m.contract.id}@${m.contract.version}`];
  const wrong: string[] = [], may = new Map(c.may.map((x) => [x.name, x])), processes = new Map(c.processes.map((x) => [x.name, x]));
  if (new Set(m.duties.map((d) => d.id)).size !== m.duties.length) wrong.push("the same duty twice");
  for (const d of m.duties) {
    for (const n of d.may) if (!may.get(n)?.asked_by.includes("duty")) wrong.push(`the duty ${d.id} asks for ${n}, which the contract doesn't give a duty`);
    for (const p of d.processes) if (!processes.get(p)?.started_by.includes("duty")) wrong.push(`the duty ${d.id} starts ${p}, which the contract doesn't let a duty start`);
  }
  for (const s of m.servers) for (const t of s.tools) if (!may.has(t)) wrong.push(`the server ${s.name} gives ${t}, which isn't in the contract`);
  return wrong;
}
export const budgetOf = (m: RoleManifest, duty: string) => ({ ...m.budget, ...m.duties.find((d) => d.id === duty)?.budget });
