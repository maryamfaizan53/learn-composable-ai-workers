// Every tool the worker and the MCP server have, once (step 6). To add one, write its entry in a family file and list the family
// here; both exposures follow. Nothing else in src/ may define a tool (scripts/check-architecture.sh).
import { JOB } from "../role/job.ts";
import { bookTools } from "./book.ts";
import { closeTools } from "./close.ts";
import { computerTools } from "./computer.ts";
import { peopleTools } from "./people.ts";
import { entriesTools } from "./entries.ts";
import { inboxTools } from "./inbox.ts";
import { shopRulesTools } from "./shop-rules.ts";
import { skillTools } from "./skills.ts";
import { sourceTools } from "./sources.ts";
import type { Env, Tool } from "./define.ts";

export const TOOLS: readonly Tool[] = [...bookTools, ...inboxTools, ...closeTools, ...shopRulesTools, ...sourceTools, ...computerTools, ...skillTools, ...entriesTools, ...peopleTools];
export const toolNamed = (name: string) => TOOLS.find((t) => t.name === name);
/** The roles that may ask for a tool, from the Role Contract. Written there and nowhere else. */
export const rolesOf = (t: Tool): readonly string[] => JOB.contract.may.find((m) => m.name === t.action)?.asked_by ?? [];
/** What this company and this caller are offered, in the registry's order. `only` narrows it further. */
export const offered = (env: Env, only?: readonly string[]) => TOOLS.filter((t) => t.offered!(env) && (!only || only.includes(t.name)));
