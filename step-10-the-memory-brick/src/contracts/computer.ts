// The computer contract, version 1 (step 9). For one company and each duty: the image, the approved jobs, the hosts, the files
// that go in and come out, the idle limit, and the most one run may take and cost. It names no runtime.
import { z } from "zod";
import { Company, Host } from "./browser.ts";
import type { DutyRegistry } from "./duty.ts";
import type { RoleContract } from "./role-contract.ts";

export const COMPUTER_VERSION = 1;
const Id = z.string().regex(/^[a-z0-9-]{3,48}$/);
/** A file of the working folder by name. "*" stands for a number: supplier-*.pdf. */
const FilePattern = z.string().regex(/^(in|out)\/[a-z0-9][a-z0-9*-]{0,60}\.(csv|json|xlsx|txt|pdf)$/, "a file under in/ or out/");

export const ComputerFile = z.strictObject({
  version: z.literal(COMPUTER_VERSION),
  company: Company,
  /** As the workbook names it. */
  name: z.string().min(2),
  duties: z.record(Id, z.strictObject({
    /** The image's name in cloudflare.config.ts, and the exact base it is built on (computer/Dockerfile). */
    image: z.strictObject({ name: Id, base: z.string().regex(/^[a-z0-9./_-]+:[a-zA-Z0-9._-]+@sha256:[0-9a-f]{64}$/, "an image pinned by its digest") }),
    /** Approved scripts by name. */
    jobs: z.array(Id).min(1),
    /** False: the model never writes code that runs. My design call; the schema has no other value. */
    model_may_write_code: z.literal(false),
    /** Hosts it may reach. None by default. */
    hosts: z.array(Host),
    files_in: z.array(FilePattern).min(1),
    files_out: z.array(FilePattern).min(1),
    idle_minutes: z.number().int().min(1).max(60),
    limits: z.strictObject({
      job_seconds: z.number().int().min(1).max(300),
      run_minutes: z.number().int().min(1).max(30),
      output_bytes: z.number().int().min(1).max(5_000_000),
      /** One run and the idle wait after it, at list price. */
      usd: z.number().positive().max(1),
    }),
    /** Whose statement goes into the close: a portal of the same company's browser file. */
    supplier_portal: Id.nullable(),
  }).superRefine((d, ctx) => {
    for (const f of d.files_in) if (!f.startsWith("in/")) ctx.addIssue({ code: "custom", path: ["files_in"], message: `${f} isn't an input` });
    for (const f of d.files_out) if (!f.startsWith("out/")) ctx.addIssue({ code: "custom", path: ["files_out"], message: `${f} isn't an output` });
  })),
});
export type ComputerFile = z.infer<typeof ComputerFile>;

/** `usd` is what a machine costs for that long, and `idle` the longest a machine may wait: both are the worker's own. */
export function checkComputerFile(f: ComputerFile, contract: RoleContract, registry: DutyRegistry, d: { usd(ms: number): number; idle: number }): string[] {
  const wrong: string[] = [];
  for (const [duty, x] of Object.entries(f.duties)) {
    const known = registry.duties.find((r) => r.id === duty);
    if (!known) { wrong.push(`${f.company}: ${duty} isn't a duty of this worker`); continue; }
    if (!known.may.includes("run_job")) wrong.push(`${f.company}: ${duty} may not run a job`);
    for (const j of x.jobs) if (!contract.jobs.some((k) => k.name === j)) wrong.push(`${f.company}: ${j} isn't an approved script in the Role Contract`);
    // No duty needs a host yet. The first one that does also needs an entrypoint of this Worker that adds its key.
    if (x.hosts.length) wrong.push(`${f.company}: ${duty} lists a host, and there is no guarded way out to it yet`);
    if (x.idle_minutes > d.idle) wrong.push(`${f.company}: ${duty} would wait ${x.idle_minutes} minutes idle, past the limit of ${d.idle}`);
    if (d.usd((x.limits.run_minutes + x.idle_minutes) * 60_000) > x.limits.usd) wrong.push(`${f.company}: ${duty}'s time limits could cost more than its limit of $${x.limits.usd}`);
  }
  return wrong;
}
