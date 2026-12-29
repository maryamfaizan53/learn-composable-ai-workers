// The gateway, the replies, the approval page and the ladder with their real connections (step 8). The channels find each address
// themselves: the number a person linked, or their verified address on the principal.
import { NotSent, contactPerson, type GatewayDeps, type Send } from "./gateway.ts";
import { contactsOf } from "./contacts.ts";
import { createNeonDutyStore } from "../duties/store.ts";
import { INTRODUCTION } from "../identity/introduction.ts";
import { principalOf } from "../identity/principals.ts";
import { createNeonMeter } from "../identity/spending.ts";
import { createNeonEventKeys } from "../intake/event-keys.ts";
import { createNeonIntakeLog } from "../intake/log.ts";
import { emailChannel } from "../records/dsor/vendors/email-channel.ts";
import { WhatsAppRefused } from "../records/dsor/vendors/whatsapp.ts";
import type { EmailBinding } from "../records/dsor/email-out.ts";
import type { TenantDb } from "../records/db/types.ts";
import { createNeonRecords } from "../records/ssor/business.ts";
import { dutyRun, neonGate } from "../role/gate.ts";
import type { LadderDeps, LadderParams } from "../process/ladder.ts";
import { SAY, takeReply } from "./replies.ts";
import type { TenantContext } from "../records/dsor/types.ts";

export type PeopleWire = { db: TenantDb; baseUrl: string; company(org: string): string; email?: EmailBinding; whatsapp?: (to: string, text: string) => Promise<{ id: string }>; now(): string; outside?: string[]; privateWords?: string[] };

const whatsappChannel = (db: TenantDb, send: NonNullable<PeopleWire["whatsapp"]>): Send => async (to, m) => {
  const r = await db.withTenant(to.org, (q) => q(`SELECT wa_id FROM whatsapp_links WHERE user_id = $1`, [to.userId]));
  if (!r.rows[0]) throw new NotSent("no linked number");
  // Outside WhatsApp's 24-hour window free text is refused, and the next channel is tried.
  return send(r.rows[0].wa_id, m.text).catch((e) => { throw e instanceof WhatsAppRefused ? new NotSent(e.message) : e; });
};
export function gatewayFor(w: PeopleWire, org: string, duty: string, about: { caseId?: string } = {}): GatewayDeps {
  const run = dutyRun(neonGate({ db: w.db, duties: createNeonDutyStore(w.db), now: w.now }), { orgId: org, dutyId: duty, ...about });
  return {
    db: w.db, run, now: w.now, outside: w.outside ?? [], privateWords: w.privateWords ?? [], inboxUrl: `${w.baseUrl}/inbox`, approvalUrl: (t) => `${w.baseUrl}/approval/${t}`,
    channels: {
      ...(w.whatsapp ? { whatsapp: whatsappChannel(w.db, w.whatsapp) } : {}),
      ...(w.email ? { email: emailChannel({ db: w.db, binding: w.email, meter: createNeonMeter(w.db), introduction: INTRODUCTION, now: w.now }, w.company) } : {}),
    },
  };
}
/** For the WhatsApp handler: what to answer, or undefined when the message isn't a reply to the worker. */
export const repliedFor = (db: TenantDb, now: () => string) => async (ctx: TenantContext, text: string, messageId: string): Promise<string | undefined> => {
  const took = await takeReply({ db, keys: createNeonEventKeys(db), log: createNeonIntakeLog(db), now }, { org: ctx.companyId, userId: ctx.userId, channel: "whatsapp", messageId, text, at: now() });
  return took === "other" ? undefined : (SAY[took] ?? "");
};
/** One ladder's own dependencies: the messages go out as that duty, at that company. */
export function ladderFor(w: PeopleWire, l: LadderParams): LadderDeps {
  const records = createNeonRecords(w.db);
  return {
    now: () => Date.parse(w.now()),
    contacts: (org) => contactsOf(w.db, org),
    ask: (m) => contactPerson(gatewayFor(w, l.companyId, l.duty, { caseId: l.taskId }), m),
    async settled(p) {
      const t = await records.task(p.companyId, p.taskId);
      if (!t || t.status !== "open" || t.currentRevision !== p.revision) return "changed";
      const made = await w.db.withTenant(p.companyId, (q) => q(`SELECT 1 FROM approvals WHERE task_id = $1 AND revision = $2 AND closed_at IS NULL LIMIT 1`, [p.taskId, p.revision]));
      return made.rows.length || (await records.reviews(p.companyId)).some((r) => r.taskId === p.taskId && r.revision === p.revision && r.decidedAt) ? "decided" : "waiting";
    },
    async stop(p, why) {
      await records.addInboxEntry(p.companyId, { actionKey: `ladder:${p.taskId}:r${p.revision}:stopped`, taskId: p.taskId, revision: p.revision, kind: "warning", text: `I asked for your decision and ${why}. Nothing was paid or sent. It still waits in your inbox.`, deliverAt: w.now(), why }, { duty: p.duty, spendKey: p.taskId });
    },
  };
}
