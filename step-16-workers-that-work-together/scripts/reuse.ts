// How much of the second worker is the first one's bricks (step 15): npm run reuse. It counts, and says how it counts, so nobody has
// to believe a percentage. Two counts: what git says changed since this step began, and what the clinic's code really imports.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

const START = "05c2e7f"; // "step-15: start from step 14's code"
const git = (...a: string[]) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 26 }).trim();
const lines = (f: string) => readFileSync(f, "utf8").split("\n").filter((l) => l.trim()).length;
const DOCS = /\.md$|^LICENSE/, GEN = /\.generated\.ts$|\.snap$|^evals\/(report|results)|^reports\//;
const KINDS: [name: string, test: RegExp][] = [
  ["The clinic's data (contract, manifest, duties, policies, contacts, skill)", /^(manifests\/(contracts\/)?clinic|duties\/clinic|model-policies\/(shifa|kohsar)|clinic\/|skills\/panel-claims)/],
  ["The clinic's own code", /^src\/clinic\//],
  ["The clinic's contract for its results", /^src\/contracts\/clinic-result\.ts$/],
  ["The clinic's cases, fixture and tests", /^(evals\/cases\/clinic|fixtures\/shifa|test\/clinic|vitest\.clinic|scripts\/(clinic-evals|reuse)\.ts)/],
  ["Bricks changed for the clinic", /^(src|scripts|package\.json|migrations)/],
  ["The bricks' tests changed or added", /^(test|vitest)/],
];
const base = git("rev-parse", "--show-prefix"), now = git("diff", "--numstat", "--relative", START, "--", ".").split("\n").concat(git("ls-files", "--others", "--exclude-standard").split("\n").filter(Boolean).map((f) => `${lines(f)}\t0\t${f}`)).filter(Boolean);
const table = new Map(KINDS.map(([n]) => [n, { files: [] as string[], added: 0, removed: 0 }]));
const seen = new Set<string>();
for (const l of now) {
  const [a, r, f] = l.split("\t") as [string, string, string];
  if (seen.has(f) || DOCS.test(f) && !f.startsWith("skills/") || GEN.test(f) || f === "package-lock.json") continue;
  seen.add(f);
  const k = KINDS.find(([, t]) => t.test(f));
  if (!k) continue;
  const row = table.get(k[0])!;
  row.files.push(f); row.added += Number(a) || 0; row.removed += Number(r) || 0;
}
// What the clinic's code reaches: every file its imports lead to, types included.
const imports = JSON.parse(readFileSync("package.json", "utf8")).imports as Record<string, Record<string, string>>, reached = new Set<string>(), todo = ["src/clinic/intake.ts", "src/clinic/actions.ts", "src/inbox/approval-page.ts", "src/runtime/index.ts", "src/models/port.ts"];
while (todo.length) {
  const f = todo.pop()!;
  if (reached.has(f) || !existsSync(f)) continue;
  reached.add(f);
  for (const m of readFileSync(f, "utf8").matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
    const to = m[1]!;
    if (to.startsWith(".")) todo.push(normalize(join(dirname(f), to)));
    else if (imports[to]) todo.push(normalize(imports[to]["clinic-billing-desk"]!));
  }
}
const code = [...reached].filter((f) => f.endsWith(".ts") && !GEN.test(f)), own = code.filter((f) => /^src\/(clinic\/|contracts\/clinic-result)/.test(f)), changed = table.get("Bricks changed for the clinic")!.files;
const shared = code.filter((f) => !own.includes(f)), touched = shared.filter((f) => changed.includes(f)), sum = (fs: string[]) => fs.reduce((s, f) => s + lines(f), 0);
const commits = git("log", "--reverse", "--format=%h %s", `${START}..HEAD`, "--", ".").split("\n").filter((l) => /brick change/.test(l));
const n = (x: number) => x.toLocaleString("en-US"), pct = (a: number, b: number) => `${((100 * a) / b).toFixed(1)}%`;
const findings = existsSync("evals/brick-findings.md") ? readFileSync("evals/brick-findings.md", "utf8").trim() : "";
writeFileSync("REUSE.md", `# What the second worker reused

Written by \`npm run reuse\` (scripts/reuse.ts). Don't edit it: change the script, or evals/brick-findings.md, and run it again.

## What the clinic's code runs on

Every file the clinic's worker reaches through its imports, generated files left out, blank lines not counted.

| | Files | Lines |
| --- | --- | --- |
| The clinic's own | ${own.length} | ${n(sum(own))} |
| Bricks, unchanged since the bookkeeping worker | ${shared.length - touched.length} | ${n(sum(shared) - sum(touched))} |
| Bricks that had to change | ${touched.length} | ${n(sum(touched))} |

So ${pct(sum(shared), sum(code))} of the lines it runs on are shared, and ${pct(sum(own), sum(code))} are its own. **Read that with care:** a file counts as shared when it is imported, even if the clinic uses one function of it, and long shared files make the number look better than the work felt. The table below is the honest measure of the work.

## What was written or changed since step 14's code

| Kind | Files | Lines added | Lines removed |
| --- | --- | --- | --- |
${[...table].map(([k, r]) => `| ${k} | ${r.files.length} | ${n(r.added)} | ${n(r.removed)} |`).join("\n")}

## The brick changes, each in a commit of its own

${commits.map((c) => `- \`${c.slice(0, c.indexOf(" "))}\` ${c.slice(c.indexOf(" ") + 1).replace(/^step-15: /, "")}`).join("\n")}

The files they touched: ${changed.filter((f) => f.startsWith("src/")).map((f) => `\`${f}\``).join(", ")}.

${findings}

## What it cost

| | The bookkeeping worker | The clinic's worker |
| --- | --- | --- |
| Hours of a person | **TO WRITE** (Part II and steps 1 to 14) | **TO WRITE** |
| Money spent on models and hosting | **TO WRITE** | Rs 0 so far: no live run and no deploy |
`);
void base;
console.log(readFileSync("REUSE.md", "utf8").split("\n").filter((l) => l.startsWith("|") || l.startsWith("So ")).join("\n"));
