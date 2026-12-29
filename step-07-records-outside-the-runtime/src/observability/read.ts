// Who may read a trace: the owner of its company, or an operator named in the policy. The company comes from the verified
// identity (or, for an operator, is written into that company's own audit log before anything is read), never from a
// question's parameters. Nobody reads past the policy's retention, even while the store still has the line.
import type { Policy, TraceLine } from "../contracts/observability.ts";
import type { AuditLog } from "../audit/audit.ts";
import type { Authority } from "../records/dsor/authority.ts";
import type { TraceQuery, TraceStore } from "./store.ts";

export type Reader =
  | { kind: "member"; companyId: string; userId: string } // from the session
  | { kind: "operator"; id: string; companyId: string; why: string }; // from the operator's own credential
export class TraceReadRefused extends Error {
  override name = "TraceReadRefused";
}
const DAY = 86_400_000;

export async function readTraces(d: { store: TraceStore; policy: Policy; authority: Authority; audit: Pick<AuditLog, "record">; now: () => number }, who: Reader, ask: Omit<TraceQuery, "org">): Promise<TraceLine[]> {
  if (who.kind === "member") {
    const role = await d.authority.roleOf(who.companyId, who.userId); // read again on every call
    if (!role || !(d.policy.readers.company_roles as string[]).includes(role)) throw new TraceReadRefused("only the owner reads this company's traces");
  } else {
    if (!d.policy.readers.operators.includes(who.id)) throw new TraceReadRefused("not an operator named in the policy");
    if (!who.why.trim()) throw new TraceReadRefused("an operator says why");
    // First the record, then the read: if it can't be written, nothing is read.
    await d.audit.record({ companyId: who.companyId, actor: who.id }, "admin_action", { what: "read traces", why: who.why.slice(0, 200), ...(ask.caseId ? { case: ask.caseId } : {}) });
  }
  const now = d.now(), r = d.policy.retention_days, longest = Math.max(...Object.values(r));
  const lines = await d.store.read({ ...ask, org: who.companyId, from: Math.max(ask.from, now - longest * DAY) });
  return lines.filter((l) => l.org === who.companyId && now - Date.parse(l.started) <= r[l.run_class] * DAY);
}
