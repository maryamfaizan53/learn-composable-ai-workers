// The principal's contract, version 1 (step 8): who the worker is at one company. It is never a person: it has a name that says
// what it is, a person who answers for it, an address of its own on a domain the company owns, and keys known by name only.
import { z } from "zod";
import { Budget } from "./budget.ts";
import { Org } from "./tenant-envelope.ts";

export const PRINCIPAL_VERSION = 1;
export const VaultKey = z.string().regex(/^KEY_[A-Z0-9_]+$/, "a key's name, never the key");
export const Principal = z.strictObject({
  orgId: Org,
  id: z.string().regex(/^worker:[A-Za-z0-9-]{3,64}$/, "the worker's own identity, never a person's"),
  name: z.string().min(3).max(80),
  accountable: z.strictObject({ userId: z.string().min(1), name: z.string().min(1), email: z.email() }),
  address: z.email().toLowerCase().nullable(),
  recipients: z.array(z.email().toLowerCase()),
  keyRefs: z.record(z.string(), VaultKey),
  limits: Budget,
  status: z.enum(["on", "off"]),
}).superRefine((p, ctx) => {
  if (p.id !== `worker:${p.orgId}`) ctx.addIssue({ code: "custom", path: ["id"], message: "belongs to another company" });
  if (p.address && [p.accountable.email.toLowerCase(), ...p.recipients].includes(p.address)) ctx.addIssue({ code: "custom", path: ["address"], message: "is a person's address" });
});
export type Principal = z.infer<typeof Principal>;
