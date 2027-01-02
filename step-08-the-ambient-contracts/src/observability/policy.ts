// My observability policy (step 3). Lines marked PROVISIONAL are Claude's, so that the build could go on: they aren't
// my design call until I have chosen them (NOTES.md, Decisions). Changing one is a change to this file only.
import { Policy } from "../contracts/observability.ts";

export const POLICY: Policy = Policy.parse({
  version: 1,
  // My choice: Cloudflare's own system. It keeps every line up to 7 days, and has no shorter setting and no delete for one company.
  store: { name: "cloudflare-workers-logs", keeps_days: 7, deletes_by_company: false, keeps_by_class: false },
  content: { capture: false },
  searched: ["bricks.event_id", "bricks.case_id", "bricks.user_id", "bricks.request_id", "bricks.outcome", "bricks.event_class", "bricks.decided_by", "bricks.interruption", "error.type", "gen_ai.tool.name", "gen_ai.tool.call.id", "gen_ai.request.model", "gen_ai.provider.name", "gen_ai.response.finish_reasons"],
  masked: ["secret", "card", "email", "phone", "private-word"],
  // My choice: all ordinary runs.
  sampling: { ordinary: 1, always: ["error", "refusal", "safety", "eval", "interruption", "acted"] },
  // My choice, 29 December 2026: "7 din sab runs ke liye theek hain", because Cloudflare's system keeps no more than that.
  retention_days: { ordinary: 7, error: 7, acted: 7 },
  readers: { company_roles: ["owner"], operators: ["founder:admin"] },
  slos: [
    // My choice, 29 December 2026: an alert when the morning brief is 15 minutes late, because the shopkeeper plans the day by it.
    { id: "brief-on-time", kind: "duty-on-time", duty: "morning-brief", within_minutes: 15, target: 1 },
    // My choice: every run has a trace, and one missing trace is enough for an alert (29 December 2026). The 10 minutes too (30 December 2026).
    { id: "every-run-has-a-trace", kind: "trace-present", within_minutes: 10, target: 1 },
  ],
});

/** Where the store can't do what the policy says. Printed by the dashboard and the tests, so it can't be forgotten. */
export function storeGaps(p: Policy): string[] {
  const out: string[] = [];
  for (const [kind, d] of Object.entries(p.retention_days)) if (p.store.keeps_days > d) out.push(`${kind} runs should go after ${d} days, and the store keeps them up to ${p.store.keeps_days}`);
  if (!p.store.deletes_by_company) out.push(`a deleted company's traces stay up to ${p.store.keeps_days} days, because the store can't delete one company's lines`);
  return out;
}
