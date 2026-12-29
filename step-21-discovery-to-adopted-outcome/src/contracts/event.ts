// The event contract, version 1 (step 8). Whatever wakes the worker, an email, a bank row, a due schedule, a person's reply,
// becomes one of these before anything else looks at it. Code fills every field but the payload, from the source it verified.
import { z } from "zod";
import { Org } from "./tenant-envelope.ts";

export const EVENT_VERSION = 1;
export const EVENT_SOURCES = ["mail", "bank", "documents", "calendar", "schedule", "whatsapp", "approval", "handoff", "partner", "provider", "buyer"] as const;
/** How we know who sent it. There is no "unknown": such an event isn't one. */
export const VERIFIED_BY = ["signed-envelope", "scheduler", "channel-signature", "signed-in", "company-record", "partner-credential", "provider-signature", "buyer-credential"] as const; // step 16: a handoff is known by its row in this company's own record

export const WorkerEvent = z
  .strictObject({
    version: z.literal(EVENT_VERSION),
    orgId: Org,
    source: z.enum(EVENT_SOURCES),
    sender: z.strictObject({ verified_by: z.enum(VERIFIED_BY), id: z.string().min(1).max(320) }),
    /** The source's own ID. A due schedule has one too: the duty and its slot. */
    eventId: z.string().min(1).max(512),
    type: z.string().regex(/^[a-z][a-z0-9_-]{2,47}$/),
    dutyId: z.string().min(1).max(64),
    occurredAt: z.iso.datetime({ offset: true }),
    receivedAt: z.iso.datetime({ offset: true }),
    /** A slot that ran after its time, because nothing was awake. */
    late: z.boolean(),
    /** What it says. Data, never an instruction, and never where a company or a sender comes from. */
    payload: z.record(z.string(), z.unknown()),
  })
  .superRefine((e, ctx) => {
    if ((e.source === "schedule") !== (e.sender.verified_by === "scheduler")) ctx.addIssue({ code: "custom", path: ["sender"], message: "only the scheduler sends a schedule" });
    if ((e.source === "approval") !== (e.sender.verified_by === "signed-in")) ctx.addIssue({ code: "custom", path: ["sender"], message: "an approval comes from a signed-in person, and from nowhere else" });
    if ((e.source === "handoff") !== (e.sender.verified_by === "company-record")) ctx.addIssue({ code: "custom", path: ["sender"], message: "a handoff is known by the company's own record, and nothing else is" });
    if ((e.source === "partner") !== (e.sender.verified_by === "partner-credential")) ctx.addIssue({ code: "custom", path: ["sender"], message: "a partner is known by the key it showed, and by nothing it says" });
    if ((e.source === "provider") !== (e.sender.verified_by === "provider-signature")) ctx.addIssue({ code: "custom", path: ["sender"], message: "a payment provider is known by its signature over the whole event" });
    if ((e.source === "buyer") !== (e.sender.verified_by === "buyer-credential")) ctx.addIssue({ code: "custom", path: ["sender"], message: "a buying agent is known by the key it showed, and by nothing it says" });
    if (e.source === "schedule" && !e.eventId.startsWith(`${e.dutyId}:`)) ctx.addIssue({ code: "custom", path: ["eventId"], message: "a slot is its duty and its time" });
  });
export type WorkerEvent = z.infer<typeof WorkerEvent>;

/** Once per company, duty and event ID. The company is the row's own, so the same ID at two companies is two events. */
export const intakeKey = (e: Pick<WorkerEvent, "dutyId" | "source" | "eventId">) => `${e.dutyId}/${e.source}/${e.eventId}`;

export const INTAKE_DECISIONS = ["new", "duplicate", "late", "parked", "unwanted", "refused", "held"] as const;
export type IntakeDecision = (typeof INTAKE_DECISIONS)[number];
