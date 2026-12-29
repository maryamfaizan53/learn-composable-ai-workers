// The worker's own A2A address (step 17): one signed card that anyone may read, and one narrow skill for agents that show a key we
// gave them. The key says which company and which partner it is; nothing in a message can. This file knows no record and no duty:
// it hands a question to `ask` and shows what the record says about it.
import { A2A_PROTOCOL_VERSION, AgentCard, generateAgentCardSignature, Role, TaskState, type Message, type Task } from "@a2a-js/sdk";
import * as errors from "@a2a-js/sdk/errors";
import { JsonRpcTransportHandler, ServerCallContext, validateVersion, type A2ARequestHandler } from "@a2a-js/sdk/server";
import type { StatusAnswer } from "../../contracts/partner.ts";

export type Caller = { orgId: string; partner: string };
/** What the partner may see of its own question. No reason and no word of ours is in it. */
export type Shown = { taskId: string; contextId: string; state: "working" | "completed" | "rejected" | "failed"; answer?: StatusAnswer; at: string };
export type ServeDeps = {
  /** This worker's public address, and the key that signs its card. Without them it has no A2A address at all. */
  url: string; cardKey: { kid: string; jwk: Record<string, unknown> }; version: string;
  callerOf(bearer: string): Promise<Caller | undefined>;
  ask(c: Caller, q: { messageId: string; data: unknown }): Promise<Shown>;
  look(c: Caller, taskId: string): Promise<Shown | undefined>;
};
export const CARD_PATH = "/.well-known/agent-card.json", A2A_PATH = "/a2a", SKILL = "invoice-payment-status";
const MAX = 16_000, JSON_TYPE = "application/json";

export async function ownCard(d: Pick<ServeDeps, "url" | "cardKey" | "version">): Promise<AgentCard> {
  const none = { securityRequirements: [] };
  return generateAgentCardSignature(d.cardKey.jwk as never, { alg: "ES256", kid: d.cardKey.kid, typ: "JOSE" })({
    name: "Ledger Desk", description: "A bookkeeping worker for small businesses. It answers a supplier's agent about that supplier's own invoice.", version: d.version, provider: undefined,
    supportedInterfaces: [{ url: `${d.url}${A2A_PATH}`, protocolBinding: "JSONRPC", tenant: "", protocolVersion: A2A_PROTOCOL_VERSION }],
    capabilities: { streaming: false, pushNotifications: false, extensions: [] },
    securitySchemes: { partner: { scheme: { $case: "httpAuthSecurityScheme", value: { description: "A key agreed with the company beforehand", scheme: "bearer", bearerFormat: "" } } } },
    securityRequirements: [{ schemes: { partner: { list: [] } } }], defaultInputModes: [JSON_TYPE], defaultOutputModes: [JSON_TYPE], signatures: [],
    skills: [{ id: SKILL, name: "How my invoice stands", description: `Send one piece of data: {"skill":"${SKILL}","invoice":"AB-1234"}. You get its amount, its due date, and whether it is paid, planned, being decided or open. Only your own invoices. No bank details, no other supplier, no promise of a date.`, tags: ["invoice"], examples: [`{"skill":"${SKILL}","invoice":"AB-1234"}`], inputModes: [JSON_TYPE], outputModes: [JSON_TYPE], ...none }],
  });
}

const STATE = { working: TaskState.TASK_STATE_WORKING, completed: TaskState.TASK_STATE_COMPLETED, rejected: TaskState.TASK_STATE_REJECTED, failed: TaskState.TASK_STATE_FAILED };
const shown = (s: Shown): Task => ({
  id: s.taskId, contextId: s.contextId, status: { state: STATE[s.state], message: undefined, timestamp: s.at }, history: [], metadata: undefined,
  artifacts: s.answer ? [{ artifactId: "answer", name: "answer", description: "", parts: [{ content: { $case: "data", value: s.answer }, metadata: undefined, filename: "", mediaType: JSON_TYPE }], metadata: undefined, extensions: [] }] : [],
});
/** One message, one piece of data. Anything else is a question nobody here takes, and it is rejected like any other. */
function dataOf(m: Message): unknown {
  const p = m.parts.length === 1 && m.role === Role.ROLE_USER && !m.taskId ? m.parts[0]!.content : undefined;
  return p?.$case === "data" ? p.value : undefined;
}
export function handlerFor(d: ServeDeps, c: Caller, card: AgentCard): A2ARequestHandler {
  const no = async (): Promise<never> => { throw new errors.UnsupportedOperationError("not supported"); };
  async function* none(): AsyncGenerator<never, void, undefined> { throw new errors.UnsupportedOperationError("not supported"); }
  return {
    getAgentCard: async () => card, getAuthenticatedExtendedAgentCard: no,
    async sendMessage({ message: m }) {
      if (!m || !/^[\x21-\x7e]{1,200}$/.test(m.messageId)) throw new errors.RequestMalformedError("a message needs an ID of 1 to 200 plain characters");
      return shown(await d.ask(c, { messageId: m.messageId, data: dataOf(m) }));
    },
    async getTask({ id }) {
      const s = await d.look(c, id);
      if (!s) throw new errors.TaskNotFoundError("no such task"); // another partner's task doesn't exist for this one
      return shown(s);
    },
    cancelTask: no, listTasks: no, sendMessageStream: none, resubscribe: none, createTaskPushNotificationConfig: no, getTaskPushNotificationConfig: no, listTaskPushNotificationConfigs: no, deleteTaskPushNotificationConfig: no,
  };
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": JSON_TYPE, "cache-control": "no-store", ...headers } });
/** Undefined: not an A2A address. */
export async function serveA2A(req: Request, d: ServeDeps): Promise<Response | undefined> {
  const path = new URL(req.url).pathname;
  if (path !== CARD_PATH && path !== A2A_PATH) return undefined;
  if (path === CARD_PATH) return req.method === "GET" ? json(AgentCard.toJSON(await ownCard(d)), 200, { "cache-control": "public, max-age=300" }) : json({ error: "GET only" }, 405);
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  // Who it is comes first: an unknown agent's body is never read.
  const bearer = /^Bearer ([\x21-\x7e]{16,512})$/.exec(req.headers.get("authorization") ?? "")?.[1], c = bearer ? await d.callerOf(bearer) : undefined;
  if (!c) return json({ error: "unauthorized" }, 401, { "www-authenticate": "Bearer" });
  const text = Number(req.headers.get("content-length") ?? 0) > MAX ? undefined : await req.text();
  if (text === undefined || text.length > MAX) return json({ error: "too large" }, 413);
  const card = await ownCard(d), asked = req.headers.get("a2a-version") ?? "0.3";
  try { validateVersion(asked, card, "JSONRPC"); } catch (e) { return json({ jsonrpc: "2.0", id: null, error: JsonRpcTransportHandler.mapToJSONRPCError(e) }); }
  const r = await new JsonRpcTransportHandler(handlerFor(d, c, card)).handle(text, new ServerCallContext({ user: { isAuthenticated: true, userName: c.partner }, requestedVersion: asked }));
  if (Symbol.asyncIterator in r) return json({ jsonrpc: "2.0", id: null, error: { code: -32004, message: "not supported" } });
  return json(r);
}
