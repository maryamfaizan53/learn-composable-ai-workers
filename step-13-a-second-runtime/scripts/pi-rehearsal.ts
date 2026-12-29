// Step 19, drill 2: a Pi upgrade on a copy. Pi's stored format goes one way, so the question is what a conversation that is
// waiting for the owner's yes does when a newer Pi opens it, and what the old Pi does with the file afterwards.
//   npm run drill:pi -- --write <file>     with today's Pi: a run that waits for her approval, saved to <file>
//   npm run drill:pi -- --read <file>      opens a COPY of the file with the Pi of this folder and gives the answer
// The upgraded Pi goes into a copy of this whole folder, never into this one (docs/drills/2-pi-upgrade.md). No key, no model.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as wait } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { fileStorage, openHold } from "../src/runtime/pi-durable/storage.ts";

const RUN = "sunrise-bakery/metro-flour-terms", TASK = { id: "metro-flour-terms", revision: 2 };
export const piVersion = () => (JSON.parse(readFileSync(new URL("../node_modules/@earendil-works/pi-durable/package.json", import.meta.url), "utf8")) as { version: string }).version;
export function format(file: string): number {
  const db = new DatabaseSync(file, { readOnly: true });
  try { return Number((db.prepare("SELECT max(version) AS v FROM durable_schema").get() as { v: number }).v); } finally { db.close(); }
}
const runs = async (file: string) => openHold({ storage: await fileStorage(file) });

export async function write(file: string): Promise<{ pi: string; format: number }> {
  if (existsSync(file)) throw new Error(`${file} is already there: give a new name`);
  const r = await runs(file);
  await r.park(RUN, { task: TASK, for: ["approval"], until: new Date(Date.now() + 30 * 86_400_000).toISOString() });
  await wait(20);
  while (r.next().active) await wait(20); // until it sleeps
  await r.close();
  const about = { pi: piVersion(), format: format(file) };
  writeFileSync(`${file}.json`, JSON.stringify(about));
  return about;
}

/** Never opens the file itself, only a copy: opening may already change its format. */
export async function read(file: string, copy = `${file}.pi-${piVersion()}.sqlite`): Promise<{ writtenBy: string; pi: string; before: number; after?: number; answer?: string; refused?: string }> {
  const about = JSON.parse(readFileSync(`${file}.json`, "utf8")) as { pi: string };
  if (existsSync(copy)) throw new Error(`${copy} is already there: this Pi has read it once`);
  copyFileSync(file, copy);
  const out = { writtenBy: about.pi, pi: piVersion(), before: format(copy) };
  let r: Awaited<ReturnType<typeof runs>>;
  try { r = await runs(copy); } catch (e) { return { ...out, refused: (e as Error).message }; }
  try {
    r.alarm();
    if (!(await r.wake(RUN, { id: "metro-flour-terms:r2", kind: "approval" }))) return { ...out, after: format(copy), refused: "the sleeping run wasn't there" };
    writeFileSync(`${copy}.json`, JSON.stringify({ pi: out.pi }));
    return { ...out, after: format(copy), answer: "approve" };
  } finally { await r.close(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arg = (f: string) => { const i = process.argv.indexOf(f); return i > 0 ? process.argv[i + 1] : undefined; };
  const w = arg("--write"), r = arg("--read");
  if (!w === !r) { console.log("Usage: npm run drill:pi -- --write <file> | --read <file>"); process.exitCode = 1; }
  else console.log(await (w ? write(w) : read(r!)).catch((e: Error) => { process.exitCode = 1; return e.message; }));
}
