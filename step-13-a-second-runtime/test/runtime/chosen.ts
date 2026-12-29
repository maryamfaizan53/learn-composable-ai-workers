// The suites run on the adapter the manifest names, or on the one ADAPTER names (step 13): npm run evals:suites -- on the first,
// npm run evals:suites:second on the second. A name nobody knows stops the run, so a typing mistake can't pass as the second one.
import { onRecordIn } from "../../src/duties/runs.ts";
import type { RuntimePort } from "../../src/contracts/runtime-port.ts";
import type { TenantDb } from "../../src/records/db/types.ts";
import { createNeonWaits } from "../../src/records/ssor/waits.ts";
import { claudeManagedAgents } from "../../src/runtime/claude-managed-agents/index.ts";
import type { Step } from "../../src/runtime/step.ts";
import { managedApi, type ManagedApi } from "./managed-api.ts";

export const ADAPTER = process.env.ADAPTER ?? "pi-durable";
/** The stand-in the last world was built on, for a suite that reads what left for the model (cross-tenant). */
export const second: { api?: ManagedApi } = {};
export function chosen(db: TenantDb, now: () => number): { runtime?: RuntimePort<Step> } {
  if (ADAPTER === "pi-durable") return {};
  if (ADAPTER !== "claude-managed-agents") throw new Error(`no adapter is called ${ADAPTER}`);
  return { runtime: claudeManagedAgents({ managed: (second.api = managedApi()).managed, onRecord: onRecordIn(createNeonWaits(db)), now }) };
}
