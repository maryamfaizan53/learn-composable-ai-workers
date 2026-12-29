// The doer: which category a bank line belongs to, from how a person filed the same payee before. No model reads the line, so what
// a stranger writes into a payment's text can't talk anybody into anything. One earlier time isn't a habit.
import type { Category, Proposal } from "../../contracts/bank-lines.ts";

export type Line = { id: string; at: string; summary: string; direction: "debit" | "credit"; amountPkr: number };
/** How a person filed one line: her own answer, never the worker's. */
export type Earlier = { payee: string; direction: "debit" | "credit"; category: Category; amountPkr: number; at: string };

/** The payee, as the bank writes it, without the amounts, dates and numbers that change every time. */
export const payeeOf = (summary: string): string =>
  summary.normalize("NFKC").toLowerCase().replace(/\b[a-z]*[-/]?\d[\d,./:-]*\b/g, " ").replace(/[^\p{L} ]+/gu, " ").replace(/\b(debit|credit|payment|paid|bank|transfer|of|for|to|from|an?|the|rs|pkr)\b/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "(no name)";

export const SURE_AFTER = 2;
export function propose(l: Line, before: readonly Earlier[]): Proposal {
  const same = before.filter((e) => e.payee === payeeOf(l.summary) && e.direction === l.direction), last = same.at(-1);
  if (!last) return { category: null, sure: false, because: "nobody here has filed this payee before" };
  const other = same.find((e) => e.category !== last.category);
  if (other) return { category: last.category, sure: false, because: `this payee was filed as ${other.category} and as ${last.category}` };
  if (same.length < SURE_AFTER) return { category: last.category, sure: false, because: `filed once before, as ${last.category}` };
  return { category: last.category, sure: true, because: `filed ${same.length} times before, always as ${last.category}` };
}
