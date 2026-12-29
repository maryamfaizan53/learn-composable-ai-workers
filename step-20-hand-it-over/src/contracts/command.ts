// The door's contract, version 1 (step 7): what the worker asks for and what the door answers. Every consequential action is a
// command. It names no runtime, and nothing here can be filled in by a model: code builds the context from a verified
// identity, the key from the record the command is about, and the revision from the record it was decided on.
import { z } from "zod";
import { TenantEnvelope } from "./tenant-envelope.ts";

export const COMMAND_VERSION = 1;
/**
 * What counts as consequential. PROVISIONAL (Claude's, 29 December 2026; NOTES.md, Decisions): it leaves the company, it is
 * written in the company's books, or it changes what the worker is told to know. Preparing a draft for the owner isn't.
 */
export const CONSEQUENTIAL = [
  "send-supplier-reply", "change-payment-run", "submit-remittance-advice", "send-email", "contact-person",
  "propose_udhaar", "confirm_udhaar", "import_opening_balances", "approve_shop_rules",
  "ask-partner", "answer-partner", "share-payment-status", // step 17: what is said to another company's agent
  "hand-off", "update-close-checklist", // step 16: work given to another worker, and what it writes for the accountant
  "pay-by-mandate", "sign-mandate", "turn-pay-switch", "complete-checkout", // step 19: money, and what a person signed about it
  "categorise-bank-line", "change-rung", // step 18: a line in the books gets its category; how far the worker may go is raised
  "finalise-claim", // step 15: a clinic's claim is locked in its billing system. On this list means checked and recorded; it allows nobody anything.
] as const;
export type Consequential = (typeof CONSEQUENTIAL)[number];
export const isConsequential = (a: string): a is Consequential => (CONSEQUENTIAL as readonly string[]).includes(a);

export const Command = z.strictObject({
  version: z.literal(COMMAND_VERSION),
  /** A free word on purpose: an action the door doesn't have is refused and written down, not lost as a bad request. */
  action: z.string().min(1).max(80),
  arguments: z.record(z.string(), z.unknown()),
  /** The same work has the same key, however often it is asked. */
  idempotency_key: z.string().min(1).max(500),
  context: TenantEnvelope,
  /** The entry of the business record this was decided on, and its revision then. Revision 0: it didn't exist yet. */
  decided_on: z.strictObject({ subject: z.string().regex(/^[a-z-]+:./).max(600), revision: z.number().int().min(0) }),
});
export type Command = z.infer<typeof Command>;

/** A document the KSoR admitted, by its version. */
export const Cited = z.strictObject({ doc: z.string().min(1), version: z.string().min(1) });
export type Cited = z.infer<typeof Cited>;

export const Decision = z.strictObject({
  version: z.literal(COMMAND_VERSION),
  decision: z.enum(["allowed", "refused", "needs_approval"]),
  reason: z.string().min(1),
  /** The rules it relied on. Never empty: the worker's own contract is always one of them. */
  ksor: z.array(Cited).min(1),
});
export type Decision = z.infer<typeof Decision>;

/** How it ended. `OUTCOME_UNKNOWN` is neither a success nor a failure: a receipt or a person settles it, never a model. */
export const OUTCOMES = ["done", "already_done", "nothing_happened", "OUTCOME_UNKNOWN"] as const;
export type OutcomeStatus = (typeof OUTCOMES)[number];

/** Who did the work: which runtime ran the loop ("none" when a person used a screen) and which version of the worker. */
export const MadeBy = z.strictObject({ runtime_adapter: z.string().min(1), worker_version: z.string().min(1) });
export type MadeBy = z.infer<typeof MadeBy>;

/** One line of the door's own book. Lines are only added: a decision, then an intent, then the act, then an outcome. */
export const DoorLine = z.strictObject({
  kind: z.enum(["decision", "intent", "outcome"]),
  status: z.enum(["allowed", "refused", "needs_approval", "intent", ...OUTCOMES]),
  action: z.string().min(1),
  idempotency_key: z.string().min(1),
  attempt: z.number().int().min(1),
  arguments_hash: z.string().regex(/^[0-9a-f]{64}$/),
  subject: z.string().min(1),
  revision: z.number().int().min(0),
  reason: z.string().min(1),
  ksor: z.array(Cited).min(1),
  actor: z.string().min(1),
  duty: z.string().nullable(),
  case_id: z.string().nullable(),
  request_id: z.string().min(1),
  at: z.iso.datetime({ offset: true }),
  ...MadeBy.shape,
});
export type DoorLine = z.infer<typeof DoorLine>;
