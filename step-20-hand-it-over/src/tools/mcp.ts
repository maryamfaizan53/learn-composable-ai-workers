// Exposure 1: the registry over MCP (step 6), with the standard SDK and MCP Apps only. Everything a client sees comes from the
// entry. The caller comes from the verified token (src/worker/index.ts), never from the arguments.
import { acceptedContent, inputRequired, type McpServer } from "@modelcontextprotocol/server";
import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import { callTool, type OnCall } from "./call.ts";
import { offered } from "./registry.ts";
import type { Answer, Env, Person, Tool } from "./define.ts";

/** No tool of ours reaches the open web. */
export const annotationsOf = (t: Tool) => ({ readOnlyHint: t.readOnlyHint, destructiveHint: t.destructiveHint, ...(t.idempotentHint !== undefined ? { idempotentHint: t.idempotentHint } : {}), openWorldHint: false });
export const metaOf = (t: Tool) => (t.screen ? { ui: { resourceUri: t.screen.uri, ...(t.screen.app ? { visibility: ["app" as const] } : {}) } } : undefined);

/**
 * Whether this request's client can show the owner a form (MCP elicitation). In the 2026-07-28 protocol each request carries
 * its own client capabilities; older clients declared them once at initialize. Claude.ai (December 2026) declares none, so a
 * confirmation there must not be asked as a form, and the model must never answer it.
 */
function canElicit(server: McpServer, ctx: unknown): boolean {
  const req = (ctx as { mcpReq?: { envelope?: Record<string, any>; _meta?: Record<string, any> } })?.mcpReq;
  const KEY = "io.modelcontextprotocol/clientCapabilities", caps = req?.envelope?.[KEY] ?? req?._meta?.[KEY];
  if (caps) return !!caps.elicitation;
  return !!(server as any).getClientCapabilities?.()?.elicitation || !!(server as any).server?.getClientCapabilities?.()?.elicitation;
}

export function exposeOverMcp(server: McpServer, env: Env, o: { only?: readonly string[]; onCall?: OnCall } = {}): void {
  for (const t of offered(env, o.only)) {
    const config = { title: t.title, description: t.description, inputSchema: t.input, outputSchema: t.output, annotations: annotationsOf(t) };
    const handler = async (args: unknown, ctx: any) => {
      const person: Person = {
        canAsk: canElicit(server, ctx),
        said: (key, schema) => acceptedContent(ctx.mcpReq.inputResponses, key, schema as never) as never,
        state: () => ctx.mcpReq.requestState?.() as string | undefined,
      };
      return toResult(await callTool(t, env, args, { person, ...(o.onCall ? { onCall: o.onCall } : {}) }));
    };
    const meta = metaOf(t);
    if (meta) registerAppTool(server, t.name, { ...config, _meta: meta } as never, handler as never);
    else server.registerTool(t.name, config as never, handler as never);
  }
}
function toResult(a: Answer) {
  if (a.ask) {
    const { key, message, schema, state } = a.ask;
    return inputRequired({ inputRequests: { [key]: inputRequired.elicit({ message, requestedSchema: schema as never }) }, ...(state !== undefined ? { requestState: state } : {}) });
  }
  return { ...(a.isError ? { isError: true } : {}), content: [{ type: "text" as const, text: a.text }], ...(a.data ? { structuredContent: a.data } : {}), ...(a.meta ? { _meta: a.meta } : {}) };
}
