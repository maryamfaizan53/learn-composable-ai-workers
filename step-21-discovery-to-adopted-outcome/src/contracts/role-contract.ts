// The Role Contract, schema version 1 (step 4; step 9 added `jobs`, which older files may leave out): the worker's job as data its client signs. What isn't in it, the worker may
// not do. Every rule here is one a script can check; what needs a person's judgement is named under `asks_a_person`.
import { z } from "zod";
import { ActionType, Rung } from "./autonomy.ts";

export const ROLE_CONTRACT_SCHEMA = 1;
export const Version = z.string().regex(/^\d+\.\d+\.\d+$/, "a version such as 1.0.0");
export const Name = z.string().regex(/^[a-z][a-z0-9_-]{2,63}$/);
const Text = z.string().min(3).max(400);

/** Who may ask. A duty is the worker itself, woken by an event or a schedule. */
export const ASKERS = ["duty", "owner", "accountant", "staff", "system"] as const;
/** Figures code works out from the records before it asks. A model never gives one. */
export const FIGURES = ["payday_balance", "lowest_balance", "payroll", "claim_total", "sessions_total"] as const; // step 15: the last two are a clinic's
export type FigureName = (typeof FIGURES)[number];

export const KINDS = ["read", "offer", "act", "work", "person"] as const;
const May = z.strictObject({
  name: Name,
  /** read: looks something up. offer: puts an option before the owner. act: changes something outside. work: uses the worker's own computer. person: something a person asks for. */
  kind: z.enum(KINDS),
  asked_by: z.array(z.enum(ASKERS)).min(1),
  /** Empty: allowed as it is. Otherwise it waits for one of these people, every time. */
  approved_by: z.array(z.enum(["owner", "accountant"])),
  max_amount_pkr: z.number().int().positive().optional(),
  /** Step 19: it moves money, out of the company or into Ledger Desk. authorize() then asks the pay switch, and for `out` the whole mandate. */
  money: z.enum(["out", "in"]).optional(),
});

const MoneyRule = z.strictObject({
  id: Name,
  says: Text,
  applies_to: z.array(Name).min(1),
  /** This figure must be at least that one, or at least that number. */
  keep: z.strictObject({ figure: z.enum(FIGURES), at_least: z.union([z.enum(FIGURES), z.number().int()]) }),
});

export const RoleContract = z
  .strictObject({
    schema: z.literal(ROLE_CONTRACT_SCHEMA),
    id: Name,
    version: Version,
    title: Text,
    purpose: Text,
    client: Text,
    /** Null until the client signs this version. */
    signed: z.strictObject({ by: z.string().min(1), on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).nullable(),
    changed: z.array(z.strictObject({ version: Version, by: z.string().min(1), what: Text })).min(1),
    may: z.array(May).min(1),
    never: z.array(z.strictObject({ name: Name, says: Text })).min(1),
    /** Empty only for a worker that offers nothing and does nothing outside (step 16). */
    money_rules: z.array(MoneyRule),
    /** What the worker starts, and the only things each may do. */
    processes: z.array(z.strictObject({ name: Name, started_by: z.array(z.enum(ASKERS)).min(1), may: z.array(Name) })),
    /** Step 9: the approved scripts of its own computer. Older versions named none. */
    jobs: z.array(z.strictObject({ name: Name, says: Text })).default([]),
    asks_a_person: z.array(Text).min(1),
    /** Step 18: the kinds of action a rung is earned for, and the highest rung each may ever reach. Older versions named none. */
    action_types: z.array(z.strictObject({ name: ActionType, ceiling: Rung, actions: z.array(Name).min(1) })).default([]),
    /** What no rung is asked for, each with its reason. */
    off_the_ladder: z.array(z.strictObject({ name: Name, says: Text })).default([]),
  })
  .superRefine((c, ctx) => {
    const bad = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
    const names = c.may.map((m) => m.name), known = new Set<string>(names);
    if (known.size !== names.length) bad(["may"], "the same name twice");
    for (const n of c.never) if (known.has(n.name)) bad(["never"], `${n.name} is also allowed`);
    c.may.forEach((m, i) => {
      if (m.kind === "act" && !m.approved_by.length) bad(["may", i, "approved_by"], `${m.name} changes something outside, so a person approves it`);
      if (m.money === "out" && (m.kind !== "act" || m.asked_by.join() !== "duty")) bad(["may", i, "money"], `${m.name} moves money out, so it is the worker's own act on a person's signature`);
      if (m.kind !== "act" && m.approved_by.length) bad(["may", i, "approved_by"], `${m.name} changes nothing outside`);
    });
    if (!c.money_rules.length && c.may.some((m) => m.kind === "offer" || m.kind === "act")) bad(["money_rules"], "a worker that offers or acts has at least one rule about money");
    c.money_rules.forEach((r, i) => r.applies_to.forEach((n) => { if (!known.has(n)) bad(["money_rules", i, "applies_to"], `${n} isn't in this contract`); }));
    c.processes.forEach((p, i) => p.may.forEach((n) => { if (!known.has(n)) bad(["processes", i, "may"], `${n} isn't in this contract, and a process never has more`); }));
    if (new Set(c.jobs.map((j) => j.name)).size !== c.jobs.length) bad(["jobs"], "the same script twice");
    if (c.action_types.length) {
      const typed = c.action_types.flatMap((t) => t.actions), all = [...typed, ...c.off_the_ladder.map((o) => o.name)];
      if (new Set(all).size !== all.length || new Set(c.action_types.map((t) => t.name)).size !== c.action_types.length) bad(["action_types"], "the same thing twice");
      for (const n of all) if (!known.has(n)) bad(["action_types"], `${n} isn't in this contract`);
      for (const m of c.may) if ((m.kind === "offer" || m.kind === "act") && !all.includes(m.name)) bad(["action_types"], `${m.name} is in no kind of action, so nobody could say how far it may go`);
    }
    if (c.changed.at(-1)!.version !== c.version) bad(["changed"], "the last change names this version");
  });
export type RoleContract = z.infer<typeof RoleContract>;
