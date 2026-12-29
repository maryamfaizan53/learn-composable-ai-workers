// The roster (step 18): who is on each company's team, people and workers, what each owns, and what stays with people. It is open to
// the whole team, so it holds roles and first names, never a number, an address or anything private.
import { z } from "zod";
import { ActionType } from "./autonomy.ts";
import { Org } from "./tenant-envelope.ts";

const Line = z.string().min(3).max(300);
export const Roster = z.strictObject({
  version: z.literal(1),
  companies: z.array(z.strictObject({
    company: Org,
    /** One sentence: what the team is for. */
    north_star: Line.refine((s) => /^[^.!?]+[.!?]$/.test(s.trim()), "one sentence"),
    people: z.array(z.strictObject({ id: z.string().regex(/^u-[a-z0-9-]+$/), name: z.string().regex(/^\p{L}[\p{L} ]{1,40}$/u, "a name and nothing else"), role: z.enum(["owner", "accountant", "viewer"]), owns: z.array(Line).min(1) })).min(1),
    workers: z.array(z.strictObject({ id: z.string().min(3), owns: z.array(ActionType).min(1), manager: z.string() })).min(1),
    stays_with_people: z.array(z.strictObject({ what: Line, who: z.string(), why: Line })).min(1),
    may_grant: z.array(z.strictObject({ worker: z.string(), type: ActionType, people: z.array(z.string()).min(1) })).min(1),
  }).superRefine((c, ctx) => {
    const people = new Set(c.people.map((p) => p.id)), bad = (message: string) => ctx.addIssue({ code: "custom", message: `${c.company}: ${message}` });
    for (const w of c.workers) {
      if (!people.has(w.manager)) bad(`${w.id} answers to nobody on the team`);
      if (people.has(w.id)) bad(`${w.id} is a person and a worker`);
    }
    for (const s of c.stays_with_people) if (!people.has(s.who)) bad(`"${s.what}" stays with somebody who isn't a person here`);
    for (const g of c.may_grant) {
      const w = c.workers.find((x) => x.id === g.worker);
      if (!w?.owns.includes(g.type)) bad(`${g.worker} doesn't own ${g.type}`);
      for (const p of g.people) if (!people.has(p)) bad(`${p} may not grant ${g.type}, because only a person of the team can`);
    }
    for (const w of c.workers) for (const t of w.owns) if (!c.may_grant.some((g) => g.worker === w.id && g.type === t)) bad(`nobody is named who may grant ${t}`);
  })).min(1),
});
export type Roster = z.infer<typeof Roster>;
export type Team = Roster["companies"][number];
export const grantorsOf = (t: Team | undefined, worker: string, type: string): string[] => t?.may_grant.find((g) => g.worker === worker && g.type === type)?.people ?? [];
