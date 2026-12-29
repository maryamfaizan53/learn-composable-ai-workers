// The duty registry (step 8). What the worker's version knows how to do comes from duties/*.yaml, through the manifest. What a
// company's duty is comes from its own versions in the business record. This file joins the two: it reads a stored version
// into today's contract, and it refuses a duty that asks for more than the worker may do, with the reason.
import { DEFAULTS, DUTY_VERSION, DutySpec } from "../contracts/duty.ts";
import type { DutyRow, DutyStore } from "./store.ts";
import { JOB, type Job } from "../role/job.ts";

type Known = Pick<Job, "duties" | "contract">;
/** The most a duty may do in this version of the worker. A duty it doesn't know may do nothing. */
export const mostFor = (id: string, job: Known = JOB): string[] => { const d = job.duties.find((x) => x.id === id); return d ? [...d.may, ...d.processes] : []; };

/** A stored version, in the contract of today. Versions of before step 8 named no actions and no caps: they get the list their duty had. */
export function readSpec(raw: unknown): DutySpec {
  const s = raw as Partial<DutySpec> & { id: string };
  return DutySpec.parse(s.version === undefined ? { ...s, version: DUTY_VERSION, may: mostFor(s.id), daily_cap: DEFAULTS.daily_cap } : s);
}

/** Why this duty can't run: everything it asks for beyond the worker's own job. Empty: it fits. */
export function tooMuch(spec: Pick<DutySpec, "id" | "may">, job: Known = JOB): string[] {
  const most = mostFor(spec.id, job), named = new Set([...job.contract.may, ...job.contract.processes].map((x) => x.name));
  return spec.may.filter((n) => !most.includes(n)).map((n) => (named.has(n) ? `"${n}" isn't something the duty "${spec.id}" may do` : `"${n}" isn't in my contract at all`));
}

export type Refusal = { id: string; why: string[] };
/** A company's duties, each checked against the worker's job. One that asks for more is left out, with the reason: it never runs. */
export async function loadDuties(store: Pick<DutyStore, "list">, orgId: string, job: Known = JOB): Promise<{ duties: DutyRow[]; refused: Refusal[] }> {
  const all = (await store.list(orgId)).map((d) => ({ d, why: tooMuch(d.spec, job) }));
  return { duties: all.filter((x) => !x.why.length).map((x) => x.d), refused: all.filter((x) => x.why.length).map((x) => ({ id: x.d.id, why: x.why })) };
}
