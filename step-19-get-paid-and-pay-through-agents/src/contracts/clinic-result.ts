// What a clinic's billing desk hands over, version 1 (step 15). The envelope around it is run-result.ts's, the same for every
// worker. Every sum says that code worked it out: a model's sum has no field to go in. No patient is named anywhere in it.
import { z } from "zod";
import { Version } from "./role-contract.ts";

const Id = z.string().min(1).max(200), Rupees = z.number().int();
const Source = z.string().regex(/^[a-z]{2}-[a-z0-9-]+$/, "a source ID from the records");
/** A month of sessions, written 2027-02. */
export const Month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const ByCode = z.strictObject({ pkr: Rupees.nonnegative(), by: z.literal("code") });

const Claim = z.strictObject({
  task: Id, revision: z.number().int().positive(),
  panel: Id, month: Month, sessions: z.number().int().positive(), total: ByCode,
  /** The last day the panel takes it. */
  due: z.iso.date(),
  rules: z.array(z.strictObject({ id: Id, version: Version })).min(1),
});
const Short = z.strictObject({ session: Source, claimed: ByCode, paid: ByCode });

export const ClinicBillingResult = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("claims"), claims: z.array(Claim).min(1).max(20), interrupt: z.boolean() }),
  z.strictObject({ kind: z.literal("remittance"), panel: Id, month: Month, claimed: ByCode, paid: ByCode, short: z.array(Short).max(200), sources: z.array(Source).min(1), interrupt: z.boolean() }),
  z.strictObject({ kind: z.literal("ageing"), claims: z.array(z.strictObject({ panel: Id, month: Month, days: z.number().int().nonnegative(), open: ByCode, payable_until: z.iso.date() })).min(1), interrupt: z.boolean() }),
  z.strictObject({ kind: z.literal("brief"), sources: z.array(Source), interrupt: z.literal(false) }),
]);
export type ClinicBillingResult = z.infer<typeof ClinicBillingResult>;
