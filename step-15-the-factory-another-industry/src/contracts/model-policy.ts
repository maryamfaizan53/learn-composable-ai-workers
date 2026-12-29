// The model policy, version 1 (step 12): which provider may see which kind of a company's data. It is read before capability and
// before cost, and a class nobody wrote a line for may go nowhere.
import { z } from "zod";
import { Org } from "./tenant-envelope.ts";

export const MODEL_POLICY_VERSION = 1;
export const DATA_CLASSES = [
  "balances", // what is in the bank, payroll, what a payment leaves
  "bills", // suppliers, invoice numbers, amounts, dates
  "messages", // what suppliers write
  "private-calendar", // her own entries, beside the business ones
  "customer-names", // who owes a shop, masked or not
  "claims", // step 15: a health panel's name, how many sessions, amounts, dates
  "patients", // who was treated, and when
  "clinical-notes", // why, and what was found
] as const;
export const DataClass = z.enum(DATA_CLASSES);
export type DataClass = z.infer<typeof DataClass>;

/** Classes that came after version 1 was signed by somebody. */
const LATER: ReadonlySet<string> = new Set(["claims", "patients", "clinical-notes"]);
const ProviderName = z.string().regex(/^[a-z][a-z0-9-]{1,40}$/);
export const ModelPolicy = z.strictObject({
  schema: z.literal(MODEL_POLICY_VERSION),
  org: Org,
  version: z.number().int().positive(),
  /** Every class has a line, also when it is empty: that one stays with code. A class a policy is too old to know goes nowhere. */
  providers: z.strictObject(Object.fromEntries(DATA_CLASSES.map((c) => [c, LATER.has(c) ? z.array(ProviderName).default([]) : z.array(ProviderName)])) as unknown as Record<DataClass, z.ZodType<string[]>>),
});
export type ModelPolicy = z.infer<typeof ModelPolicy>;

/** The providers that may see every class a request carries. No class known: none. */
export function mayGoTo(p: ModelPolicy, classes: readonly DataClass[]): string[] {
  if (!classes.length) return [];
  return p.providers[classes[0]].filter((x) => classes.every((c) => p.providers[c].includes(x)));
}
/** The classes that keep a provider out, for the words of a refusal. */
export const keptFrom = (p: ModelPolicy, classes: readonly DataClass[], provider: string): DataClass[] => classes.filter((c) => !p.providers[c].includes(provider));
