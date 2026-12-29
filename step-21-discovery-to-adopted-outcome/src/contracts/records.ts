// The contracts of the case file and the business record, version 1 (step 7). Both live in src/records/ssor/ and name no runtime.
import { z } from "zod";
import { MadeBy } from "./command.ts";

/** One line of a case file. Lines are only added; a correction names the line it takes the place of. */
export const CaseRecord = z.strictObject({
  id: z.string().min(1),
  matterId: z.string().min(1),
  type: z.enum(["episode", "claim", "decision"]),
  /** Set by code from where it came: a system, a person with authority, anyone else, or a model. */
  origin: z.enum(["observed", "confirmed", "reported", "inferred"]),
  body: z.record(z.string(), z.unknown()),
  validAt: z.iso.datetime({ offset: true }),
  recordedAt: z.iso.datetime({ offset: true }),
  supersedes: z.string().min(1).optional(),
  recordedBy: z.string().min(1),
  /** "unknown" only on lines written before this step. */
  ...MadeBy.shape,
});
export type CaseRecord = z.infer<typeof CaseRecord>;

/** What the worker wakes up to: one fact it may act on, and the revision it is at. */
export const BusinessEntry = z.strictObject({
  /** `task:<id>`, `entry:<id>` (a line for the credit book) or `shop-rules:<company>`. */
  subject: z.string().regex(/^(task|entry|shop-rules):./),
  revision: z.number().int().min(1),
  state: z.string().min(1),
  /** What made this revision, in the record's own words. */
  reason: z.string().min(1),
});
export type BusinessEntry = z.infer<typeof BusinessEntry>;
