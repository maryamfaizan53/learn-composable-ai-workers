// A tool's schema as a model provider takes it, for every runtime: no $schema line, and without a field the runtime fills in.
import type { LocalTool } from "./in-process.ts";

export function parametersOf(t: Pick<LocalTool, "inputSchema" | "stableKey">) {
  const { $schema: _, ...s } = t.inputSchema as { $schema?: string; properties?: Record<string, unknown>; required?: string[] };
  if (!t.stableKey) return s;
  const required = (s.required ?? []).filter((k) => k !== t.stableKey);
  return { ...s, properties: Object.fromEntries(Object.entries(s.properties ?? {}).filter(([k]) => k !== t.stableKey)), required: required.length ? required : undefined };
}
