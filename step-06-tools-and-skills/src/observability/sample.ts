// Which finished traces are kept. What must be explained later is always kept; the policy's share applies to the rest.
import type { AlwaysKept, Policy, RunClass } from "../contracts/observability.ts";
import type { Trace } from "../contracts/trace.ts";

/** 0 to 1 from a run's own identity, so the watch can tell later whether a run was meant to be kept. */
export function share(org: string, key: string): number {
  let h = 0x811c9dc5;
  for (const c of `${org}/${key}`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  // Mixed once more: names that differ only at the end would otherwise fall close together.
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

const REFUSALS = new Set(["policy", "no-key", "unqualified", "limit", "SpendingStop", "NoModelStop", "AllowanceStop", "AuditRefused"]);
export function alwaysKept(t: Trace, o: { safety?: boolean } = {}): AlwaysKept | undefined {
  const root = t.spans.find((s) => s.parent_span_id === null)?.attributes;
  if (t.spans.some((s) => s.attributes["bricks.authorize.decision"] === "refused" || REFUSALS.has(s.attributes["error.type"] ?? "")) || root?.["bricks.interruption"] === "quarantined") return "refusal";
  if (t.spans.some((s) => s.status === "error")) return "error";
  if (root?.["bricks.interruption"] === "notify-now") return "interruption";
  if (root?.["bricks.acted"]) return "acted";
  if (o.safety) return "safety";
  if (root?.["bricks.run_kind"] === "eval") return "eval";
  return undefined;
}
export const runClass = (why: AlwaysKept | undefined): RunClass => (why === "error" || why === "refusal" ? "error" : why === "acted" || why === "interruption" ? "acted" : "ordinary");
export const inSample = (org: string, key: string, policy: Policy) => share(org, key) < policy.sampling.ordinary;
