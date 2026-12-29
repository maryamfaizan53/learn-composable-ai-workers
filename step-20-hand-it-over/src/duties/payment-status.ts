// The duty that answers a supplier's agent about the supplier's own invoice (step 17). No model reads the question and none writes
// the answer: code finds the invoice in the company's books and says where it stands, in four fields. An invoice that isn't this
// supplier's gets the same "rejected" as one that doesn't exist, so an answer never tells whose it is.
import { mayLeave, StatusAnswer, type Partner } from "../contracts/partner.ts";
import type { Books, SourceRow } from "../money/ledger.ts";
import { pakistanDate } from "../money/index.ts";
import type { Task } from "../records/ssor/business.ts";
import { DUTY as BILLS } from "./bills.ts";

type Named = { invoice: string };
const about = (t: Task, invoice: string) => t.duty === BILLS && [...(t.latest.options as Named[]), ...(t.latest.rejected as { option: Named }[]).map((r) => r.option)].some((o) => o.invoice === invoice);
/** The bank's own row says it left: the run's day is here, and a debit of that amount names the supplier or the invoice. An approved run alone isn't a payment. */
const leftTheBank = (rows: SourceRow[], b: Books["bills"][number], from: string) => rows.some((r) => {
  const x = r as SourceRow & { direction?: string };
  return x.kind === "bank_row" && x.direction === "debit" && x.amount?.amount === b.amount.minor / 100 && x.amount.currency === b.amount.currency && pakistanDate(x.at) >= from && (x.summary.includes(b.invoice) || x.summary.includes(b.supplier));
});

export function statusOf(p: Partner, invoice: string, w: { books: Books; rows: SourceRow[]; open: Task[]; now: string }): StatusAnswer | undefined {
  const mine = w.books.bills.filter((b) => b.invoice === invoice && b.supplier === p.supplier), b = mine[0];
  // Two papers that disagree about it: nothing is said until a person has sorted it out.
  if (mine.length !== 1 || !b || b.amount.currency !== "PKR" || !Number.isInteger(b.amount.minor / 100) || w.books.problems.some((x) => x.kind === "amount-mismatch" && x.detail.includes(invoice))) return undefined;
  const run = w.books.ledger.movements.find((m) => m.kind === "payment" && m.invoice === invoice), today = pakistanDate(w.now);
  const state = run && run.date <= today && leftTheBank(w.rows, b, run.date) ? "paid" : w.open.some((t) => about(t, invoice)) ? "being-decided" : run && run.date >= today ? "planned" : "open";
  return mayLeave(p, StatusAnswer.parse({ invoice, amount_pkr: b.amount.minor / 100, due: b.due, state }));
}
