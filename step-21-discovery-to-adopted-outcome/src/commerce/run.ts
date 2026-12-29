// The three duties about money, as the tick calls them (step 19).
import type { Tracer } from "../observability/tracer.ts";
import { PAY_DUTY, type CommerceDeps } from "./deps.ts";
import { invoiceCloses } from "./invoices.ts";
import { payApproved, takes } from "./pay.ts";

/** Every tick: invoice what was accepted, keep each prepared payment true, and pay what is due. Between ticks nothing is awake. */
export async function moneyTick(d: CommerceDeps, org: string, trace?: Tracer): Promise<void> {
  if (!d.book.has(org)) return;
  await invoiceCloses(d, org);
  if (!(await takes(d, org, PAY_DUTY))) return;
  const go = () => payApproved(d, org, false);
  await (trace ? trace.run({ org, wake: "schedule", dutyId: PAY_DUTY }, go, (r) => (r.prepared + r.paid.length ? { "bricks.outcome": `prepared ${r.prepared}, paid ${r.paid.length}`, "bricks.acted": true } : "nothing")) : go());
}
