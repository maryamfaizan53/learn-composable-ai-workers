// The world of step 8's people tests and of the `human` suite: real records, a real gate, real signatures, and two channels
// that keep what they were given. Nobody is messaged.
import type { ContactContract } from "../../src/contracts/contact.ts";
import { contactFiles } from "../../scripts/contact-files.ts";
import { saveContacts } from "../../src/inbox/contacts.ts";
import { contactPerson, NotSent, type GatewayDeps, type Message, type Send } from "../../src/inbox/gateway.ts";
import { handleApproval, handlePasskeys, type PageDeps } from "../../src/inbox/approval-page.ts";
import { takeReply } from "../../src/inbox/replies.ts";
import { createNeonEventKeys } from "../../src/intake/event-keys.ts";
import { createNeonIntakeLog } from "../../src/intake/log.ts";
import { expect } from "vitest";
import { dutyRun } from "../../src/role/gate.ts";
import { NADIA, policyWorld, SB } from "../policy/world.ts";

export const SITE = { origin: "https://ledgerdesk.example", name: "Ledger Desk" };
export async function peopleWorld(o: Parameters<typeof policyWorld>[0] = {}) {
  const w = await policyWorld(o), now = () => new Date(w.clock.t).toISOString();
  const sent: { channel: string; to: string; text: string }[] = [], faults: Partial<Record<"whatsapp" | "email", "refused" | "lost">> = {};
  const send = (channel: "whatsapp" | "email"): Send => async (to, m) => {
    if (faults[channel] === "refused") throw new NotSent("the 24-hour window is closed");
    sent.push({ channel, to: `${to.org}/${to.userId}`, text: m.text });
    if (faults[channel] === "lost") throw new Error("timed out");
    return { id: `${channel}-${sent.length}` };
  };
  const g: GatewayDeps = { db: w.db, run: dutyRun(w.d.gate, { orgId: SB, dutyId: "watch-bills", caseId: w.task.id }), now, channels: { whatsapp: send("whatsapp"), email: send("email") }, outside: ["Metro Flour", "Asif"], privateWords: ["Haroon"], inboxUrl: `${SITE.origin}/inbox`, approvalUrl: (t) => `${SITE.origin}/approval/${t}` };
  const m = (o: Partial<Message> = {}): Message => ({ intent: "INFORM", userId: "u-nadia", key: "k1", text: "The payment run needs a look", taskId: w.task.id, revision: w.task.currentRevision, ...o });
  const told: string[] = [], page: PageDeps = { db: w.db, arrivals: createNeonIntakeLog(w.db), policy: w.d, site: SITE, now, told: async (_w, text) => { told.push(text); } };
  const get = (path: string, who: typeof NADIA | undefined = NADIA) => handleApproval(new Request(`${SITE.origin}${path}`), page, who);
  const post = (path: string, body: unknown, who: typeof NADIA | undefined = NADIA, origin = SITE.origin) => (path === "/passkeys" ? handlePasskeys : handleApproval)(new Request(`${SITE.origin}${path}`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) }), page, who);
  const reply = (text: string, messageId: string, o: { org?: string; userId?: string } = {}) => takeReply({ db: w.db, keys: createNeonEventKeys(w.db), log: createNeonIntakeLog(w.db), now }, { org: o.org ?? SB, userId: o.userId ?? "u-nadia", channel: "whatsapp", messageId, text, at: now() });
  const contacts = (change: (c: ContactContract) => void) => { const c = structuredClone(contactFiles().find((x) => x.org === SB)!); change(c); return saveContacts((t, v) => w.db.raw.query(t, v as unknown[] as any[]) as never, c, now()); };
  const token = async () => { const r = await contactPerson(g, m({ intent: "AUTHORIZE", key: "ask" })); expect(r.status).toBe("sent"); return sent.at(-1)!.text.split("/approval/")[1]!; };
  return { ...w, g, m, sent, faults, told, page, get, post, reply, contacts, token, now };
}
