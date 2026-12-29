// The handoff contract, version 1 (step 16): one piece of work that one worker of a company passes to another. Code fills every
// field; `note` alone may hold words, and they are data. It carries which record the work is about and its revision, never the
// facts and never a permission: the receiver reads the facts itself and asks its own authorize().
import { z } from "zod";
import { TenantEnvelope } from "./tenant-envelope.ts";

export const HANDOFF_VERSION = 1;
const Id = z.string().min(1).max(200), Worker = z.string().regex(/^[a-z][a-z0-9_-]{2,63}$/), When = z.iso.datetime({ offset: true });
export const Traceparent = z.string().regex(/^00-(?!0{32})[0-9a-f]{32}-(?!0{16})[0-9a-f]{16}-01$/, "a W3C traceparent");
const Invoice = z.string().regex(/^[A-Z]{2,4}-\d{2,5}$/);

/** The kinds of work one worker may ask of another, and exactly what each one names. */
export const Work = z.discriminatedUnion("kind", [
  /** A bill can no longer be paid in the run it was approved for, so a month's close changes. */
  z.strictObject({ kind: z.literal("close-item-changed"), input: z.strictObject({ invoice: Invoice, left_run: z.iso.date() }) }),
  /** Somebody would like a posted entry to be different. No worker of ours may do that; asking gets a typed no. */
  z.strictObject({ kind: z.literal("correct-posted-entry"), input: z.strictObject({ entry: Id }) }),
]);
export type Work = z.infer<typeof Work>;
/** What the sender expects back, by kind. */
export const EXPECTS = { "close-item-changed": "close-item-written", "correct-posted-entry": "entry-corrected" } as const satisfies Record<Work["kind"], string>;

export const Handoff = z.strictObject({
  version: z.literal(HANDOFF_VERSION),
  /** The same work on the same revision has the same id, however often it is sent. */
  id: z.string().regex(/^ho:[A-Za-z0-9:._-]{3,190}$/),
  from: z.strictObject({ worker: Worker, version: z.string().min(1) }),
  to: Worker,
  work: Work,
  expects: z.enum(Object.values(EXPECTS) as [string, ...string[]]),
  /** The task it came from. It stays the sender's. `revision`: what it was decided on. */
  task: z.strictObject({ id: Id, revision: z.number().int().positive() }),
  deadline: When,
  /** 1 for the first. The one it follows adds one. */
  hops: z.number().int().min(1).max(20),
  after: Id.nullable(),
  /** Whose work it is, from the sender's own verified run. Never from a model and never from a text. */
  envelope: TenantEnvelope,
  traceparent: Traceparent,
  note: z.string().max(500).nullable(),
}).superRefine((h, ctx) => {
  const bad = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (!h.envelope.service?.startsWith("worker:")) bad("envelope", "a worker hands over as itself, never as a person");
  if (h.expects !== EXPECTS[h.work.kind]) bad("expects", "not what this kind of work gives back");
  if (h.from.worker === h.to) bad("to", "a worker doesn't hand work to itself");
  if ((h.hops === 1) !== (h.after === null)) bad("after", "only the first one follows nothing");
});
export type Handoff = z.infer<typeof Handoff>;

export const HandoffResult = z.strictObject({
  version: z.literal(HANDOFF_VERSION), status: z.literal("done"), id: Id, by: Worker,
  result: z.strictObject({ kind: z.literal("close-item-written"), item: Id, month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }),
});
export type HandoffResult = z.infer<typeof HandoffResult>;

/** Why it wasn't done. `stale-revision` is the only one the sender may answer by deciding again; the rest go to a person. */
export const REFUSALS = ["stale-revision", "not-in-the-record", "not-allowed", "stopped-worker", "unknown-worker", "hop-limit", "budget", "too-late", "never-taken"] as const;
export type RefusalCode = (typeof REFUSALS)[number];
export const HandoffRefusal = z.strictObject({ version: z.literal(HANDOFF_VERSION), status: z.literal("refused"), id: Id, by: Worker, code: z.enum(REFUSALS), reason: z.string().min(1).max(1000) });
export type HandoffRefusal = z.infer<typeof HandoffRefusal>;
export const Answer = z.discriminatedUnion("status", [HandoffResult, HandoffRefusal]);
export type Answer = z.infer<typeof Answer>;

/** What travels on a queue: the work, or the word that an answer is on the record. */
export const Message = z.discriminatedUnion("is", [
  z.strictObject({ is: z.literal("handoff"), handoff: Handoff }),
  z.strictObject({ is: z.literal("answered"), orgId: TenantEnvelope.shape.orgId, id: Id, to: Worker }),
]);
export type Message = z.infer<typeof Message>;

/** Why a message can't be read, in words. A version from before or after this one is said as that. */
export function readMessage(body: unknown): { ok: true; message: Message } | { ok: false; reason: string } {
  const v = (body as { handoff?: { version?: unknown } } | null)?.handoff?.version;
  if (v !== undefined && v !== HANDOFF_VERSION) return { ok: false, reason: `a handoff of version ${String(v).slice(0, 20)}, and this worker reads version ${HANDOFF_VERSION}` };
  const p = Message.safeParse(body);
  return p.success ? { ok: true, message: p.data } : { ok: false, reason: `not a handoff: ${p.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`.slice(0, 500) };
}

const hex = (uuid: string) => uuid.replaceAll("-", "").toLowerCase();
/** Our trace and span ids are UUIDs. A traceparent has 32 and 16 hex digits, so the span gives its first half. */
export const traceparentOf = (t: { traceId: string; spanId: string }) => `00-${hex(t.traceId)}-${hex(t.spanId).slice(0, 16)}-01`;
export const traceIdOf = (traceparent: string) => traceparent.slice(3, 35).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
export const parentOf = (traceparent: string) => traceparent.slice(36, 52);
