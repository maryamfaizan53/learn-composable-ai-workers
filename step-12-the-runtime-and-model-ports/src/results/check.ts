// A valid result is only a proposal. Before a task, a draft or an alert is written from it, each amount, balance and source
// in it is compared with the company's own record, read by code. What differs is held for a person.
import type { BookkeepingResult, Offer, RunResult } from "../contracts/run-result.ts";
import type { Books } from "../money/ledger.ts";
import { verifyOption } from "../money/index.ts";

/** What an offer says that the record doesn't. Empty means it may be used. */
export function againstRecord(o: Offer, b: Books, now: string): string[] {
  const bill = b.bills.find((x) => x.invoice === o.invoice);
  if (!bill) return [`${o.invoice} isn't in the books`];
  if (!b.payroll) return ["payday isn't in the books"];
  const wrong: string[] = [];
  if (o.amount_pkr !== bill.amount.minor / 100) wrong.push(`${o.invoice}: the amount differs from the bill's`);
  const v = verifyOption({ id: o.id, kind: o.kind, invoice: o.invoice, date: o.date }, { ledger: b.ledger, payroll: b.payroll, bills: b.bills, now });
  const left = v.figures.payday_balance?.value.minor;
  if (left === undefined || o.payday_balance.pkr !== left / 100) wrong.push(`${o.invoice}: the payday balance differs from the one code works out`);
  if (!v.ok) wrong.push(`${o.id} no longer passes: ${v.reasons.join("; ")}`);
  if (!o.sources.includes(bill.source)) wrong.push(`${o.invoice}: the bill's own source isn't named`);
  return wrong;
}

/** The same result, or `needs_review` when one figure of it differs from the record. */
export function checkResult(r: RunResult<BookkeepingResult>, b: Books, now: string): RunResult<BookkeepingResult> {
  if (r.status !== "completed" || r.payload.kind !== "options") return r;
  const wrong = r.payload.options.flatMap((o) => againstRecord(o, b, now));
  return wrong.length ? { version: 1, status: "needs_review", code: "mismatch", reason: wrong.join("; ").slice(0, 1000) } : r;
}
