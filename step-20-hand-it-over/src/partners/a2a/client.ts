// The one place that speaks A2A 1.0 to another company's agent (step 17). It is given a partner from the company's own file and
// never looks for one. Before every call the partner's card is fetched again and must still be the one the file knows: the same
// host, signed with a key the file holds, with the skill and the sign-in we expect. A card that changed isn't followed.
// What comes back is only a state, two IDs and one piece of data. An agent's free text is never read, so it can't reach anyone.
import { A2A_PROTOCOL_VERSION, AgentCard, Role, TaskState, verifyAgentCardSignature, type Message, type Task } from "@a2a-js/sdk";
import { ClientFactory, JsonRpcTransportFactory } from "@a2a-js/sdk/client";
import type { Partner } from "../../contracts/partner.ts";

/** Nothing was sent. `why` is ours, and holds nothing of theirs. */
export class NotCalled extends Error {}
export type HeardState = "working" | "completed" | "asks" | "auth" | "failed" | "canceled" | "rejected";
export type Heard = { taskId: string; contextId: string; state: HeardState; /** Undefined: not exactly one piece of data. */ data?: unknown };
export type Say = { messageId: string; skill: string; kind: "proposal" | "confirmation"; data: Record<string, unknown>; taskId?: string; contextId?: string };
/** `key` gives the bearer key at the moment of the call. */
export type PartnerAgent = { say(p: Partner, key: () => string, m: Say): Promise<Heard>; look(p: Partner, key: () => string, skill: string, taskId: string): Promise<Heard> };

const MAX = 64_000, SECONDS = 10, ID = /^[\x21-\x7e]{1,200}$/;
const STATE: Partial<Record<TaskState, HeardState>> = {
  [TaskState.TASK_STATE_SUBMITTED]: "working", [TaskState.TASK_STATE_WORKING]: "working", [TaskState.TASK_STATE_COMPLETED]: "completed", [TaskState.TASK_STATE_FAILED]: "failed",
  [TaskState.TASK_STATE_CANCELED]: "canceled", [TaskState.TASK_STATE_INPUT_REQUIRED]: "asks", [TaskState.TASK_STATE_REJECTED]: "rejected", [TaskState.TASK_STATE_AUTH_REQUIRED]: "auth",
};

/** One request to the partner's own host: no redirect, a limit on time and on size. The key goes nowhere else. */
async function only(f: typeof fetch, host: string, input: string | URL | Request, init: RequestInit | undefined, key?: () => string): Promise<Response> {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.protocol !== "https:" || url.host !== host) throw new NotCalled("the address isn't the partner's own");
  const headers = new Headers(init?.headers);
  if (key) headers.set("authorization", `Bearer ${key()}`);
  const r = await f(url, { ...init, headers, redirect: "manual", signal: AbortSignal.timeout(SECONDS * 1000) });
  if (r.status === 0 || (r.status >= 300 && r.status < 400)) throw new NotCalled("it answered with another address, and I don't follow one");
  const text = await r.text();
  if (text.length > MAX) throw new Error("the partner's answer is too large");
  return new Response(text, { status: r.status, headers: { "content-type": r.headers.get("content-type") ?? "application/json" } });
}

export async function checkedCard(f: typeof fetch, p: Partner, skill: string): Promise<AgentCard> {
  const host = new URL(p.card.url).host, no = (why: string): never => { throw new NotCalled(why); };
  const r = await only(f, host, p.card.url, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`the partner's card could not be read (${r.status})`); // it may be back in a moment
  let card: AgentCard;
  try { card = AgentCard.fromJSON(await r.json()); } catch { return no("its card isn't a card"); }
  const keys = new Map(p.card.signed_by.map((k) => [k.kid, k.jwk]));
  await verifyAgentCardSignature(async (kid) => keys.get(kid) ?? no("its card is signed with a key I don't know"))(card).catch(() => no("its card isn't signed with the key I know"));
  const at = card.supportedInterfaces.filter((i) => i.protocolBinding === "JSONRPC" && i.protocolVersion === A2A_PROTOCOL_VERSION);
  if (!at.length || card.supportedInterfaces.some((i) => !URL.canParse(i.url) || new URL(i.url).host !== host || new URL(i.url).protocol !== "https:")) return no("its card names another address, or no way to speak that I know");
  if (!card.skills.some((s) => s.id === skill)) return no(`its card no longer has the skill ${skill}`);
  const bearer = Object.entries(card.securitySchemes).filter(([, s]) => s.scheme?.$case === "httpAuthSecurityScheme" && s.scheme.value.scheme.toLowerCase() === "bearer").map(([n]) => n);
  if (!card.securityRequirements.some((q) => Object.keys(q.schemes).length === 1 && bearer.includes(Object.keys(q.schemes)[0]!))) return no("its card asks for another kind of sign-in");
  return { ...card, supportedInterfaces: at };
}

function heard(t: Task): Heard {
  const state = t.status && STATE[t.status.state];
  if (!state || !ID.test(t.id) || !ID.test(t.contextId)) throw new Error("the partner's answer isn't a task I can read");
  const parts = (state === "completed" ? t.artifacts.flatMap((a) => a.parts) : state === "asks" ? (t.status!.message?.parts ?? []) : []).filter((x) => x.content?.$case === "data");
  return { taskId: t.id, contextId: t.contextId, state, ...(parts.length === 1 ? { data: (parts[0]!.content as { value: unknown }).value } : {}) };
}

export function partnerAgent(f: typeof fetch = (i, o) => fetch(i, o)): PartnerAgent {
  const open = async (p: Partner, key: () => string, skill: string) => {
    const card = await checkedCard(f, p, skill), host = new URL(p.card.url).host;
    return new ClientFactory({ transports: [new JsonRpcTransportFactory({ fetchImpl: ((i: string | URL | Request, o?: RequestInit) => only(f, host, i, o, key)) as typeof fetch })] }).createFromAgentCard(card);
  };
  return {
    async say(p, key, m) {
      const c = await open(p, key, m.skill);
      const message: Message = {
        messageId: m.messageId, contextId: m.contextId ?? "", taskId: m.taskId ?? "", role: Role.ROLE_USER, metadata: undefined, extensions: [], referenceTaskIds: [],
        parts: [{ content: { $case: "data", value: { skill: m.skill, kind: m.kind, ...m.data } }, metadata: undefined, filename: "", mediaType: "application/json" }],
      };
      const r = await c.sendMessage({ tenant: "", message, configuration: { acceptedOutputModes: ["application/json"], taskPushNotificationConfig: undefined, returnImmediately: true }, metadata: undefined });
      if (!("status" in r)) throw new Error("the partner answered with a message, not a task");
      const h = heard(r);
      if (m.taskId && (h.taskId !== m.taskId || h.contextId !== m.contextId)) throw new Error("the partner answered about another task");
      return h;
    },
    async look(p, key, skill, taskId) {
      const h = heard(await (await open(p, key, skill)).getTask({ tenant: "", id: taskId, historyLength: 0 }));
      if (h.taskId !== taskId) throw new Error("the partner answered about another task");
      return h;
    },
  };
}
