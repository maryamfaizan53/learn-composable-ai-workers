// The five tools a model sees for the worker's own computer, when someone asks for something the computer does. No shell, no
// host, no path outside the folder, and no way to give it code (my design call, Part II). The code is src/computer/surface.ts,
// which also asks this company's own file (src/records/dsor/policy/computer.ts) after the contract.
import { z } from "zod";
import { computerSurface, type SurfaceDeps } from "../computer/surface.ts";
import { tool, type Answer } from "./define.ts";

export type ComputerEnv = SurfaceDeps;
const Said = z.object({ said: z.string() }), NOTHING = z.strictObject({});
const say = async (t: Promise<string>): Promise<Answer> => { const text = await t; return { text, data: { said: text }, ...(text.startsWith("Not allowed:") ? { isError: true as const } : {}) }; };

export const computerTools = [
  tool("computer", {
    name: "start_computer", title: "Start the computer", action: "start_computer", readOnlyHint: false, destructiveHint: false, idempotentHint: true,
    description: "Start this company's computer, for month-end work on files only. It costs money: a question the other tools answer doesn't need it.",
    input: NOTHING, output: Said, run: (d) => say(computerSurface(d).start()),
  }),
  tool("computer", {
    name: "run_job", title: "Run one approved script", action: "run_job", readOnlyHint: false, destructiveHint: false, idempotentHint: true,
    description: "Run one approved script by name. The only one is reconcile-bank, which matches the month's bank to the books and writes the workbook.",
    input: z.strictObject({ job: z.string().max(60) }), output: Said, run: (d, { job }) => say(computerSurface(d).run(job)),
  }),
  tool("computer", {
    name: "read_file", title: "Read a file of the working folder", action: "read_file", readOnlyHint: true, destructiveHint: false,
    description: "Read one file of the working folder, for example in/bank.csv, in/books.csv or out/workbook.xlsx.",
    input: z.strictObject({ name: z.string().max(100) }), output: Said, run: (d, { name }) => say(computerSurface(d).read(name)),
  }),
  tool("computer", {
    name: "save_folder", title: "Keep the result", action: "save_folder", readOnlyHint: false, destructiveHint: false, idempotentHint: true,
    description: "Keep the result for next time.",
    input: NOTHING, output: Said, run: (d) => say(computerSurface(d).save()),
  }),
  tool("computer", {
    name: "stop_computer", title: "Stop the computer", action: "stop_computer", readOnlyHint: false, destructiveHint: false, idempotentHint: true, evenIfRefused: true,
    description: "Stop the computer. Always do this when the work is done.",
    input: NOTHING, output: Said, run: (d) => say(computerSurface(d).stop()),
  }),
];
