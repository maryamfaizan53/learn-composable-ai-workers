// Scores one sitting of a mock (step 22). It reads my answers from work/sittings.md and the key from the mock's answers.md, and it
// opens the key only for a sitting that says "Finished:". It writes nothing and calls nothing.
//   node --experimental-strip-types work/score.ts a        (or b), from the step's folder
import { readFileSync } from "node:fs";

/** The blueprint: how many questions each domain has in a whole mock (docs/pcsf-p-exam-guide.md, section 3). */
export const BLUEPRINT: Record<number, number> = { 1: 10, 2: 11, 3: 10, 4: 10, 5: 8, 6: 12, 7: 9 };
export type Key = Map<number, { right: string; domain: number; objective: string }>;
export type Sitting = { started: string | null; finished: string | null; answers: Map<number, string> };
const letters = (s: string) => s.split(",").map((x) => x.trim().toUpperCase()).filter(Boolean).sort().join(", ");

/** One mock's section: "Started:", "Finished:", then one line per question, "12. B". */
export function readSitting(text: string, mock: "A" | "B"): Sitting {
  const part = text.replace(/\r\n/g, "\n").split(/^## /m).find((p) => new RegExp(`^Mock ${mock}\\b`).test(p));
  if (!part) throw new Error(`work/sittings.md has no section "## Mock ${mock}"`);
  const answers = new Map<number, string>();
  for (const m of part.matchAll(/^(\d+)\.[ \t]*([A-Fa-f](?:[ \t]*,[ \t]*[A-Fa-f])*)?[ \t]*$/gm)) {
    const n = Number(m[1]);
    if (answers.has(n)) throw new Error(`question ${n} is answered twice`);
    if (m[2]) answers.set(n, letters(m[2]));
  }
  const time = (w: string) => part.match(new RegExp(`^${w}: *(\\S.*)$`, "m"))?.[1]?.trim() ?? null;
  return { started: time("Started"), finished: time("Finished"), answers };
}

/** The key: "**12. B.** why ... *PCSF-P Domain 3, Name (3.2 Objective)...*". The domain and objective are the ones each answer names. */
export function readKey(text: string): Key {
  const key: Key = new Map(), parts = text.replace(/\r\n/g, "\n").split(/^(?=\*\*\d+\. [A-F])/m).filter((p) => /^\*\*\d+\. [A-F]/.test(p));
  for (const p of parts) {
    const a = p.match(/^\*\*(\d+)\. ([A-F](?:, [A-F])*)\.\*\*/), d = p.match(/Domain (\d)/), o = p.match(/\((\d\.\d+) /);
    if (!a || !d) throw new Error(`I can't read this answer: ${p.slice(0, 20)}`);
    if (key.has(Number(a[1]))) throw new Error(`question ${a[1]} is in the key twice`);
    key.set(Number(a[1]), { right: letters(a[2]!), domain: Number(d[1]), objective: o?.[1] ?? "" });
  }
  return key;
}

export type Score = { right: number; of: number; percent: number; domains: { domain: number; right: number; of: number; percent: number }[]; missed: { n: number; domain: number; objective: string; blank: boolean }[] };
export function score(key: Key, s: Sitting): Score {
  for (const n of s.answers.keys()) if (!key.has(n)) throw new Error(`there is no question ${n} in the key`);
  const all = [...key].sort((a, b) => a[0] - b[0]), ok = (n: number) => s.answers.get(n) === key.get(n)!.right;
  const domains = [...new Set(all.map(([, k]) => k.domain))].sort().map((domain) => { const mine = all.filter(([, k]) => k.domain === domain), right = mine.filter(([n]) => ok(n)).length; return { domain, right, of: mine.length, percent: (100 * right) / mine.length }; });
  const right = all.filter(([n]) => ok(n)).length;
  return { right, of: all.length, percent: (100 * right) / all.length, domains, missed: all.filter(([n]) => !ok(n)).map(([n, k]) => ({ n, domain: k.domain, objective: k.objective, blank: !s.answers.has(n) })) };
}

/** The readiness gate. Percent isn't rounded, so 74.9 is not 75. */
export function gate(mock: "A" | "B", s: Score): { holds: boolean; why: string[] } {
  const why: string[] = [], bar = mock === "A" ? 75 : 80;
  if (s.percent < bar) why.push(`${s.percent.toFixed(1)} percent, and Mock ${mock} needs ${bar}`);
  if (mock === "B") for (const d of s.domains) if (d.percent < 70) why.push(`domain ${d.domain} is at ${d.percent.toFixed(1)} percent, and each needs 70`);
  return { holds: why.length === 0, why };
}

/** Mock B counts at least two days after Mock A. */
export function tooSoon(a: Sitting, b: Sitting): string | null {
  const [end, start] = [Date.parse(a.finished ?? ""), Date.parse(b.started ?? "")];
  if (Number.isNaN(end) || Number.isNaN(start)) return "the times of the two sittings aren't both readable, so check the two days by hand";
  return start - end < 2 * 86_400_000 ? "Mock B was less than two days after Mock A" : null;
}
export function report(mock: "A" | "B", s: Score, extra: string[] = []): string {
  const g = gate(mock, s), why = [...g.why, ...extra];
  return [`Mock ${mock}: ${s.right} of ${s.of} (${s.percent.toFixed(1)} percent)`, ...s.domains.map((d) => `  Domain ${d.domain}: ${d.right} of ${d.of} (${d.percent.toFixed(1)} percent)`),
    `Missed: ${s.missed.map((m) => `${m.n}${m.blank ? " blank" : ""} (${m.objective || `domain ${m.domain}`})`).join(", ") || "none"}`,
    why.length ? `The gate for Mock ${mock} does NOT hold: ${why.join("; ")}` : `The gate for Mock ${mock} holds`].join("\n");
}

if (process.argv[1]?.endsWith("score.ts")) {
  const mock = process.argv[2]?.toUpperCase();
  if (mock !== "A" && mock !== "B") throw new Error("which mock? node --experimental-strip-types work/score.ts a");
  const file = readFileSync(new URL("sittings.md", import.meta.url), "utf8"), mine = readSitting(file, mock);
  if (!mine.finished) throw new Error(`Mock ${mock} has no "Finished:" line. The key stays closed until the sitting is over.`);
  const key = readKey(readFileSync(new URL(`../mock-${mock.toLowerCase()}/answers.md`, import.meta.url), "utf8")), s = score(key, mine);
  for (const d of s.domains) if (d.of !== BLUEPRINT[d.domain]) throw new Error(`domain ${d.domain} has ${d.of} questions in the key, and the guide says ${BLUEPRINT[d.domain]}`);
  const soon = mock === "B" ? tooSoon(readSitting(file, "A"), mine) : null;
  console.log(report(mock, s, soon ? [soon] : []));
}
