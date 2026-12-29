// Step 11: how a person labels. It shows one thing at a time and writes down one key. It refuses to run without a terminal, so a
// script or an agent can't label by piping answers in, and it never shows what the judge or the worker said.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

export const readLines = <T>(file: URL, parse: (x: unknown) => T): T[] => (existsSync(file) ? readFileSync(file, "utf8").split("\n").filter((l) => l.trim()).map((l) => parse(JSON.parse(l))) : []);

export type Question = { key: string; show: string; ask: string; keys: Record<string, string> };
/** Asks what has no answer yet. `keep` gets each answer as it is given, so stopping loses nothing. */
export async function askAll(todo: Question[], keep: (key: string, answer: string) => void): Promise<number> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error("labels are a person's: run this in your own terminal");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  let n = 0;
  try {
    for (const [i, q] of todo.entries()) {
      console.log(`\n--- ${i + 1} of ${todo.length} ---\n${q.show}\n`);
      const hint = Object.entries(q.keys).map(([k, v]) => `${k} = ${v}`).join(", ");
      let a = "";
      while (!(a in q.keys) && a !== "q") a = (await rl.question(`${q.ask}  (${hint}, q = stop for now) `)).trim().toLowerCase();
      if (a === "q") break;
      keep(q.key, q.keys[a]);
      n++;
    }
  } finally {
    rl.close();
  }
  return n;
}
export const append = (file: URL, row: object) => appendFileSync(file, JSON.stringify(row) + "\n");
export const who = () => { const i = process.argv.indexOf("--by"), by = i > 0 ? process.argv[i + 1] : ""; if (!by) throw new Error("say who labels: --by <your name>"); return by; };
