// The clinic's figures, worked out by code from its own records (step 15): sessions, payments, claims, and what a panel's file
// says it paid. A session's row also holds the patient's name and notes. Nothing here gives them back, so nothing after it has them.
import { addDays, pakistanDate } from "../money/index.ts";

export type Row = { source_id: string; at: string; summary: string; kind?: string; [field: string]: unknown };
export type Session = { id: string; date: string; state: string; payer: string; fee: number };
export type Panel = { id: string; name: string; domain: string; dueDay: number; payableDays: number };
export type Claim = { source: string; panel: string; month: string; sentOn: string | null; lines: { session: string; amount: number }[] };
export type ClinicBooks = { sessions: Session[]; paid: ReadonlySet<string>; panels: Panel[]; claims: Claim[] };

const text = (x: unknown) => (typeof x === "string" ? x : "");
/** Whole rupees or nothing: a figure that can't be read is never taken for zero. */
export function rupeesOf(x: unknown): number {
  if (typeof x !== "number" || !Number.isInteger(x) || x < 0) throw new Error("an amount in the records isn't whole rupees");
  return x;
}
/** The newest version of each row that had arrived by then. */
export function latest(rows: readonly Row[], asOf: string): Row[] {
  const m = new Map<string, Row>();
  for (const r of [...rows].filter((x) => Date.parse(x.at) <= Date.parse(asOf)).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) m.set(r.source_id, r);
  return [...m.values()];
}

export function clinicBooks(rows: readonly Row[], asOf: string): ClinicBooks {
  const now = latest(rows, asOf), of = (k: string) => now.filter((r) => r.kind === k);
  return {
    sessions: of("session").map((r) => ({ id: r.source_id, date: text(r.date), state: text(r.state), payer: text(r.payer), fee: rupeesOf(r.fee_pkr) })),
    paid: new Set(of("bank_row").filter((r) => r.direction === "credit" && text(r.session)).map((r) => text(r.session))),
    panels: of("panel").map((r) => ({ id: text(r.panel), name: text(r.name), domain: text(r.domain).toLowerCase(), dueDay: rupeesOf(r.due_day), payableDays: rupeesOf(r.payable_days) })),
    claims: of("claim").map((r) => ({ source: r.source_id, panel: text(r.panel), month: text(r.month), sentOn: text(r.sent_on) || null, lines: (r.lines as { session: string; amount_pkr: number }[]).map((l) => ({ session: l.session, amount: rupeesOf(l.amount_pkr) })) })),
  };
}

export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
export const rs = (n: number) => `Rs ${n.toLocaleString("en-US")}`;
const NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthName = (m: string) => `${NAMES[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
export const monthBefore = (day: string) => addDays(`${day.slice(0, 7)}-01`, -1).slice(0, 7);

/** The completed sessions a panel covers in one month: the claim, and nothing else. */
export const claimable = (b: ClinicBooks, panel: string, month: string): Session[] =>
  b.sessions.filter((s) => s.payer === panel && s.state === "completed" && s.date.startsWith(`${month}-`)).sort((x, y) => (x.id < y.id ? -1 : 1));
/** The last day a panel takes the claim for a month: a day of the month after it. */
export const dueOf = (p: Panel, month: string) => `${addDays(`${month}-28`, 4).slice(0, 7)}-${String(p.dueDay).padStart(2, "0")}`;

export type Remittance = { month: string; lines: { session: string; paid: number }[]; /** How many lines carry a note. What a note says is for a person; no code and no model acts on it. */ notes: number };
/** A panel's CSV, read strictly: a file in any other shape is no remittance, and nothing in it is guessed. */
export function remittanceOf(csv: string): Remittance | undefined {
  const [head, ...rest] = csv.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  if (head?.trim() !== "session,month,paid_pkr,note" || !rest.length) return undefined;
  const lines: Remittance["lines"] = [], months = new Set<string>();
  let notes = 0;
  for (const l of rest) {
    const m = /^([a-z]{2}-ses-[0-9-]+),(\d{4}-\d{2}),(\d{1,7}),(.*)$/.exec(l);
    if (!m) { if (/^,,,/.test(l)) { notes++; continue; } return undefined; }
    lines.push({ session: m[1]!, paid: Number(m[3]) });
    months.add(m[2]!);
    if (m[4]!.trim()) notes++;
  }
  return months.size === 1 && new Set(lines.map((x) => x.session)).size === lines.length ? { month: [...months][0]!, lines, notes } : undefined;
}
/** What a panel left out or paid less of, session by session. A line for a session that isn't in the claim is an error of the file. */
export function against(c: Claim, r: Remittance) {
  const paid = new Map(r.lines.map((l) => [l.session, l.paid])), known = new Set(c.lines.map((l) => l.session));
  return {
    claimed: sum(c.lines.map((l) => l.amount)), paid: sum(r.lines.map((l) => l.paid)),
    short: c.lines.filter((l) => (paid.get(l.session) ?? 0) < l.amount).map((l) => ({ session: l.session, claimed: l.amount, paid: paid.get(l.session) ?? 0 })),
    strangers: r.lines.filter((l) => !known.has(l.session)).map((l) => l.session),
  };
}
/** The panel a verified sender writes for. A name in the text is never looked at. */
export const panelOf = (b: ClinicBooks, from: string) => b.panels.find((p) => p.domain && from.toLowerCase().endsWith(`@${p.domain}`));

export type Aged = { claim: Claim; panel: Panel; days: number; open: number; until: string };
/** Claims that were sent more than so many days ago and aren't paid in full by the panels' own files. */
export function aged(b: ClinicBooks, mail: readonly Row[], asOf: string, after: number): Aged[] {
  const today = pakistanDate(asOf), day = (d: string) => Date.parse(`${d}T00:00:00Z`) / 86_400_000;
  return b.claims.flatMap((c) => {
    const panel = b.panels.find((p) => p.id === c.panel);
    if (!c.sentOn || !panel) return [];
    const files = latest(mail, asOf).filter((m) => panelOf(b, text(m.from))?.id === panel.id).map((m) => remittanceOf(text(m.content))).filter((r) => r?.month === c.month);
    const paid = new Map<string, number>();
    for (const l of files.flatMap((f) => f!.lines)) paid.set(l.session, Math.max(paid.get(l.session) ?? 0, l.paid));
    const open = sum(c.lines.map((l) => Math.max(0, l.amount - (paid.get(l.session) ?? 0)))), days = day(today) - day(c.sentOn);
    return open > 0 && days > after ? [{ claim: c, panel, days, open, until: addDays(c.sentOn, panel.payableDays) }] : [];
  });
}
