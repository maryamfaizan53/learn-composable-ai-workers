// Ledger Desk's own invoices (step 19): one for each close that the accountant accepted, at the price in the company's file.
import { addDays } from "../contracts/commerce.ts";
import { local } from "../wake/schedule.ts";
import { contractOf, SETTLE_DUTY, type CommerceDeps } from "./deps.ts";
import { acceptedTx, issueTx } from "./store.ts";

export const CLOSE = "prepare-close-workbook";
export async function invoiceCloses(d: CommerceDeps, org: string): Promise<string[]> {
  if (!d.book.has(org) || (await d.duties.get(org, SETTLE_DUTY))?.status !== "active") return [];
  const e = contractOf(d, org).earns, now = d.now(), today = local(Date.parse(now), "Asia/Karachi").date;
  return d.db.withTenant(org, async (q) => {
    const out: string[] = [];
    for (const a of await acceptedTx(q, CLOSE)) {
      const month = /^close-(\d{4})-(\d{2})$/.exec(a.taskId);
      if (!month) continue;
      const id = `LD-${month[1]}${month[2]}`;
      await issueTx(q, { id, taskId: a.taskId, by: a.by, amountPkr: e.price_pkr, issuedOn: today, dueOn: addDays(today, e.terms_days) }, now);
      out.push(id);
    }
    return out;
  });
}
