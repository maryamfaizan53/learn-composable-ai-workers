// Both bakeries' duties as data, for a person to read: what each owner said, what the registry made of it, and who signed
// which version. Written from the registry itself (npm run duties:files), so the files can't say something it doesn't.
import { writeFileSync } from "node:fs";
import { stringify } from "yaml";
import { confirm, requestChange } from "../src/duties/duties.ts";
import { NADIA, NADIA_DUTIES } from "../src/duties/nadia.ts";
import { createMemoryDutyStore } from "../src/duties/store.ts";
import type { Identity } from "../src/contracts/duty.ts";

/** Synthetic people. Sana's words are Nadia's in Part II's day; her company keeps its own rows and its own signature. */
const OWNERS: Record<string, Identity> = { "sunrise-bakery": NADIA, "crescent-sweets": { orgId: "crescent-sweets", userId: "u-sana", role: "owner" } };
const SIGNED_AT = "2027-02-26T09:00:00.000Z";

export async function companyDuties(org: string) {
  const store = createMemoryDutyStore(), who = OWNERS[org]!;
  for (const d of NADIA_DUTIES) {
    const r = await requestChange(store, who, d.change, d.words);
    if (!r.ok) throw new Error(r.reason);
    if (d.activateNow) await confirm(store, who, r.dutyId, r.version, "haan", SIGNED_AT);
  }
  const duties = [];
  for (const d of await store.list(org)) duties.push({
    id: d.id, status: d.status, owner: d.owner,
    versions: (await store.versions(org, d.id)).map((v) => ({ version: v.version, state: v.state, words: v.request, asked_by: v.requestedBy, confirmed_by: v.confirmedBy, read_back: v.readBack, spec: v.spec })),
  });
  return JSON.parse(JSON.stringify({ org, evidence: "simulation: invented people and companies", signed_at: SIGNED_AT, duties }));
}
if (process.argv[1]?.endsWith("company-duties.ts"))
  for (const org of Object.keys(OWNERS)) writeFileSync(new URL(`../duties/companies/${org}.yaml`, import.meta.url), `# Made by scripts/company-duties.ts from the registry. Don't edit it: change the duty, then run npm run duties:files.\n${stringify(await companyDuties(org), { lineWidth: 0, aliasDuplicateObjects: false })}`);
