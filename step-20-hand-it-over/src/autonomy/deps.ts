import type { DutyStore } from "../duties/store.ts";
import type { Tracer } from "../observability/tracer.ts";
import type { Records } from "../records/ssor/business.ts";
import type { GateDeps } from "../role/gate.ts";
import type { SourcesClient } from "../sources/client.ts";
import type { LedgerDeps } from "./ledger.ts";

export type AutonomyDeps = LedgerDeps & {
  records: Records; duties: DutyStore; gate: GateDeps; now(): string; sources(org: string): Promise<SourcesClient>; trace?: Tracer;
  /** A number from 0 to 1, for the lines a person looks at afterwards. Never something the worker could foresee. */
  chance?: () => number;
};
export const chanceOf = (d: Pick<AutonomyDeps, "chance">) => (d.chance ?? (() => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32))();
export const CATEGORISE_DUTY = "categorise-bank-lines", REVIEW_DUTY = "review-own-record";
export const FILE = "categorise-bank-line", CHANGE = "change-rung";
