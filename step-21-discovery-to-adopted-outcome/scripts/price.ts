// Step 20: what one accepted close costs, what the price leaves, and what happens when fewer closes are accepted. Pure sums over
// handover/price.yaml; `npm run price` writes handover/PRICE.md.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { z } from "zod";

const Known = z.strictObject({ value: z.number().positive(), known: z.enum(["decided", "documented", "counted", "measured", "estimate"]), from: z.string().min(1) });
const Tokens = z.strictObject({ in: z.number().positive(), out: z.number().positive() });
const Runtime = z.strictObject({ name: z.string(), usd_in: z.number().positive(), usd_out: z.number().positive(), idle_week_usd: z.number().positive(), from: z.string() });
export const PriceInput = z.strictObject({
  version: z.literal(1), usd_to_pkr: Known, client: z.strictObject({ name: z.string(), branches: z.number().int().positive(), simulation: z.literal(true) }),
  price: z.strictObject({ month_per_branch_pkr: Known.extend({ value: z.number().nonnegative() }), accepted_close_pkr: Known, early_discount_percent: Known }), acceptance_percent: Known,
  month: z.strictObject({ briefs: Known, sorted: Known, drafts: Known, repeats: Known, runtime_pkr: Known, computer_pkr: Known }),
  tokens: z.strictObject({ brief: Tokens, sorted: Tokens, drafts: Tokens }),
  runtimes: z.strictObject({ "pi-durable": Runtime, "claude-managed-agents": Runtime }),
  people: z.strictObject({ rate_pkr_hour: Known, support_hours_per_branch: Known, rework_hours_per_refused_close: Known }),
});
export type PriceInput = z.infer<typeof PriceInput>;
export type RuntimeId = keyof PriceInput["runtimes"];
export const loadPrice = (): PriceInput => PriceInput.parse(parse(readFileSync(new URL("../handover/price.yaml", import.meta.url), "utf8")));

/** One branch, one month, in rupees. `models` multiplies the model's price; `accepted` is a share of the closes. */
export function branchMonth(i: PriceInput, on: RuntimeId, o: { accepted?: number; models?: number } = {}) {
  const r = i.runtimes[on], m = i.month, accepted = o.accepted ?? i.acceptance_percent.value / 100;
  const ask = (n: number, t: { in: number; out: number }) => (n * (t.in * r.usd_in + t.out * r.usd_out)) / 1e6;
  const model = (ask(m.briefs.value, i.tokens.brief) + ask(m.sorted.value, i.tokens.sorted) + ask(m.drafts.value, i.tokens.drafts)) * m.repeats.value * i.usd_to_pkr.value * (o.models ?? 1);
  const idle = r.idle_week_usd * (52 / 12) * i.usd_to_pkr.value * (o.models ?? 1), rate = i.people.rate_pkr_hour.value;
  const support = i.people.support_hours_per_branch.value * rate, rework = (1 - accepted) * i.people.rework_hours_per_refused_close.value * rate;
  const cost = model + idle + m.runtime_pkr.value + m.computer_pkr.value + support + rework;
  const income = i.price.month_per_branch_pkr.value + accepted * i.price.accepted_close_pkr.value * (1 - i.price.early_discount_percent.value / 100);
  return { accepted, model, idle, runtime: m.runtime_pkr.value, computer: m.computer_pkr.value, support, rework, cost, perAccepted: cost / accepted, income, left: income - cost, margin: (income - cost) / income };
}
const rs = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 0 }), pct = (n: number) => `${(n * 100).toFixed(1)}%`;

export function page(i: PriceInput): string {
  const pi = branchMonth(i, "pi-durable"), cl = branchMonth(i, "claude-managed-agents"), low = i.acceptance_percent.value / 100 - 0.05;
  const none = branchMonth(i, "pi-durable", { accepted: 0 });
  const [pl, cll] = [branchMonth(i, "pi-durable", { accepted: low }), branchMonth(i, "claude-managed-agents", { accepted: low })];
  const row = (what: string, f: (b: typeof pi) => string) => `| ${what} | ${f(pi)} | ${f(cl)} |`;
  const known = [["The rate for a dollar", i.usd_to_pkr], ["Fee for each branch, a month", i.price.month_per_branch_pkr], ["Price of an accepted close", i.price.accepted_close_pkr], ["Discount for paying early, percent", i.price.early_discount_percent], ["Closes accepted, percent", i.acceptance_percent],
    ["Briefs", i.month.briefs], ["Mails and rows that a model sorts", i.month.sorted], ["Drafting requests", i.month.drafts], ["Requests asked again, as a factor", i.month.repeats], ["Runtime, Rs", i.month.runtime_pkr], ["The worker's computer, Rs", i.month.computer_pkr],
    ["An hour of a person, Rs", i.people.rate_pkr_hour], ["Support for each branch, hours", i.people.support_hours_per_branch], ["A refused close done again, hours", i.people.rework_hours_per_refused_close]] as const;
  return `# The price of a worker that is handed over

Written by \`npm run price\` from [price.yaml](price.yaml). Don't edit it by hand. I chose the price on 30 December 2026. The estimates under it are Claude's, and mine to correct.

**Read this first.** No client has paid, no real close has been accepted, and nobody has timed the support. So every total here is an **estimate**. ${i.client.name} is made up.

## What the client pays

${i.price.month_per_branch_pkr.value === 0 ? "- No monthly fee." : `- Rs ${rs(i.price.month_per_branch_pkr.value)} a month for each branch, whether a close is accepted or not.`}
- Rs ${rs(i.price.accepted_close_pkr.value)} for each month-end close that the client's accountant accepts. A close that is sent back costs nothing until it is accepted.
- ${i.price.early_discount_percent.value} percent less on a close that is paid within five days.

For ${i.client.branches} branches with every close accepted, that is Rs ${rs(i.client.branches * (i.price.month_per_branch_pkr.value + i.price.accepted_close_pkr.value))} a month before the discount.

## One branch, one month

At ${i.acceptance_percent.value} closes accepted in a hundred, in rupees:

| | Pi Durable | Claude Managed Agents |
| --- | --- | --- |
${row("Model, for the month's work", (b) => rs(b.model))}
${row("Idle: looking and finding nothing", (b) => rs(b.idle))}
${row("Runtime and database", (b) => rs(b.runtime))}
${row("The worker's computer, for the close", (b) => rs(b.computer))}
${row("My support", (b) => rs(b.support))}
${row("Closes done again", (b) => rs(b.rework))}
${row("**Cost**", (b) => `**${rs(b.cost)}**`)}
${row("**Cost of one accepted close**", (b) => `**${rs(b.perAccepted)}**`)}
${row("Paid by the client, with the discount", (b) => rs(b.income))}
${row("**Left for me**", (b) => `**${rs(b.left)}** (${pct(b.margin)})`)}

Each made-up company runs on Pi Durable today ([CHOICE.md](../CHOICE.md)), so the first column is theirs. My own time is the largest cost in both, and it is the number I know least about.

## If five fewer closes in a hundred are accepted

| | Left for me now | Left at ${Math.round(low * 100)} percent | Change |
| --- | --- | --- | --- |
| Pi Durable | ${rs(pi.left)} (${pct(pi.margin)}) | ${rs(pl.left)} (${pct(pl.margin)}) | −${rs(pi.left - pl.left)} |
| Claude Managed Agents | ${rs(cl.left)} (${pct(cl.margin)}) | ${rs(cll.left)} (${pct(cll.margin)}) | −${rs(cl.left - cll.left)} |

**A month in which no close is accepted:** a branch pays Rs ${rs(none.income)}, and it still costs me about Rs ${rs(none.cost)} on Pi Durable, most of it hours to do the close again.

Each close that is refused loses its price and takes hours to do again. The model is a small part of that.

## Where each number came from

| Number | Value | How it is known | From |
| --- | --- | --- | --- |
${known.map(([n, k]) => `| ${n} | ${k.value} | ${k.known} | ${k.from} |`).join("\n")}

## What isn't in it

- Tax, and the fee of a payment provider.
- Finding the client, and the two weeks side by side.
- The time of the client's own people.
`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(new URL("../handover/PRICE.md", import.meta.url), page(loadPrice())); console.log("handover/PRICE.md written"); }
