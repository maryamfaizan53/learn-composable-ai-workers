// A gate without a database: the worker is on and its duty active, unless a test says otherwise. Every row it writes is kept.
import { createRun, dutyRun, type DecisionRow, type Facts, type GateDeps, type Run } from "../../src/role/gate.ts";
import { mostFor } from "../../src/duties/registry.ts";
import { personEnvelope } from "../../src/contracts/tenant-envelope.ts";
import { JOB } from "../../src/role/job.ts";
import type { Door } from "../../src/records/dsor/book-door.ts";
import type { TenantContext } from "../../src/records/dsor/types.ts";
import { buildMcpServer as build, type McpDeps } from "../../src/mcp/server.ts";
import { ConfirmInput, ProposeInput } from "../../src/tools/book.ts";

/** A company's duty that is as wide as the registry lets it be. */
export const ownOf = (duty: string | null | undefined): Facts["own"] => (duty ? { may: mostFor(duty), runs_per_day: 500 } : null);
/** Every kind of action as far as its contract ever lets it go, so a test about something else isn't about rungs. */
export const rungsOf = (_duty: string | null | undefined): Facts["rungs"] => Object.fromEntries(JOB.contract.action_types.map((t) => [t.name, t.ceiling]));
export function memoryGate(facts: Partial<Facts> = {}, now = () => "2027-03-03T08:00:00+05:00"): GateDeps & { rows: DecisionRow[] } {
  const rows: DecisionRow[] = [];
  return { rows, now, facts: async (e) => ({ worker: "on", duty: "active", own: ownOf(e.dutyId), role: null, runs_today: 0, rungs: rungsOf(e.dutyId), capped: [], stopped: null, pilot: null, pay_switch: null, commerce: null, ...facts }), record: async (_e, r) => void rows.push(r) };
}
export const memoryRun = (orgId = "sunrise-bakery", dutyId = "watch-bills", gate: GateDeps = memoryGate()): Run => dutyRun(gate, { orgId, dutyId });

/** A signed-in person's gate, with the role a test gives them. */
export const personRun = (companyId: string, userId: string, role = "owner"): Run => createRun(memoryGate({ role }), personEnvelope({ orgId: companyId, userId }));
/** The MCP server as production builds it, with a gate that finds the tenant's own role unless a test gives another. */
export const buildMcpServer = (deps: Omit<McpDeps, "gate"> & { gate?: GateDeps }) => build({ gate: memoryGate({ role: deps.tenant.role }), ...deps });
/** The credit book through its door, for tests of what lies behind the tools. */
export const udhaarTools = (door: Door) => ({
  propose_udhaar: { run: async (ctx: TenantContext, x: unknown) => door.proposeUdhaar(ctx, ProposeInput.parse(x)) },
  confirm_udhaar: { run: async (ctx: TenantContext, x: unknown) => door.confirmUdhaar(ctx, ConfirmInput.parse(x)) },
  udhaar_balances: { run: async (ctx: TenantContext, _: unknown = {}) => door.balances(ctx) },
});
