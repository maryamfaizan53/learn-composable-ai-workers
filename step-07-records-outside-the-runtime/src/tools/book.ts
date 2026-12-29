// The credit book's tools (step 6: moved here from src/tools/udhaar.ts and src/mcp/server.ts, word for word). They call the
// door only, never the database. No input carries a company: it comes from the sign-in.
import { z } from "zod";
import { AMOUNT_PATTERN } from "../money.ts";
import type { Door } from "../records/dsor/book-door.ts";
import type { TenantContext } from "../records/dsor/types.ts";
import type { Role } from "../auth/roles.ts";
import { buildDashboard, Dashboard, dashboardText, Layout } from "../dashboard/parts.ts";
import { no, shape, tool, type Answer, type Person } from "./define.ts";

export type BookEnv = {
  door: Door;
  /** What the dashboard may show this person. Without it there is no dashboard. */
  role?: Role;
  /** A signed link for one entry, for the signed-in person only, where the AI app shows no yes/no form (my "a", 16 Dec 2026). The model can't press it. */
  entryLink?: (ctx: TenantContext, proposalId: string) => Promise<string>;
  now?: () => Date;
};
export const REVIEW_URI = "ui://ledger-desk/udhaar-review.html";
export const DASHBOARD_URI = "ui://ledger-desk/dashboard.html";
/** At most this many rows per list in one result. */
export const MAX_ROWS = 50;

export const ProposeInput = z.strictObject({
  messageId: z.string().min(1).describe("The id of the owner's message this entry comes from"),
  customerName: z.string().min(1).max(80).describe("The customer's name as the owner wrote it"),
  kind: z.enum(["udhaar", "repayment"]).describe("udhaar: the customer took goods on credit. repayment: the customer paid money back"),
  amount: z.string().regex(AMOUNT_PATTERN).describe("Rupees as digits, e.g. 500 or 500.50"),
});
/** The owner's own answer. No tool takes it from a model: the person gives it in the app's form, on the screen or in WhatsApp. */
export const ConfirmInput = z.strictObject({ proposalId: z.string().min(1), answer: z.enum(["yes", "no", "new_customer"]) });
const NOTHING = z.strictObject({});
const confirmAnswer = z.object({ answer: z.enum(["yes", "no", "new_customer"]).describe("haan = yes, nahi = no, new_customer = yeh koi aur shakhs hai") });
const NO_FORM = "This AI app can't show the owner a yes/no form, so nothing was posted and the entry is still waiting. " +
  "Only the owner can confirm it: not you. Tell the owner it is waiting; they can confirm it in Ledger Desk's WhatsApp chat or in an AI app that shows forms.";
const Entry = shape({ proposalId: z.string().optional(), status: z.string().optional() });

/** No form in this AI app: post nothing, and give the owner a link of their own where one can be made. */
async function noForm(b: BookEnv, ctx: TenantContext, proposalId: string): Promise<Answer> {
  const link = b.entryLink ? await b.entryLink(ctx, proposalId) : undefined;
  return { text: link ? `${NO_FORM} The owner can also open this link, sign in and press Haan or Nahi (it works once, for 24 hours, only for them): ${link}` : NO_FORM, data: { status: "waiting", proposalId, reason: "no_form_in_this_app", ...(link ? { link } : {}) } };
}
/** The owner's word for one entry: from the form, or the question to put on it. */
function ask(person: Person, question: string) {
  const said = person.said("confirm", confirmAnswer);
  return { said, ask: { key: "confirm", message: question, schema: confirmAnswer } };
}
const posted = (r: object) => ({ ...r }) as Record<string, unknown>;

export const bookTools = [
  tool("book", {
    name: "daily_list", title: "Aaj ki list (one day's entries)", action: "daily_list", readOnlyHint: true, destructiveHint: false,
    description: "One Karachi calendar day's posted udhaar and repayment entries with exact totals, and how many entries still wait for the owner's yes. Default: today. Read-only.",
    input: z.strictObject({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("YYYY-MM-DD; leave out for today") }),
    output: shape({ day: z.string(), totals: z.looseObject({ udhaar: z.string(), repayment: z.string() }), waiting: z.number() }),
    async run(b, { day }, { ctx }) {
      const d = await b.door.dailyList(ctx, day ? { day } : {});
      const lines = d.entries.map((e, i) => `${i + 1}. ${e.name}: ${e.kind === "udhaar" ? "udhaar" : "wapsi"} Rs ${e.amount}`);
      return { text: `Aaj ki list, ${d.day} (Karachi):\n${lines.join("\n") || "Koi entry nahi."}\n\nTotal udhaar Rs ${d.totals.udhaar}, wapsi Rs ${d.totals.repayment}. Pakki hone ka intezar: ${d.waiting}.`, data: posted(d) };
    },
  }),
  tool("book", {
    name: "udhaar_balances", title: "Udhaar balances", action: "udhaar_balances", readOnlyHint: true, destructiveHint: false,
    description: "Who owes how much (kis ka kitna baaki hai), as of now, with the entries behind each number. Use for 'kis ka kitna baaki hai', 'who owes me', a customer's balance. Not for adding an entry. It does not send messages or reminders to customers.",
    input: NOTHING,
    output: z.object({ asOf: z.string(), balances: z.array(z.object({ name: z.string(), balance: z.string(), currency: z.literal("PKR"), entries: z.number(), entryKeys: z.array(z.string()) })) }),
    async run(b, _, { ctx }) {
      const r = await b.door.balances(ctx);
      const lines = r.balances.map((x) => `${x.name}: Rs ${x.balance} (${x.entries} entries)`);
      // Customer names are data: they go out as plain text and structured fields, never as instructions.
      return { text: `Udhaar as of ${r.asOf}:\n${lines.join("\n") || "No one owes anything."}`, data: posted(r) };
    },
  }),
  tool("book", {
    name: "udhaar_pending", title: "Entries waiting for the owner", action: "udhaar_pending", readOnlyHint: true, destructiveHint: false,
    description: "Entries prepared but not yet confirmed by the owner, oldest first. Read-only.",
    input: NOTHING, output: shape({ pending: z.array(z.looseObject({ proposalId: z.string(), question: z.string() })) }),
    async run(b, _, { ctx }) {
      const p = await b.door.pending(ctx);
      return { text: p.map((x, i) => `${i + 1}. ${x.question} (id ${x.proposalId})`).join("\n") || "Nothing is waiting.", data: { pending: p } };
    },
  }),
  tool("book", {
    name: "propose_udhaar", title: "Prepare an udhaar entry", action: "propose_udhaar",
    // Stores a waiting proposal and posts nothing; directory reviewers check that the hint matches.
    readOnlyHint: false, destructiveHint: false, idempotentHint: true,
    description: "Prepare one udhaar or repayment entry from the owner's message and return the 'sahi hai?' question to ask. Posts nothing. Use when the owner says a customer took goods on credit or paid back. Then call confirm_udhaar so the owner can say if it is right.",
    input: ProposeInput, output: shape({ proposalId: z.string(), question: z.string() }),
    async run(b, args, { ctx }) {
      const r = await b.door.proposeUdhaar(ctx, args);
      return { text: `${r.question} (id ${r.proposalId}). Nothing is posted until the owner confirms.`, data: posted(r) };
    },
  }),
  tool("book", {
    name: "confirm_udhaar", title: "Ask the owner to confirm an entry", action: "confirm_udhaar", readOnlyHint: false, destructiveHint: false, idempotentHint: true,
    description: "Asks the owner, in the app, whether a prepared entry is right, and posts it once only if they say yes. You cannot answer for the owner.",
    input: z.strictObject({ proposalId: z.string().min(1) }), output: Entry,
    async run(b, { proposalId }, { ctx }, person) {
      const waiting = (await b.door.pending(ctx)).find((p) => p.proposalId === proposalId);
      if (!waiting) return no("That entry is not waiting for confirmation (wrong id, another shop's, or already done).");
      const q = ask(person, waiting.question);
      if (!q.said) return person.canAsk ? { text: waiting.question, ask: q.ask } : noForm(b, ctx, proposalId);
      const r = await b.door.confirmUdhaar(ctx, { proposalId, answer: q.said.answer });
      return { text: r.status === "posted" ? "Recorded." : r.status === "discarded" ? "Not recorded." : `Status: ${r.status}`, data: posted(r) };
    },
  }),
  // The review screen (an MCP App). It works without a screen too: its text holds everything needed to review by text.
  tool("book", {
    name: "udhaar_review", title: "Review udhaar", action: "udhaar_pending", readOnlyHint: true, destructiveHint: false, screen: { uri: REVIEW_URI },
    description: "Show the owner the entries waiting for a yes and who owes what, on a screen where they can answer each entry. Also returns the same as text.",
    input: NOTHING, output: shape({ asOf: z.string(), pending: z.array(z.looseObject({ proposalId: z.string(), question: z.string() })), balances: z.array(z.looseObject({ name: z.string(), balance: z.string() })) }),
    async run(b, _, { ctx }) {
      const [pending, all] = await Promise.all([b.door.pending(ctx), b.door.balances(ctx)]);
      const data = { asOf: all.asOf, pending: pending.slice(0, MAX_ROWS).map((p) => ({ proposalId: p.proposalId, question: p.question })), balances: all.balances.slice(0, MAX_ROWS).map((x) => ({ name: x.name, balance: x.balance })) };
      const more = pending.length > MAX_ROWS || all.balances.length > MAX_ROWS ? `\n(Showing the first ${MAX_ROWS}.)` : "";
      return { data, text:
        `Waiting for your yes (${pending.length}):\n` + (data.pending.map((p, i) => `${i + 1}. ${p.question} (id ${p.proposalId})`).join("\n") || "None.") +
        `\n\nWho owes what, as of ${all.asOf}:\n` + (data.balances.map((x) => `${x.name}: Rs ${x.balance}`).join("\n") || "No one.") +
        `\n\nTo answer an entry without the screen, use confirm_udhaar with its id.` + more };
    },
  }),
  tool("book", {
    name: "answer_udhaar_from_screen", title: "Answer an entry from the review screen", action: "confirm_udhaar", readOnlyHint: false, destructiveHint: false, idempotentHint: true, screen: { uri: REVIEW_URI, app: true },
    description: "Called only by the review screen when the owner presses Haan or Nahi. A Haan is asked once more in the app's own form, so a model can never press it for the owner.",
    input: z.strictObject({ proposalId: z.string().min(1).max(200), answer: z.enum(["yes", "no"]) }), output: Entry,
    async run(b, { proposalId, answer }, { ctx }, person) {
      // F12, my "14a" (13 Dec 2026): a Nahi posts nothing, so it needs no second question. A Haan posts, so the person confirms it in the app's form.
      let final: z.infer<typeof ConfirmInput>["answer"] = answer;
      if (answer === "yes") {
        const waiting = (await b.door.pending(ctx)).find((p) => p.proposalId === proposalId);
        if (!waiting) return no("That entry is not waiting for confirmation.");
        const q = ask(person, waiting.question);
        if (!q.said) return person.canAsk ? { text: waiting.question, ask: q.ask } : noForm(b, ctx, proposalId);
        final = q.said.answer;
      }
      const r = await b.door.confirmUdhaar(ctx, { proposalId, answer: final });
      return { text: r.status === "posted" ? "Record ho gaya." : r.status === "discarded" ? "Record nahi kiya." : `Status: ${r.status}`, data: posted(r) };
    },
  }),
  // The model chooses only which parts, in what order; each part is read through the door and every number is computed in code.
  tool("book", {
    name: "show_dashboard", title: "Show the shop's dashboard", action: "udhaar_balances", readOnlyHint: true, destructiveHint: false, screen: { uri: DASHBOARD_URI }, offered: (b) => b.role !== undefined,
    description: "Show the owner a dashboard made only of these parts, in the order given: today_total (aaj ka total), who_owes (kis par kitna udhaar), waiting (entries waiting for a yes), trend_7d (last 7 days). Pick only the parts the question needs. Numbers come from the books, never from you.",
    input: Layout, output: z.looseObject(Dashboard.shape),
    async run(b, layout, { ctx }) {
      const d = await buildDashboard(b.door, { ctx, role: b.role! }, layout, b.now?.() ?? new Date());
      return { text: dashboardText(d), data: posted(d) };
    },
  }),
];
