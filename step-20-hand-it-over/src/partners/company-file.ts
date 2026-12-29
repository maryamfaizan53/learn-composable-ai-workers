// Each company's partner file (partners/*.yaml, contract: src/contracts/partner.ts), checked as the Worker starts: a file that names
// a duty the worker doesn't have, or a class of data that has no name, stops it there.
import { PartnerFile, type Partner } from "../contracts/partner.ts";
import { JOB } from "../role/job.ts";
import { FILES as DATA } from "#partner-files";

export function loadPartnerFiles(data: unknown[], job: Pick<typeof JOB, "duties"> = JOB): Map<string, Partner[]> {
  const files = data.map((x) => PartnerFile.parse(x)), out = new Map<string, Partner[]>();
  for (const f of files) {
    if (out.has(f.company)) throw new Error(`two partner files for ${f.company}`);
    for (const p of f.partners) if (p.asks && !job.duties.some((d) => d.id === p.asks!.duty && d.may.includes("share-payment-status"))) throw new Error(`${p.id} at ${f.company}: "${p.asks.duty}" isn't a duty that may answer a partner`);
    out.set(f.company, f.partners);
  }
  return out;
}
export type PartnerBook = ReadonlyMap<string, Partner[]>;
export const PARTNERS: PartnerBook = loadPartnerFiles(DATA);
/** A stand-in is a test source, as a stand-in portal is: only a worker whose test sources are on deals with it. Production never has the switch. */
export const livePartners = (env: { TEST_SOURCES?: unknown }, all: PartnerBook = PARTNERS): PartnerBook =>
  env.TEST_SOURCES === "on" ? all : new Map([...all].map(([o, ps]) => [o, ps.filter((p) => !p.simulation)]));
export const partnerOf = (b: PartnerBook, orgId: string, id: string): Partner | undefined => b.get(orgId)?.find((p) => p.id === id);
/** By the books' own name of the supplier, letter for letter: a look-alike is another supplier. */
export const partnerFor = (b: PartnerBook, orgId: string, supplier: string): Partner | undefined => b.get(orgId)?.find((p) => p.supplier === supplier);
