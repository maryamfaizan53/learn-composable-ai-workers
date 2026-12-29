// What dealing with partners needs (step 17), for both directions.
import type { InterruptionPolicy } from "../contracts/interruption.ts";
import type { Partner } from "../contracts/partner.ts";
import type { DutyStore } from "../duties/store.ts";
import type { Tracer } from "../observability/tracer.ts";
import type { TenantDb } from "../records/db/types.ts";
import type { Records } from "../records/ssor/business.ts";
import type { Exchanges } from "../records/ssor/partners.ts";
import type { PartnerAgent } from "./a2a/client.ts";
import type { PartnerBook } from "./company-file.ts";

export type PartnerDeps = {
  db: TenantDb; record: Exchanges; records: Records; duties: Pick<DutyStore, "get">; book: PartnerBook; agent: PartnerAgent; now(): string; trace?: Tracer;
  /** The company's own key for a name in its partner file. It throws where the vault has none. */
  key(orgId: string, name: string): string;
  policyOf?(orgId: string): Promise<InterruptionPolicy | undefined>;
};
export const nameOf = (p: Partner) => `${p.supplier}'s agent${p.simulation ? " (simulation)" : ""}`;
