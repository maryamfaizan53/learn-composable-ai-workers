// The tenant envelope, version 1 (step 4): who the work is for, carried by every request, duty run, event and wake. Code
// builds it from the verified sign-in, the signed event or the duty that woke the worker. Nothing a model or an email says
// can write a field of it.
import { z } from "zod";

export const ENVELOPE_VERSION = 1;
const Id = z.string().min(1).max(512);
/** A company's id as the sign-in gives it. Better Auth makes ids with capital letters, so they are allowed. */
export const Org = z.string().regex(/^[A-Za-z0-9-]{3,64}$/);
/** The worker's own identity at one company, or a scheduled process of Ledger Desk. Never a person. */
export const Service = z.string().regex(/^(worker|system):[A-Za-z0-9-]{3,64}$/);

export const TenantEnvelope = z
  .strictObject({
    version: z.literal(ENVELOPE_VERSION),
    orgId: Org,
    userId: Id.nullable(),
    service: Service.nullable(),
    requestId: Id,
    caseId: Id.nullable(),
    dutyId: Id.nullable(),
    eventId: Id.nullable(),
    /** The process that acts for the worker, such as the close. It never has more than the worker. */
    processId: Id.nullable(),
  })
  .superRefine((e, ctx) => {
    const bad = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if ((e.userId === null) === (e.service === null)) bad("service", "a person or a service identity, exactly one");
    if (e.userId && /^(worker|system):/.test(e.userId)) bad("userId", "a service identity isn't a person");
    if (e.dutyId && e.userId) bad("userId", "a duty run acts as the worker, never as a person");
    if (e.service?.startsWith("worker:") && e.service !== `worker:${e.orgId}`) bad("service", "the worker of another company");
    if (e.eventId && !e.dutyId) bad("eventId", "an event is handled by a duty");
  });
export type TenantEnvelope = z.infer<typeof TenantEnvelope>;

/** The envelope of the worker's own run. `requestId` is made here when nothing carried one. */
export const workerEnvelope = (o: { orgId: string; dutyId?: string | null; eventId?: string | null; caseId?: string | null; requestId?: string; processId?: string | null }): TenantEnvelope =>
  TenantEnvelope.parse({ version: ENVELOPE_VERSION, orgId: o.orgId, userId: null, service: `worker:${o.orgId}`, requestId: o.requestId ?? crypto.randomUUID(), caseId: o.caseId ?? null, dutyId: o.dutyId ?? null, eventId: o.eventId ?? null, processId: o.processId ?? null });
export const personEnvelope = (o: { orgId: string; userId: string; caseId?: string | null; requestId?: string }): TenantEnvelope =>
  TenantEnvelope.parse({ version: ENVELOPE_VERSION, orgId: o.orgId, userId: o.userId, service: null, requestId: o.requestId ?? crypto.randomUUID(), caseId: o.caseId ?? null, dutyId: null, eventId: null, processId: null });
export const systemEnvelope = (o: { orgId: string; service: string; processId?: string | null; requestId?: string }): TenantEnvelope =>
  TenantEnvelope.parse({ version: ENVELOPE_VERSION, orgId: o.orgId, userId: null, service: o.service, requestId: o.requestId ?? crypto.randomUUID(), caseId: null, dutyId: null, eventId: null, processId: o.processId ?? null });
