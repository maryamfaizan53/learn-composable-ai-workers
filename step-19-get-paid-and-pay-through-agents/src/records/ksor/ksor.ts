// The KSoR (step 7): the documents that decide what is right, read-only to the worker and cited by version. A document is here
// only after a person admitted it: the worker's own contract, the shared skills with a signature, and a shop's own rules once
// its owner approved them. A draft is a candidate. It can be listed as waiting, and it is never read, served or cited.
import type { Cited } from "../../contracts/command.ts";
import type { TenantDb } from "../db/types.ts";
import { JOB } from "../../role/job.ts";
import { SHARED_SKILLS } from "../../skills/shared.ts";
import { latestApprovedTx, renderShopRules, SKILL_NAME } from "./shop-rules.ts";

export type Admitted = Cited & { text: string; admitted_by: string };
export interface Ksor {
  /** Undefined for a document nobody admitted, whatever it says about itself. */
  read(org: string, doc: string): Promise<Admitted | undefined>;
  list(org: string): Promise<Cited[]>;
  /** The documents a decision about this action rests on. Always at least the worker's contract. */
  relied(org: string, action: string): Promise<Cited[]>;
}
const CONTRACT: Admitted = {
  doc: JOB.contract.id, version: JOB.contract.version, text: JSON.stringify(JOB.contract, null, 1),
  admitted_by: JOB.contract.signed ? "founder" : "provisional", // not signed yet: the design call of step 4 is still open
};
const SHARED: Admitted[] = SHARED_SKILLS.flatMap((s) => (s.approved ? [{ doc: s.metadata.ksor_document, version: s.metadata.ksor_version, text: s.text, admitted_by: s.approved.by }] : []));
/** Which actions also rest on the shop's own rules. */
const BY_SHOP_RULES = new Set(["propose_udhaar", "confirm_udhaar"]);

export function ksorOver(shopRules: (org: string) => Promise<Admitted | undefined>): Ksor {
  const cite = ({ doc, version }: Cited): Cited => ({ doc, version });
  const all = async (org: string) => [CONTRACT, ...SHARED, ...[await shopRules(org)].filter((x) => x !== undefined)];
  return {
    read: async (org, doc) => (await all(org)).find((x) => x.doc === doc),
    list: async (org) => (await all(org)).map(cite),
    relied: async (org, action) => {
      const own = BY_SHOP_RULES.has(action) ? await shopRules(org) : undefined;
      return [CONTRACT, ...(own ? [own] : [])].map(cite);
    },
  };
}
export const createNeonKsor = (db: TenantDb): Ksor => ksorOver((org) => db.withTenant(org, async (q) => {
  const r = await latestApprovedTx(q);
  return r && { doc: SKILL_NAME, version: String(r.version), text: renderShopRules(r), admitted_by: "owner" };
}));
export const createStaticKsor = (): Ksor => ksorOver(async () => undefined);
