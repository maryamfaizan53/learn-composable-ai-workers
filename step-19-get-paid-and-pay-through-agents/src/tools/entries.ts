// The first tool of Part II: how many entries today. Read-only, and the company is the signed-in one.
import { z } from "zod";
import { countEntriesToday, type Entry } from "../count-entries-today.ts";
import { tool } from "./define.ts";

export type EntriesEnv = { read(): Promise<readonly Entry[]>; now(): Date };
export const entriesTools = [
  tool("entries", {
    name: "count_entries_today", title: "Entries today", action: "daily_list", readOnlyHint: true, destructiveHint: false,
    description: "Counts the entries this shop recorded in today's business day (4 AM to 4 AM Karachi). Takes no input.",
    input: z.strictObject({}), output: z.object({ entries: z.number().int() }),
    async run(e, _, { ctx }) {
      const entries = countEntriesToday(await e.read(), ctx.companyId, e.now());
      return { text: String(entries), data: { entries } };
    },
  }),
];
