// The gateway's five tools (step 8): how a duty of the worker writes to a person of its own company. The model names a role and
// offers words; who that is, whether they agreed, the channel, the hour and what may leave are code's (src/inbox/gateway.ts).
// None of them returns an approval: requestApproval only asks for one.
import { z } from "zod";
import type { Intent } from "../contracts/contact.ts";
import { contactPerson, messagesOf, type GatewayDeps, type Reached } from "../inbox/gateway.ts";
import { contactsOf } from "../inbox/contacts.ts";
import { no, shape, tool } from "./define.ts";

export type PeopleEnv = { gateway: GatewayDeps; /** Starts the ladder that waits for an answer, once for a task's revision. */ wait?(p: { taskId: string; revision: number; text: string }): Promise<void> };
const to = z.enum(["owner", "accountant"]).describe("Whom to write to, by their role. Never a name, a number or an address."), task = z.string().min(1).max(200).describe("The task it is about."), revision = z.number().int().min(1).describe("The task's revision you are talking about.");
const text = (what: string) => z.string().min(3).max(400).describe(`${what} No bank details, passwords or codes, and nothing private.`);
const Out = shape({ status: z.string() });

const said = (r: Reached, whom: string) => (r.status === "sent" ? `Sent to the ${whom}.` : r.status === "already" ? "That was already sent; I won't send it twice." : r.status === "waits" ? `Not sent yet: ${r.reason}. It can go from ${r.until}.` : `Not sent: ${r.reason}.`);
async function reach(e: PeopleEnv, intent: Intent, a: { to: string; text: string; taskId: string | null; revision: number | null; key: string }) {
  const org = e.gateway.run.envelope.orgId, p = (await contactsOf(e.gateway.db, org))?.people.find((x) => x.role === a.to);
  if (!p) return no(`This company has no ${a.to} among its contacts.`);
  const r = await contactPerson(e.gateway, { intent, userId: p.user_id, key: a.key, text: a.text, taskId: a.taskId, revision: a.revision });
  return { text: said(r, a.to), data: { status: r.status }, ...(r.status === "refused" ? { isError: true as const } : {}) };
}
const base = { action: "contact-person", readOnlyHint: false, destructiveHint: false, idempotentHint: true, output: Out };
const about = z.strictObject({ to, taskId: task, revision, text: text("What to tell them, in one or two plain sentences.") });

export const peopleTools = [
  tool("people", { ...base, name: "inform_person", title: "Tell a person something", input: about,
    description: "Tell the owner or the accountant something about a task that needs no answer. For routine news prefer the brief: this may interrupt them.",
    run: (e, a) => reach(e, "INFORM", { ...a, key: `${a.taskId}:r${a.revision}:inform:${a.to}` }) }),
  tool("people", { ...base, name: "collect_from_person", title: "Ask a person for a fact", input: about,
    description: "Ask the owner or the accountant one question whose answer is a fact, such as which of two invoices is right. The answer is information, never permission to act.",
    run: (e, a) => reach(e, "COLLECT", { ...a, key: `${a.taskId}:r${a.revision}:collect:${a.to}` }) }),
  tool("people", { ...base, name: "request_approval", title: "Ask for an approval", input: about.omit({ to: true }),
    description: "Ask the owner to decide a task that has checked options. They get a link to the approval page and approve there. This returns only that they were asked: nothing is approved, and a yes in a chat approves nothing.",
    async run(e, a) {
      // With the ladder it asks, reminds and stops by itself; without one, it asks once.
      // Only a duty the company named may do that.
      if (e.wait && (await contactsOf(e.gateway.db, e.gateway.run.envelope.orgId))?.ladder_from.includes(e.gateway.run.envelope.dutyId ?? "")) { await e.wait(a); return { text: "I am asking for the approval. If nobody answers in time, the work stops.", data: { status: "asking" } }; }
      return reach(e, "AUTHORIZE", { ...a, to: "owner", key: `${a.taskId}:r${a.revision}:ask:0` });
    } }),
  tool("people", { ...base, name: "escalate_to_person", title: "Escalate to a person", input: about,
    description: "Tell the owner or the accountant that something is stuck and needs a person now. Use it when you can't go on, never to repeat a question.",
    run: (e, a) => reach(e, "ESCALATE", { ...a, key: `${a.taskId}:r${a.revision}:escalate:${a.to}` }) }),
  tool("people", { ...base, name: "send_result", title: "Send what they asked for", input: about,
    description: "Tell the person who asked for something that it is finished. Only for work a person asked for.",
    run: (e, a) => reach(e, "RESULT", { ...a, key: `${a.taskId}:r${a.revision}:result:${a.to}` }) }),
];
/** The answers to what this task asked, as data. */
export const answersTo = async (e: PeopleEnv, taskId: string) => (await messagesOf(e.gateway.db, e.gateway.run.envelope.orgId)).filter((m) => m.taskId === taskId && m.answer !== null).map((m) => ({ question: m.text, answer: m.answer!, at: m.answeredAt! }));
