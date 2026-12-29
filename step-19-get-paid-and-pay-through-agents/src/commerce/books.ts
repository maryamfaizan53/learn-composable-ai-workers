// What would stay in the account, from the bank's own rows and the approved plans (step 19). On the day of a payment only money that has
// arrived counts: what the forecast expects today is a hope. Null: the figures can't be checked, and then nothing is paid.
import { booksFrom, type Books, type SourceRow } from "../money/ledger.ts";
import { balanceAt, Refused, type LocalDate, type Movement } from "../money/index.ts";
import type { SourcesClient } from "../sources/client.ts";
import { MAY_HAVE_LEFT } from "../contracts/commerce.ts";
import type { Payment } from "./store.ts";

export type Seen = { books: Books; rows: SourceRow[]; at: string };
export async function seen(s: Pick<SourcesClient, "call">, now: string): Promise<Seen> {
  const rows = (await Promise.all((["bank_transactions", "documents_read"] as const).map((t) => s.call(t, { as_of: now })))).flat() as SourceRow[];
  return { books: booksFrom(rows, now), rows, at: now };
}
/** Has the bank booked it? Then the balance has it already. */
export const booked = (rows: readonly SourceRow[], invoice: string): boolean => rows.some((r) => r.kind === "bank_row" && r.direction === "debit" && `${r.summary} ${r.content ?? ""}`.includes(invoice));
export const billOf = (s: Seen, p: Pick<Payment, "invoice" | "supplier">): number | null => {
  const b = s.books.bills.find((x) => x.invoice === p.invoice && x.supplier === p.supplier);
  return b && b.amount.currency === "PKR" ? b.amount.minor / 100 : null;
};
export function leftAfter(s: Seen, p: Payment, all: readonly Payment[]): number | null {
  const { ledger, payroll, problems } = s.books, day = p.payOn as LocalDate, today = ledger.asOf;
  if (problems.length || !payroll) return null;
  const others: Movement[] = all.filter((x) => x.id !== p.id && (x.state === "staged" || (MAY_HAVE_LEFT.includes(x.state) && !booked(s.rows, x.invoice)))).map((x) => {
    const left = new Date(Date.parse(s.at) + 5 * 3_600_000).toISOString().slice(0, 10);
    return { date: (x.state === "staged" && x.payOn > left ? x.payOn : left) as LocalDate, amount: { minor: -x.amountPkr * 100, currency: "PKR" as const }, kind: "payment" as const, source: x.id, label: `${x.invoice}, paid by me`, invoice: x.invoice };
  });
  const l = { ...ledger, asOf: today, movements: [...ledger.movements, ...others] };
  try {
    const now = new Date(Date.parse(s.at) + 5 * 3_600_000).toISOString().slice(0, 10), at = (d: string) => balanceAt(l, d as LocalDate, d === now ? { before: ["expected"] } : {}).value.minor / 100;
    // The lowest it gets: on the day itself, and on payday once payroll has gone.
    return Math.min(at(day), ...(payroll.date > day ? [at(payroll.date)] : [])) - p.amountPkr;
  } catch (e) { if (e instanceof Refused) return null; throw e; }
}
