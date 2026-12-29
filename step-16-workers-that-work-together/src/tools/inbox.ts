// The person's inbox in Claude and ChatGPT (step 8 of Part II, as an MCP App). The role is read again from the database on
// every call, and no tool takes a company, a person or a role. The screen's clicks call inbox_act, checked like any other call.
import { z } from "zod";
import type { TenantContext } from "../records/dsor/types.ts";
import { SOURCES } from "../contracts/duty.ts";
import { tell, type Today } from "../identity/today.ts";
import { approveItem, confirmChange, decide, disconnectSource, editDraft, narrowDuty, pauseDuty, type ActionResult } from "../inbox/actions.ts";
import { itemText, itemView, lastBrief, workList, type InboxDeps, type Viewer } from "../inbox/inbox.ts";
import type { InboxRole } from "../inbox/views.ts";
import { no, shape, tool } from "./define.ts";

export const INBOX_URI = "ui://ledger-desk/inbox.html";
/** Where a tool result carries the approval hashes: for the screen, never in the text or structured content a model reads. */
export const APPROVE_META = "ledger-desk/approve";
export type InboxEnv = { deps: InboxDeps; roleOf(companyId: string, userId: string): Promise<InboxRole | undefined>; /** Step 10 of Part II */ today?(companyId: string): Promise<Today | undefined> };

const id = z.string().min(1).max(200);
export const InboxAct = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("open"), taskId: id }),
  z.strictObject({ action: z.literal("decide"), taskId: id, revision: z.number().int().min(1), choice: id }),
  z.strictObject({ action: z.literal("approve"), taskId: id, revision: z.number().int().min(1), choice: id, hashes: z.array(z.string().regex(/^[0-9a-f]{64}$/)).min(1).max(5) }),
  z.strictObject({ action: z.literal("edit-draft"), taskId: id, draftId: id, body: z.string().min(1).max(2000) }),
  z.strictObject({ action: z.literal("pause"), taskId: id, dutyId: id }),
  z.strictObject({ action: z.literal("narrow"), taskId: id, dutyId: id, minAmountPkr: z.number().int().min(0) }),
  z.strictObject({ action: z.literal("disconnect"), taskId: id, dutyId: id, source: z.enum(SOURCES) }),
  z.strictObject({ action: z.literal("confirm"), taskId: id, dutyId: id, version: z.number().int().min(1) }),
]);

async function viewer(inbox: InboxEnv, ctx: TenantContext): Promise<Viewer | undefined> {
  const role = await inbox.roleOf(ctx.companyId, ctx.userId); // fresh from the database, every call
  return role ? { companyId: ctx.companyId, userId: ctx.userId, role } : undefined;
}
const notMember = no("Not allowed: you are not a member of this company.");
async function screen(inbox: InboxEnv, who: Viewer, taskId?: string) {
  const list = await workList(inbox.deps, who);
  const v = taskId ? await itemView(inbox.deps, who, taskId) : undefined;
  const last = await lastBrief(inbox.deps, who), brief = last ? { brief: last } : {};
  if (!v) return { data: { list, item: null, ...brief }, meta: {} };
  // The hashes an approval needs go in _meta, which the host gives to the screen and not to the model.
  const { approve, ...item } = v;
  return { data: { list, item, ...brief }, meta: approve ? { meta: { [APPROVE_META]: approve } } : {} };
}
const listText = (l: Awaited<ReturnType<typeof workList>>) => l.map((x) => `- [${x.state}] ${x.headline}${x.kind === "task" ? ` (open with inbox_item, id ${x.id})` : ""}`).join("\n") || "Nothing is running or waiting.";
const Screen = shape({ list: z.array(z.looseObject({})), item: z.looseObject({}).nullable() });

export const inboxTools = [
  tool("inbox", {
    name: "inbox", title: "What needs me", action: "read_inbox", readOnlyHint: true, destructiveHint: false, screen: { uri: INBOX_URI },
    description: "Show the signed-in person their work list: what the worker is running, what waits for their decision, what is blocked and what is done. Also returns the same as text.",
    input: z.strictObject({}), output: Screen,
    async run(inbox, _, { ctx }) {
      const who = await viewer(inbox, ctx);
      if (!who) return notMember;
      const s = await screen(inbox, who);
      return { text: listText(s.data.list) + (s.data.brief ? `\n\nThe last brief:\n${s.data.brief.text}` : ""), data: s.data };
    },
  }),
  tool("inbox", {
    name: "inbox_item", title: "Open an inbox item", action: "read_inbox", readOnlyHint: true, destructiveHint: false, screen: { uri: INBOX_URI },
    description: "Open one item of the person's inbox: the whole calculation, its sources and the reason, then the drafted reply, the decision it needs and the history. Shows only what the person's role may see.",
    input: z.strictObject({ taskId: id }), output: Screen,
    async run(inbox, { taskId }, { ctx }) {
      const who = await viewer(inbox, ctx);
      if (!who) return notMember;
      const s = await screen(inbox, who, taskId);
      return s.data.item ? { text: itemText(s.data.item), data: s.data, ...s.meta } : no("No such item in your inbox.");
    },
  }),
  // "What did you do today?" The answer is written by code from the activity records, never from memory.
  tool("inbox", {
    name: "worker_activity", title: "What did you do today?", action: "worker_activity", readOnlyHint: true, destructiveHint: false, offered: (inbox) => !!inbox.today,
    description: "What the company's bookkeeping worker did today, with each action's duty, task and cost, read from its activity records. For the owner and the accountant.",
    input: z.strictObject({}), output: z.object({ said: z.string() }),
    async run(inbox, _, { ctx }) {
      const who = await viewer(inbox, ctx);
      if (!who) return notMember;
      if (who.role === "viewer") return no("Only the owner and the accountant can read this.");
      const t = await inbox.today!(who.companyId), said = t ? tell(t) : "The worker has no identity at this company yet.";
      return { text: said, data: { said } };
    },
  }),
  tool("inbox", {
    name: "inbox_act", title: "Act from the inbox screen", action: "act_in_inbox", readOnlyHint: false, destructiveHint: true, idempotentHint: true, screen: { uri: INBOX_URI, app: true },
    description: "Called only by the inbox screen when the person clicks. Approves exactly what the screen showed (only the screen has what an approval needs), records a choice, saves an edited draft, or pauses, narrows or disconnects a source from a duty (the last two apply only after their yes), as the person who clicked.",
    input: InboxAct, output: Screen,
    async run(inbox, a, { ctx }) {
      const who = await viewer(inbox, ctx);
      if (!who) return notMember;
      const r: ActionResult =
        a.action === "open" ? { ok: true as const, say: "" } :
        a.action === "decide" ? await decide(inbox.deps, who, a.taskId, a.revision, a.choice) :
        a.action === "approve" ? await approveItem(inbox.deps, who, a.taskId, a.revision, a.choice, a.hashes) :
        a.action === "edit-draft" ? await editDraft(inbox.deps, who, a.taskId, a.draftId, a.body) :
        a.action === "narrow" ? await narrowDuty(inbox.deps, who, a.dutyId, { min_amount_pkr: a.minAmountPkr }) :
        a.action === "disconnect" ? await disconnectSource(inbox.deps, who, a.dutyId, a.source) :
        a.action === "confirm" ? await confirmChange(inbox.deps, who, a.dutyId, a.version) :
        await pauseDuty(inbox.deps, who, a.dutyId);
      const now = await screen(inbox, who, a.taskId);
      const s = { ...now.data, ...(r.ok && r.pending ? { pending: r.pending } : {}) };
      return { ...(r.ok ? {} : { isError: true as const }), text: r.say || (s.item ? itemText(s.item) : listText(s.list)), data: s, ...now.meta };
    },
  }),
];
