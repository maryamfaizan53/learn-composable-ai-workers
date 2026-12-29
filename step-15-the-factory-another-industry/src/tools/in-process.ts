// Exposure 2: the registry as a list of functions (step 6), for a runtime that calls them itself. Plain data and one function
// each, with no runtime's own types: what a runtime needs on top of it belongs in its adapter (step 12).
import { z } from "zod";
import { callTool, type OnCall } from "./call.ts";
import { annotationsOf, metaOf } from "./mcp.ts";
import { offered } from "./registry.ts";
import type { Answer, Env, Tool } from "./define.ts";

export type LocalTool = {
  name: string; title: string; description: string;
  inputSchema: Record<string, unknown>; outputSchema: Record<string, unknown>;
  annotations: ReturnType<typeof annotationsOf>; _meta?: ReturnType<typeof metaOf>;
  /** Step 12: a field the model never sees. The runtime fills it with a key of its own that stays the same if the call is run again. */
  stableKey?: string;
  /** The caller's identity is already in it. A model gives the arguments and nothing else. */
  execute(args: unknown): Promise<Answer>;
};
/** A tool's schema says it is an object, a choice between shapes too: MCP asks for that, and so do model providers. */
const json = (t: Tool, side: "input" | "output") => ({ type: "object", ...z.toJSONSchema(t[side], { io: side }) }) as Record<string, unknown>;

export function inProcess(env: Env, o: { only?: readonly string[]; onCall?: OnCall } = {}): LocalTool[] {
  return offered(env, o.only).map((t) => {
    const meta = metaOf(t);
    return {
      name: t.name, title: t.title, description: t.description, inputSchema: json(t, "input"), outputSchema: json(t, "output"), annotations: annotationsOf(t),
      ...(meta ? { _meta: meta } : {}),
      execute: (args) => callTool(t, env, args, o.onCall ? { onCall: o.onCall } : {}),
    };
  });
}
