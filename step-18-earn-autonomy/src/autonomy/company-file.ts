// The autonomy files (autonomy/*.yaml) and the roster (team/ROSTER.yaml), checked as the Worker starts. A rung above the contract's
// ceiling, a kind of action the contract doesn't know, or a duty that can't do it, stops the Worker there.
import { AutonomyFile, atLeast, lower, missing, rank, type Rung } from "../contracts/autonomy.ts";
import { Roster, type Team } from "../contracts/roster.ts";
import { JOB, type Job } from "../role/job.ts";
import { FILES as DATA } from "#autonomy-files";
import { ROSTER } from "./roster.generated.ts";

export type AutonomyBook = ReadonlyMap<string, AutonomyFile>;
export function loadAutonomy(data: readonly unknown[], job: Pick<Job, "contract" | "duties" | "manifest"> = JOB): AutonomyBook {
  const out = new Map<string, AutonomyFile>();
  for (const f of data.map((x) => AutonomyFile.parse(x))) {
    const wrong: string[] = [], mine = f.workers.filter((w) => w.worker === job.manifest.worker);
    if (out.has(f.company)) wrong.push("two files");
    if (mine.length > 1) wrong.push(`${job.manifest.worker} twice`);
    for (const d of mine.flatMap((w) => w.duties)) for (const e of d.types) {
      const t = job.contract.action_types.find((x) => x.name === e.type), duty = job.duties.find((x) => x.id === d.duty);
      if (!t || !duty?.may.some((n) => t.actions.includes(n))) { wrong.push(`${d.duty} does no ${e.type}`); continue; }
      if (rank(e.rung) > rank(t.ceiling)) wrong.push(`${e.type} is at ${e.rung}, and the contract stops at ${t.ceiling}`);
      if (e.evidence && e.rung !== "observe" && !e.carried) wrong.push(...missing(e.evidence, e.rung, f).map((m) => `${e.type}: ${m}`));
    }
    const types = mine.flatMap((w) => w.duties.flatMap((d) => d.types.map((e) => `${d.duty}/${e.type}`)));
    if (new Set(types).size !== types.length) wrong.push("one kind of action twice in a duty");
    if (wrong.length) throw new Error(`autonomy/${f.company}.yaml: ${wrong.join("; ")}`);
    out.set(f.company, f);
  }
  return out;
}
export const AUTONOMY: AutonomyBook = loadAutonomy(DATA);
export const TEAMS: ReadonlyMap<string, Team> = new Map(Roster.parse(ROSTER).companies.map((c) => [c.company, c]));
/** The most a kind of action may reach: the contract's ceiling, or less where this version's manifest says so. */
export function ceilingOf(type: string, job: Pick<Job, "contract" | "manifest"> = JOB): Rung {
  const t = job.contract.action_types.find((x) => x.name === type), m = job.manifest.rungs[type];
  return t && m ? lower(t.ceiling, m) : "observe";
}
export const reached = (r: Rung, type: string, job?: Pick<Job, "contract" | "manifest">): boolean => atLeast(r, ceilingOf(type, job));
