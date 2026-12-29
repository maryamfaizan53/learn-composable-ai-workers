// Pi's shape for our list of tools (step 6), whichever exposure it came from. Pi checks the arguments against the same JSON
// Schema. A read, or a tool whose entry says a second run is harmless, may run again after a crash; nothing else does.
import { defineTool } from "@earendil-works/pi-durable";
import type { LocalTool } from "../tools/in-process.ts";
import type { Answer } from "../tools/define.ts";

export type Api = { memo<T>(key: string, value: T, context: any): Promise<T> };
type Fill = (api: Api, context: any) => Promise<string>;

/** The schema as a model provider takes it: no $schema line, and without the fields the caller fills in itself. */
export function parametersOf(t: LocalTool, filled: readonly string[] = []) {
  const { $schema: _, ...s } = t.inputSchema as { $schema?: string; properties?: Record<string, unknown>; required?: string[] };
  if (!filled.length) return s;
  const required = (s.required ?? []).filter((k) => !filled.includes(k));
  return { ...s, properties: Object.fromEntries(Object.entries(s.properties ?? {}).filter(([k]) => !filled.includes(k))), ...(required.length ? { required } : { required: undefined }) };
}
export function piTool(t: LocalTool, o: {
  /** Fields the channel knows and a model must not make up, such as the message's own id. */
  fills?: Record<string, Fill>;
  /** Changes the arguments before the tool sees them (a masked name put back). */
  given?(args: Record<string, unknown>): Promise<Record<string, unknown>>;
  /** What the model reads, when this channel's words differ from the answer's own. */
  says?(a: Answer): string | Promise<string>;
} = {}) {
  const fills = Object.entries(o.fills ?? {});
  return defineTool({
    name: t.name, description: t.description, parameters: parametersOf(t, fills.map(([k]) => k)) as never,
    replay: t.annotations.readOnlyHint || t.annotations.idempotentHint ? "safe" : "never",
    execute: async (args: any, api: any, context: any) => {
      let given: Record<string, unknown> = o.given ? await o.given(args) : { ...args };
      for (const [k, f] of fills) given = { ...given, [k]: await f(api, context) };
      const a = await t.execute(given);
      return { output: [{ type: "text" as const, text: a.isError || !o.says ? a.text : await o.says(a) }] };
    },
  } as any);
}
