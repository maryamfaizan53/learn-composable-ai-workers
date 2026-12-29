// The worker's own view of its sources: four read-only tools over the mailbox, the bank feed, the calendar and the documents.
// The sources are somebody else's MCP servers (here the sandbox), with words of their own. This file is the only place that
// says what a model of ours is told about them. The clock is the worker's, never the model's.
import { z } from "zod";
import type { SourceItem, SourcesClient, SourceTool } from "../sources/client.ts";
import { tool, type Tool } from "./define.ts";

export type SourcesEnv = { client: Pick<SourcesClient, "call">; asOf: string };
const fmt = (items: SourceItem[]) =>
  items.length === 0
    ? "Nothing found."
    : items.map((i) => `[${i.source_id}] ${i.at}\n${JSON.stringify({ ...i, content: undefined })}\n${i.content ?? ""}`).join("\n---\n");

/**
 * What the documents say must be paid, added up by code. In the 23 Dec 2026 recording the model read every document and
 * still left an invoice out of "is payroll covered?", so the sum is no longer left to it. Only invoices and payroll
 * count: the payment run repeats its invoices, and the forecast is money coming in.
 */
export function paymentsDue(documents: SourceItem[]): string {
  const all = documents
    .filter((d) => /^# (Invoice|Payroll)\b/.test(d.content ?? ""))
    .map((d) => ({ id: d.source_id, date: d.due as string | undefined, amount: d.amount as { amount: number; currency: string } | undefined }))
    .filter((d): d is { id: string; date: string; amount: { amount: number; currency: string } } => !!d.date && !!d.amount)
    .sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? -1 : 1));
  if (!all.length) return "";
  const due = all.filter((d) => d.amount.currency === "PKR");
  const n = (x: number) => x.toLocaleString("en-US");
  const lines = [...new Set(due.map((d) => d.date))].map((date) => {
    const by = due.filter((d) => d.date <= date);
    return `- due on or before ${date}: ${by.map((d) => `${n(d.amount.amount)} [${d.id}]`).join(" + ")}${by.length > 1 ? ` = ${n(by.reduce((s, d) => s + d.amount.amount, 0))}` : ""}`;
  });
  for (const d of all) if (d.amount.currency !== "PKR") lines.push(`- not in these sums, another currency: ${d.amount.currency} ${n(d.amount.amount)} due ${d.date} [${d.id}]`);
  return `\n---\nAdded up by code from the invoices and payroll in the folder (rupees). Whether a payment is covered depends on all of these, not on that payment alone:\n${lines.join("\n")}`;
}

/** Some models write null for a field they leave empty. It means the same, so it is no reason to lose the run. */
const optional = (max: number) => z.string().max(max).nullish();
const source = <I extends z.ZodObject>(name: SourceTool, title: string, description: string, input: I): Tool =>
  tool("sources", {
    name, title, description, input, action: name, readOnlyHint: true, destructiveHint: false,
    output: z.object({ as_of: z.string(), source_ids: z.array(z.string()) }),
    async run(s, given) {
      const args = Object.fromEntries(Object.entries(given).filter(([, v]) => v !== null && v !== undefined)) as { source_id?: string };
      const read = (a: object) => s.client.call(name, { ...a, as_of: s.asOf });
      let items = await read(args), before = "", after = "";
      if (name === "documents_read") {
        const all = args.source_id ? await read({}) : items;
        // A guessed ID used to answer "Nothing found.", which reads as "there is no such document": on 23 Dec 2026 a run
        // guessed twice and spent its six turns. Say the ID is wrong and give what there is.
        if (args.source_id && !items.length && all.length) {
          before = `No document has the ID "${args.source_id}". These are all the documents:\n`;
          items = all;
        }
        after = paymentsDue(all);
      }
      return { text: before + fmt(items) + after, data: { as_of: s.asOf, source_ids: items.map((i) => i.source_id) } };
    },
  });

export const sourceTools = [
  source("mail_search", "Search the mailbox", "Search the mailbox (supplier invoices and messages). Optional text to match.", z.strictObject({ query: optional(200) })),
  source("bank_transactions", "Bank feed", "The bank feed: opening balance, debits and credits, with the balance after each.", z.strictObject({})),
  source("calendar_list", "Calendar", "Calendar entries: payment runs, close deadlines, the owner's own entries.", z.strictObject({})),
  source("documents_read", "Documents", "Documents: invoices, the payment run, payroll, the cash forecast, open close questions. Call it with no input to list them all; give a source ID such as sb-doc-... (never an invoice number) to read one.", z.strictObject({ source_id: optional(100) })),
];
