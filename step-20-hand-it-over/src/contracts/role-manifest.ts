// The role manifest, schema version 7 (step 18 added `rungs`, step 16 added `handoffs`, step 14 added a runtime for each company; step 4; step 5 added `output`, step 8 moved the duties to a registry, step 12 added what it needs of a runtime): how one version of the worker is put together. It can only narrow the Role
// Contract it names: checkManifest refuses one that asks for more.
import { z } from "zod";
import { ActionType, rank, Rung } from "./autonomy.ts";
import type { DutyRegistry } from "./duty.ts";
import { MEMORY_SETS } from "./memory.ts";
import { Capability } from "./runtime-port.ts";
import { Name, Version, type RoleContract } from "./role-contract.ts";

export const ROLE_MANIFEST_SCHEMA = 7;
const Budget = z.strictObject({ turns: z.number().int().min(1).max(50), seconds: z.number().int().min(1).max(3600), usd: z.number().min(0).max(5), runs_per_day: z.number().int().min(1).max(10_000) });

export const RoleManifest = z.strictObject({
  /** 5 is still read: a worker that hands nothing over and takes nothing. */
  schema: z.union([z.literal(5), z.literal(6), z.literal(ROLE_MANIFEST_SCHEMA)]),
  worker: Name,
  version: Version,
  contract: z.strictObject({ id: Name, version: Version }),
  /** Step 5: the schema of what every run ends in, by name and version. */
  output: z.strictObject({ schema: Name, version: z.number().int().positive() }),
  /** Step 8: which registry says what this version's duties may do at most (duties/, contracts/duty.ts). */
  duties: z.strictObject({ registry: Name, version: Version }),
  skills: z.array(z.strictObject({ name: Name, version: z.string().min(1), served: z.boolean() })),
  servers: z.array(z.strictObject({ name: Name, tools: z.array(Name).min(1) })),
  /** Step 10: the released memory set a run may read (contracts/memory.ts). Null: it remembers nothing. */
  memory: z.strictObject({ set: z.string().nullable() }),
  /** Step 12: each company has a policy of its own in this folder, by class of data. */
  model_policy: z.literal("model-policies"),
  /** Of one run. A duty may have less, or more time. */
  budget: Budget,
  /** Step 12: which adapter runs it, and what that adapter must be able to do. One that can't is refused before a run starts. */
  runtime: z.strictObject({ adapter: Name, needs: z.array(Capability) }),
  /** Step 14: the other runtimes it is proved on, and the companies that run there. A company that isn't named runs on `runtime`. */
  other_runtimes: z.record(Name, z.strictObject({ needs: z.array(Capability) })).default({}),
  /** Step 16: what it may hand to which worker, what it takes, and how often one task may go on before a person has it. */
  handoffs: z.strictObject({ gives: z.record(z.string(), Name), takes: z.array(z.string()), hop_limit: z.number().int().min(1).max(10), answer_within_minutes: z.number().int().min(1).max(10_080) }).nullable().default(null),
  /** Step 18: the highest rung this version may use for each kind of action. The ledger can only make it lower. */
  rungs: z.record(ActionType, Rung).default({}),
  companies: z.record(z.string().regex(/^[a-z0-9][a-z0-9-]*$/), Name).nullish().transform((x) => x ?? {}),
});
export type RoleManifest = z.infer<typeof RoleManifest>;

/** Which runtime one company's runs go to, and what they need of it. The company comes from its verified envelope. */
export function runtimeOf(m: Pick<RoleManifest, "runtime" | "other_runtimes" | "companies">, orgId: string): RoleManifest["runtime"] {
  const named = Object.hasOwn(m.companies, orgId) ? m.companies[orgId]! : m.runtime.adapter;
  if (named === m.runtime.adapter) return m.runtime;
  if (!Object.hasOwn(m.other_runtimes, named)) throw new Error(`${orgId} is on ${named}, and this manifest doesn't know that runtime`);
  return { adapter: named, needs: m.other_runtimes[named]!.needs };
}

/** Everything wrong between a manifest and its contract, in words. Empty means the worker may start. */
export function checkManifest(m: RoleManifest, contracts: RoleContract[], registry: DutyRegistry): string[] {
  const c = contracts.find((x) => x.id === m.contract.id && x.version === m.contract.version);
  if (!c) return [`no contract is called ${m.contract.id}@${m.contract.version}`];
  const wrong: string[] = [], may = new Map(c.may.map((x) => [x.name, x])), processes = new Map(c.processes.map((x) => [x.name, x]));
  for (const [org, name] of Object.entries(m.companies)) if (name !== m.runtime.adapter && !Object.hasOwn(m.other_runtimes, name)) wrong.push(`${org} is on ${name}, which isn't one of this manifest's runtimes`);
  if (registry.id !== m.duties.registry || registry.version !== m.duties.version) wrong.push(`the manifest names the duties ${m.duties.registry}@${m.duties.version}, not ${registry.id}@${registry.version}`);
  if (m.memory.set !== null && !(MEMORY_SETS as readonly string[]).includes(m.memory.set)) wrong.push(`no memory set is called ${m.memory.set}`);
  if (new Set(registry.duties.map((d) => d.id)).size !== registry.duties.length) wrong.push("the same duty twice");
  for (const d of registry.duties) {
    for (const n of d.may) if (!may.get(n)?.asked_by.includes("duty")) wrong.push(`the duty ${d.id} asks for ${n}, which the contract doesn't give a duty`);
    for (const p of d.processes) if (!processes.get(p)?.started_by.includes("duty")) wrong.push(`the duty ${d.id} starts ${p}, which the contract doesn't let a duty start`);
  }
  if (m.handoffs && Object.keys(m.handoffs.gives).length && !may.has("hand-off")) wrong.push("it hands work over, which the contract doesn't name");
  for (const t of c.action_types) {
    const r = m.rungs[t.name];
    if (!r) wrong.push(`the manifest gives no rung for ${t.name}`);
    else if (rank(r) > rank(t.ceiling)) wrong.push(`${t.name} may go up to ${t.ceiling} by contract, and the manifest says ${r}`);
  }
  for (const t of Object.keys(m.rungs)) if (!c.action_types.some((x) => x.name === t)) wrong.push(`the contract has no kind of action called ${t}`);
  if (m.schema < 7 && Object.keys(m.rungs).length) wrong.push("rungs need schema 7");
  if (m.schema === 5 && m.handoffs) wrong.push("handoffs need schema 6");
  for (const s of m.servers) for (const t of s.tools) if (!may.has(t)) wrong.push(`the server ${s.name} gives ${t}, which isn't in the contract`);
  return wrong;
}
export const budgetOf = (m: RoleManifest, r: DutyRegistry, duty: string) => ({ ...m.budget, ...r.duties.find((d) => d.id === duty)?.budget });
