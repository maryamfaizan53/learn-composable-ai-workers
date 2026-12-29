// The MCP path of a worker (step 6): the same registry behind an MCP server, read back through a client as the same plain list.
// A runtime that only speaks MCP, and any other company's client, sees exactly this. In process it costs a round trip in memory.
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport, McpServer } from "@modelcontextprotocol/server";
import { exposeOverMcp } from "./mcp.ts";
import type { OnCall } from "./call.ts";
import type { Env } from "./define.ts";
import type { LocalTool } from "./in-process.ts";

export async function overMcp(env: Env, o: { only?: readonly string[]; onCall?: OnCall } = {}): Promise<LocalTool[]> {
  const server = new McpServer({ name: "ledger-desk-worker", version: "0.1.0" }), client = new Client({ name: "worker", version: "0.1.0" });
  exposeOverMcp(server, env, o);
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(b);
  await client.connect(a);
  return toolsOf(client);
}
/** What a client was given, in the shape the in-process list has. */
export async function toolsOf(client: Client): Promise<LocalTool[]> {
  return (await client.listTools()).tools.map((t) => ({
    name: t.name, title: t.title!, description: t.description!, inputSchema: t.inputSchema, outputSchema: t.outputSchema!, annotations: t.annotations as LocalTool["annotations"],
    ...(t._meta ? { _meta: t._meta as LocalTool["_meta"] } : {}),
    async execute(args) {
      const r = await client.callTool({ name: t.name, arguments: (args ?? {}) as Record<string, unknown> });
      const text = (r.content as { type: string; text?: string }[]).map((c) => c.text ?? "").join("\n");
      return { text, ...(r.structuredContent ? { data: r.structuredContent as Record<string, unknown> } : {}), ...(r.isError ? { isError: true as const } : {}) };
    },
  }));
}
