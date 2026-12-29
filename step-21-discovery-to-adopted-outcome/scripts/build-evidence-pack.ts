// Step 20: the evidence pack for a client's review. It copies what the repo already holds into handover/evidence/, and works out
// the rest from files: no clock, no network and no model, so the same commit always gives the same pack.
//   npm run evidence            builds it
//   npm run evidence -- --check builds it beside the committed one and fails if they differ
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
/** The suites a client asks about. A suite with no report on an adapter is said to have none; it is never left out in silence. */
const SUITES = ["duty", "intake", "identity", "human", "browser", "computer", "memory", "handoff", "partner", "autonomy", "commerce", "stop", "field"];
const ONE_FILE: Record<string, string> = { browser: "browser-step-21.md", computer: "computer-step-21.md", identity: "identity-1.md", memory: "recall-step-21.md" };
/** What may never leave in a pack: the shapes of keys, tokens, connection strings and private keys, and phone numbers. */
const SECRETS = /-----BEGIN [A-Z ]*PRIVATE KEY|postgres(?:ql)?:\/\/[^\s"']+:[^\s"']+@|\bsk-[A-Za-z0-9_-]{16,}|\bgsk_[A-Za-z0-9]{16,}|\bAKIA[A-Z0-9]{12,}|\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}|\+92\d{10}\b/;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const list = (dir: string): string[] => !existsSync(dir) ? [] : readdirSync(dir).sort().flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? list(p) : [p]; });

export type Pack = Map<string, string>;
export function pack(root = ROOT): Pack {
  const out: Pack = new Map(), missing: string[] = [];
  const read = (f: string) => readFileSync(join(root, f), "utf8");
  const copy = (from: string, to: string) => { if (existsSync(join(root, from))) out.set(to, read(from)); else missing.push(`${to}: there is no ${from}`); };

  // 1. The evals: the golden suites, and each brick's own suite, on both runtimes.
  copy("evals/report.md", "evals/golden.pi-durable.md");
  copy("evals/report.claude-managed-agents.md", "evals/golden.claude-managed-agents.md");
  for (const s of SUITES) {
    copy(`evals/reports/${ONE_FILE[s] ?? `${s}.md`}`, `evals/${s}.pi-durable.md`);
    copy(`evals/reports/${s}.claude-managed-agents.md`, `evals/${s}.claude-managed-agents.md`);
  }
  copy("evals/reports/clinic-billing-desk.md", "evals/clinic.md");
  copy("evals/floors.yaml", "evals/floors.yaml");
  copy("evals/seeded-faults.md", "evals/seeded-faults.md");
  copy("evals/calibration.md", "evals/calibration.md");
  copy("evals/compare.md", "evals/compare.md");

  // 2. The rules in the code, checked now.
  const check = spawnSync("bash", ["scripts/check-architecture.sh"], { cwd: root, encoding: "utf8" });
  out.set("architecture.txt", `$ bash scripts/check-architecture.sh\n${check.stdout}${check.stderr}exit ${check.status}\n`);
  copy("scripts/adapter-changes.txt", "adapter-changes.txt");

  // 3. What runs: the pinned versions, and a hash of every file that says what a worker may do.
  const lock = JSON.parse(read("package-lock.json")) as { packages: Record<string, { version?: string; integrity?: string }> };
  const own = JSON.parse(read("package.json")) as { dependencies: Record<string, string> };
  out.set("versions.md", `# The versions that run\n\nFrom \`package-lock.json\`. \`npm ci\` installs exactly these.\n\n| Package | Version | Integrity |\n| --- | --- | --- |\n${
    Object.keys(own.dependencies).sort().map((d) => { const p = lock.packages[`node_modules/${d}`]; return `| ${d} | ${p?.version ?? "not locked"} | \`${(p?.integrity ?? "none").slice(0, 24)}\` |`; }).join("\n")}\n`);
  const rules = ["manifests", "duties", "autonomy", "commerce", "partners", "contacts", "browser", "computer", "model-policies", "team", "skills"].flatMap((d) => list(join(root, d))).map((f) => relative(root, f));
  out.set("manifests.md", `# What the workers may do, by hash\n\nOne line for each file that sets a role, a duty, a limit or a policy. A changed line means a changed rule.\n\n| File | sha256 |\n| --- | --- |\n${
    rules.map((f) => `| ${f} | \`${sha(read(f))}\` |`).join("\n")}\n`);

  // 4. The list of it all, with what is missing said first.
  out.set("README.md", `# The evidence pack

Built by \`npm run evidence\` from the repo. Nobody edits it by hand, and the same commit always gives the same pack.

**Read this first.** Every eval here ran on written answers with simulated people. They prove that the rules hold in code, on both runtimes. They don't show how good a live model's answers are.

## Not here yet

${missing.length ? missing.sort().map((m) => `- ${m}`).join("\n") : "Nothing is missing."}

## What is here

| File | sha256 |
| --- | --- |
${[...out].sort(([a], [b]) => (a < b ? -1 : 1)).map(([f, text]) => `| [${f}](${f}) | \`${sha(text)}\` |`).join("\n")}
`);
  for (const [f, text] of out) { const hit = SECRETS.exec(text); if (hit) throw new Error(`${f} holds something that looks like a secret (${hit[0].slice(0, 6)}…). Nothing was written.`); }
  return out;
}

export function write(to: string, p: Pack) {
  for (const f of list(to)) if (!p.has(relative(to, f))) unlinkSync(f);
  for (const [f, text] of p) { const at = join(to, f); mkdirSync(dirname(at), { recursive: true }); writeFileSync(at, text); }
}
export const packHash = (p: Pack) => sha([...p].sort(([a], [b]) => (a < b ? -1 : 1)).map(([f, t]) => `${f}\0${sha(t)}`).join("\n"));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const home = join(ROOT, "handover/evidence"), p = pack();
  if (process.argv.includes("--check")) {
    const now = new Map(list(home).map((f) => [relative(home, f), readFileSync(f, "utf8")]));
    const other = [...new Set([...now.keys(), ...p.keys()])].filter((f) => now.get(f) !== p.get(f)).sort();
    if (other.length) { console.error(`handover/evidence/ isn't what this code gives. Run npm run evidence.\n  ${other.join("\n  ")}`); process.exit(1); }
    console.log(`The pack is up to date: ${p.size} files, ${packHash(p)}`);
  } else { write(home, p); console.log(`${p.size} files in handover/evidence/, ${packHash(p)}`); }
}
