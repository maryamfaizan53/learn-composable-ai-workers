// Approval evidence, version 1 (step 8): what proves that a person approved one action, on one revision, once. Our own server
// signs it after the person proved who they are on our own page. A message, a reply or a screenshot never becomes one.
import { z } from "zod";
import { PROOFS } from "./contact.ts";
import { Org } from "./tenant-envelope.ts";

export const EVIDENCE_VERSION = 1;
export const EvidenceClaims = z.strictObject({
  version: z.literal(EVIDENCE_VERSION),
  orgId: Org,
  approvalId: z.string().min(1),
  person: z.string().min(1),
  proof: z.enum(PROOFS),
  taskId: z.string().min(1),
  revision: z.number().int().min(1),
  option: z.string().min(1),
  action: z.string().min(1),
  /** Over the company, the task, its revision, the action, every parameter and the sources behind them. */
  actionHash: z.string().regex(/^[0-9a-f]{64}$/),
  at: z.iso.datetime({ offset: true }),
  expiresAt: z.iso.datetime({ offset: true }),
  /** One action once: it is unique for the company. */
  nonce: z.string().min(16),
}).refine((e) => Date.parse(e.expiresAt) > Date.parse(e.at), "ends before it starts");
export type EvidenceClaims = z.infer<typeof EvidenceClaims>;
export const Evidence = z.strictObject({ claims: EvidenceClaims, signature: z.string().regex(/^[0-9a-f]{64}$/) });
export type Evidence = z.infer<typeof Evidence>;
