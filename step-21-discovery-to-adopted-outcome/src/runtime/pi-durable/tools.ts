// Pi's shape for our list of tools (step 6), whichever exposure it came from. Pi checks the arguments against the same JSON
// Schema. A read, or a tool whose entry says a second run is harmless, may run again after a crash; nothing else does.
import { randomUUID } from "node:crypto";
import { defineTool } from "@earendil-works/pi-durable";
import type { LocalTool } from "../../tools/in-process.ts";
import { parametersOf } from "../../tools/parameters.ts";

type Api = { memo<T>(key: string, value: T, context: any): Promise<T> };

export function piTool(t: LocalTool) {
  return defineTool({
    name: t.name, description: t.description, parameters: parametersOf(t) as never,
    replay: t.annotations.readOnlyHint || t.annotations.idempotentHint ? "safe" : "never",
    execute: async (args: any, api: Api, context: any) => {
      // A random key memoized before the call: the same after a crash, unique across conversations. (Pi's task ids start again in
      // every store, so using one as the key made two conversations share a proposal.)
      const given = t.stableKey ? { ...args, [t.stableKey]: await api.memo("tool.key", `p:${randomUUID()}`, context) } : { ...args };
      const a = await t.execute(given);
      return { output: [{ type: "text" as const, text: a.text }] };
    },
  } as any);
}
