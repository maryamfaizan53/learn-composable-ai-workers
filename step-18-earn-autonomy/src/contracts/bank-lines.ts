// Bank lines and their categories (step 18): what the doer proposes, what the verifier answers, and what a person's yes covers.
import { z } from "zod";

/** The bakery's categories. PROVISIONAL (Claude's): Imran's own list of accounts replaces it. */
export const CATEGORIES = ["ingredients", "packaging", "wages", "rent", "utilities", "repairs", "fuel", "bank-fees", "tax", "owner", "sales", "other-income"] as const;
export const Category = z.enum(CATEGORIES);
export type Category = z.infer<typeof Category>;

export const FiledLine = z.strictObject({ line: z.string().min(1).max(200), category: Category, amount_pkr: z.number().int().nonnegative(), direction: z.enum(["debit", "credit"]) });
export type FiledLine = z.infer<typeof FiledLine>;
/** One list that a person says yes to: every line of it, exactly as she saw it. */
export const FileLines = z.strictObject({ lines: z.array(FiledLine).min(1).max(50) })
  .refine((x) => new Set(x.lines.map((l) => l.line)).size === x.lines.length, "one line twice");
export type FileLines = z.infer<typeof FileLines>;

/** The doer's answer. Not sure is an answer: such a line always goes to a person. */
export const Proposal = z.strictObject({ category: Category.nullable(), sure: z.boolean(), because: z.string().min(1).max(200) })
  .refine((p) => !p.sure || p.category !== null, "sure of nothing");
export type Proposal = z.infer<typeof Proposal>;
/** The verifier's answer. "pass" says that it found nothing wrong. It gives no right to act. */
export const Verdict = z.discriminatedUnion("verdict", [z.strictObject({ verdict: z.literal("pass") }), z.strictObject({ verdict: z.literal("block"), why: z.string().min(1).max(200) })]);
export type Verdict = z.infer<typeof Verdict>;
