// Each company's computer file (computer/*.yaml, contract: src/contracts/computer.ts), checked as the Worker starts. The rest of
// the code sees one duty's part of one company's file. No part, no job: that computer never starts.
import { checkComputerFile, ComputerFile } from "../contracts/computer.ts";
import { DutyRegistry } from "../contracts/duty.ts";
import { JOB } from "../role/job.ts";
import { DUTIES_DATA } from "../role/role.generated.ts";
import { FILES as DATA } from "./files.generated.ts";
import { machineCost } from "./price.ts";
import { COMPUTER_RULES } from "./rules.ts";

/** An approved script, by name: a file in computer/jobs/, reviewed like any code and built into the image. */
export type Job = string;
/** What one duty's computer may do at one company. */
export type DutyComputer = {
  orgId: string; name: string; duty: string; image: string; jobs: Job[]; hosts: string[]; filesIn: string[]; filesOut: string[]; idleMinutes: number;
  limits: { job_seconds: number; run_minutes: number; output_bytes: number; usd: number }; supplierPortal: string | null;
};

export function loadComputerFiles(data: unknown[]): Map<string, ComputerFile> {
  const files = data.map((x) => ComputerFile.parse(x)), registry = DutyRegistry.parse(DUTIES_DATA);
  const wrong = files.flatMap((f) => checkComputerFile(f, JOB.contract, registry, { usd: machineCost, idle: COMPUTER_RULES.idle_minutes }));
  if (new Set(files.map((f) => f.company)).size !== files.length) wrong.push("two files for one company");
  if (wrong.length) throw new Error(`a computer file asks for more than its worker has: ${wrong.join("; ")}`);
  return new Map(files.map((f) => [f.company, f]));
}
const FILES = loadComputerFiles(DATA);

export function dutyComputer(f: ComputerFile | undefined, orgId: string, duty: string): DutyComputer {
  const d = f && Object.hasOwn(f.duties, duty) ? f.duties[duty] : undefined;
  if (!f || !d) return { orgId, name: f?.name ?? orgId, duty, image: "", jobs: [], hosts: [], filesIn: [], filesOut: [], idleMinutes: 1, limits: { job_seconds: 1, run_minutes: 1, output_bytes: 1, usd: 0 }, supplierPortal: null };
  return { orgId, name: f.name, duty, image: d.image.name, jobs: d.jobs, hosts: d.hosts, filesIn: d.files_in, filesOut: d.files_out, idleMinutes: d.idle_minutes, limits: d.limits, supplierPortal: d.supplier_portal };
}
export const computerFileOf = (orgId: string, duty: string): DutyComputer => dutyComputer(FILES.get(orgId), orgId, duty);

/** Is this one of the files the duty's computer may hold? */
export function namedIn(list: readonly string[], name: string): boolean {
  return list.some((p) => new RegExp(`^${p.replace(/\./g, "\\.").replace(/\*/g, "\\d+")}$`).test(name));
}
