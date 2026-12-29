// The browser contract, version 1 (step 9). For one company: its supplier portals, and for each duty the sites its session may
// reach, what it may read, what it may ask to submit, and the most pages one run may open. It names no runtime and no
// browser vendor. A duty that isn't listed gets an empty list, so its browser reaches no host at all.
import { z } from "zod";
import type { DutyRegistry } from "./duty.ts";
import type { RoleContract } from "./role-contract.ts";

export const BROWSER_VERSION = 1;
/** An exact host name. No wildcard, no scheme, no port, no path: the session's guardrail compares whole names. */
export const Host = z.string().max(253).regex(/^(?=.*[a-z])[a-z0-9-]+(\.[a-z0-9-]+)+$/, "an exact host name in small letters");
const Path = z.string().regex(/^\/[a-z0-9/_-]*$/);
const Id = z.string().regex(/^[a-z0-9-]{3,48}$/);
export const Company = z.string().regex(/^[a-z0-9-]{3,64}$/, "the company this file is for");
const once = <T>(a: T[]) => new Set(a).size === a.length;

/** What a duty may read on a portal. Page text comes back as data, and is parsed into our own schemas before it is used. */
export const READS = ["statement", "open-invoices", "invoice-file"] as const;
/** The contract's name for being in a portal at all: every read happens under it. */
export const OPEN = "open-supplier-portal";

export const Portal = z.strictObject({
  id: Id,
  /** The supplier as the books name it. */
  supplier: z.string().min(2),
  host: Host,
  /** True for a stand-in. Its results are simulation evidence, and a worker whose test sources are off never opens it. */
  simulation: z.boolean(),
  /** Where the supplier writes from. Its "statement posted" email starts a visit, at most once a day. */
  mailDomain: Host,
  /** The customer number every signed-in page must show: another number is another company's account. */
  account: z.string().min(3),
  /** The vault's service name for the sign-in. The value is never in this file. */
  signIn: z.templateLiteral(["portal-", z.string().regex(/^[a-z0-9-]+$/)]),
  paths: z.strictObject({ signIn: Path, statement: Path, invoices: Path, remittance: Path }),
});
export type Portal = z.infer<typeof Portal>;

export const BrowserFile = z
  .strictObject({
    version: z.literal(BROWSER_VERSION),
    company: Company,
    portals: z.array(Portal),
    duties: z.record(Id, z.strictObject({
      /** Every host its session may reach, and no other. */
      sites: z.array(Host).max(50).refine(once, { message: "the same site twice" }),
      portals: z.array(Id).refine(once, { message: "the same portal twice" }),
      reads: z.array(z.enum(READS)),
      /** Actions of the Role Contract. Each needs authorize() and an approval bound to the revision and the exact form. */
      submits: z.array(Id),
      /** Pages, forms and files in one run, counted in the record, so a restart doesn't start the count again. */
      max_pages: z.number().int().min(1).max(100),
    })),
  })
  .superRefine((f, ctx) => {
    const bad = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
    if (!once(f.portals.map((p) => p.id))) bad(["portals"], "two portals have the same name");
    for (const [duty, d] of Object.entries(f.duties)) for (const id of d.portals) {
      const p = f.portals.find((x) => x.id === id);
      if (!p) bad(["duties", duty, "portals"], `${id} isn't one of this company's portals`);
      else if (!d.sites.includes(p.host)) bad(["duties", duty, "sites"], `${p.host} must be on the list, or ${id} can't be opened`);
    }
  });
export type BrowserFile = z.infer<typeof BrowserFile>;

/** What in a company's file its worker's Role Contract doesn't give. Anything here stops the worker as it starts. */
export function checkBrowserFile(f: BrowserFile, contract: RoleContract, registry: DutyRegistry): string[] {
  const wrong: string[] = [], may = new Map(contract.may.map((m) => [m.name, m]));
  for (const [duty, d] of Object.entries(f.duties)) {
    const known = registry.duties.find((x) => x.id === duty);
    if (!known) { wrong.push(`${f.company}: ${duty} isn't a duty of this worker`); continue; }
    if (!known.may.includes(OPEN)) wrong.push(`${f.company}: ${duty} may not open a portal`);
    for (const s of d.submits) {
      if (may.get(s)?.kind !== "act") wrong.push(`${f.company}: ${s} isn't an action in the Role Contract, so nothing may submit it`);
      else if (!known.may.includes(s)) wrong.push(`${f.company}: ${duty} may not ask for ${s}`);
    }
  }
  return wrong;
}
