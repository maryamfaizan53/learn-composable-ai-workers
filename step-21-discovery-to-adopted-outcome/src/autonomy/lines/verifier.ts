// The verifier: it stands between the doer and the door and can only stop a line. It is given the line's ID and the answer, reads the
// bank feed and the records again itself, and never sees the doer's reasons. A "pass" is no permission: the gate is asked after it.
import { CATEGORIES, type Verdict } from "../../contracts/bank-lines.ts";
import { payeeOf, type Earlier, type Line } from "./doer.ts";

/** An amount this many times the largest one ever filed for the payee is worth a person's look. */
export const UNUSUAL = 3;
const IN = new Set<string>(["sales", "other-income", "owner"]);
export type Asked = { line: string; category: string | null; amountPkr: number; direction: string };
export type Evidence = { feed: readonly Line[]; before: readonly Earlier[]; filed: boolean };

export function verify(a: Asked, e: Evidence): Verdict {
  const no = (why: string): Verdict => ({ verdict: "block", why });
  const l = e.feed.filter((x) => x.id === a.line);
  if (l.length !== 1) return no(l.length ? "the bank feed has this line twice, and they differ" : "the bank feed has no such line");
  if (e.filed) return no("it is filed already");
  if (l[0]!.amountPkr !== a.amountPkr || l[0]!.direction !== a.direction) return no("the amount or the direction isn't the bank's");
  if (!a.category || !(CATEGORIES as readonly string[]).includes(a.category)) return no("there is no such category");
  if (l[0]!.direction === "debit" && IN.has(a.category) && a.category !== "owner") return no("money that left can't be income");
  if (l[0]!.direction === "credit" && !IN.has(a.category)) return no("money that came in is filed as a cost");
  const mine = e.before.filter((x) => x.payee === payeeOf(l[0]!.summary) && x.direction === l[0]!.direction);
  if (mine.some((x) => x.category !== a.category)) return no("a person has filed this payee under another category");
  const most = Math.max(0, ...mine.map((x) => x.amountPkr));
  if (most && l[0]!.amountPkr > most * UNUSUAL) return no(`it is more than ${UNUSUAL} times the largest amount filed for this payee`);
  return { verdict: "pass" };
}
