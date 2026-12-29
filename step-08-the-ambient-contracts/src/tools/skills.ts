// load_skill, for a runtime that can't read skills itself (step 6). It returns the same text the MCP extension serves.
import { z } from "zod";
import type { SkillFile } from "../contracts/skill.ts";
import { no, tool } from "./define.ts";

export type SkillsEnv = { list(): Promise<SkillFile[]> };
export const skillTools = [
  tool("skills", {
    name: "load_skill", title: "Load a skill", action: "load_skill", readOnlyHint: true, destructiveHint: false,
    description: "Load one skill by its name: how this company wants a kind of work done. When a skill in your list fits the request, load it before you do anything else.",
    input: z.strictObject({ name: z.string().min(1).max(64) }), output: z.object({ name: z.string(), version: z.string() }),
    async run(s, { name }) {
      const all = await s.list(), it = all.find((x) => x.name === name);
      return it ? { text: it.text, data: { name, version: it.metadata.version } } : no(`There is no skill called "${name}". There are: ${all.map((x) => x.name).join(", ") || "none"}.`);
    },
  }),
];
/** What a model is told about the skills it can load: a name and when to use it, never the text. */
export const skillList = (all: SkillFile[]) => all.map((s) => `- ${s.name}: ${s.description}`).join("\n");
