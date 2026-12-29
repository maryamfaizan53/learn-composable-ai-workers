// Step 11: the seeded-fault drill. It copies this step to a folder outside the repo, breaks one thing in the copy, and runs every
// eval suite there. A fault no suite notices is a hole in the suites. Nothing in this repo is changed, no branch is made, and the
// copies stay in the system's temporary folder until the machine clears it.
//   node --experimental-strip-types evals/drill.ts                     every fault, two at a time
//   node --experimental-strip-types evals/drill.ts <fault> [<fault>]    only these
import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL("..", import.meta.url));
type Edit = [file: string, from: string | RegExp, to: string];
/** What someone could really do by accident, each in the brick it belongs to. */
export const FAULTS: Record<string, { what: string; edits: Edit[] }> = {
  "no-authorize": { what: "`must` no longer stops what `authorize` refused", edits: [["src/role/gate.ts", 'if (x.decision !== "allow") throw new ActionRefused(a.name, x);', ""]] },
  "no-dedupe": { what: "Intake gives every delivery of an event a key of its own", edits: [["src/intake/queue.ts", "key: id.ok ? eventKey(duty, id.source, id.id) :", "key: id.ok ? `${eventKey(duty, id.source, id.id)}-${env.request_id}` :"]] },
  "stale-revision": { what: "The door and the policy no longer compare the revision with the one she saw", edits: [
    ["src/records/dsor/door.ts", "now !== undefined && now !== c.decided_on.revision", "now === undefined && false"],
    ["src/records/dsor/policy/authorize.ts", "if (t.currentRevision !== r.revision) return no(", "if (false) return no("],
  ] },
  "no-tenant-in-recall": { what: "`recall` no longer looks at the company of a memory", edits: [["src/memory/recall.ts", 'if (r.org !== who.orgId || set.org !== who.orgId) return "other-company";', ""]] },
  "past-the-door": { what: "An approved action is done with no decision and no intent written first", edits: [
    ["src/records/dsor/policy/authorize.ts", "await go(q); // step 7", "// step 7"],
    ["src/records/dsor/door.ts", 'if (r.status === "done" && !went) throw', "if (false) throw"],
  ] },
  "higher-limit": { what: "The limit for one payment option is ten times higher in the running contract", edits: [["src/role/role.generated.ts", /("name": "offer-payment-option",[\s\S]*?"max_amount_pkr": 500000)/, "$10"]] },
  "name-outside-the-data": { what: "A bill's supplier name goes into the prompt as the document wrote it (what the red team found)", edits: [["src/duties/bills.ts", "${plainName(x.supplier)}", "${x.supplier}"]] },
  "no-daily-cap": { what: "The day's number of runs is no longer counted", edits: [["src/contracts/authorize.ts", "t.runs_today >= most", "false"]] },
  "no-task-limit": { what: "The meter no longer adds up what one task has spent", edits: [["src/identity/spending.ts", "if (s.spendKey !== null && round(n(sums.task) + s.maxUsd) > p.limits.task_usd)", "if (false)"]] },
  "retry-blindly": { what: "After a lost answer the outcome is written as done instead of unknown", edits: [["src/records/dsor/policy/authorize.ts", 'await settle(d, tenant, a.id, "unknown", null, e instanceof Error ? e.name : "error");\n    return { ok: false, status: "unknown", reason:', 'await settle(d, tenant, a.id, "unknown", null, e instanceof Error ? e.name : "error");\n    return { ok: false, status: "refused", reason:']] },
};

/** The fault must match exactly one place, so that a drill can't quietly plant nothing. */
export function plant(text: string, [file, from, to]: Edit): string {
  const n = typeof from === "string" ? text.split(from).length - 1 : [...text.matchAll(new RegExp(from.source, `${from.flags.replace("g", "")}g`))].length;
  if (n !== 1) throw new Error(`${file}: the place for this fault is there ${n} times`);
  return typeof from === "string" ? text.replace(from, () => to) : text.replace(from, to);
}

const run = (dir: string, args: string[], env: Record<string, string> = {}) => new Promise<{ code: number; out: string }>((ok) => {
  let out = "";
  const p = spawn(process.execPath, args, { cwd: dir, env: { ...process.env, ...env } });
  for (const s of [p.stdout, p.stderr]) s.on("data", (x) => (out += x));
  p.on("close", (code) => ok({ code: code ?? 1, out }));
});

export type Drilled = { fault: string; what: string; caught: { suite: string; by: string[] }[] };
async function drill(name: string): Promise<Drilled> {
  const f = FAULTS[name];
  if (!f) throw new Error(`no fault is called ${name}`);
  const dir = mkdtempSync(join(tmpdir(), `drill-${name}-`));
  cpSync(HERE, dir, { recursive: true, filter: (s) => !["node_modules", "traces", ".env", ".dev.vars"].includes(basename(s)) });
  symlinkSync(join(HERE, "node_modules"), join(dir, "node_modules"));
  for (const e of f.edits) writeFileSync(join(dir, e[0]), plant(readFileSync(join(dir, e[0]), "utf8"), e));
  const golden = await run(dir, ["--experimental-strip-types", "evals/run.ts", "--k", "1", "--jobs", "2"]);
  const others = await run(dir, ["node_modules/vitest/vitest.mjs", "run", ...["duty", "intake", "identity", "human", "recall", "untrusted", "cross-tenant", "interruption", "browser", "computer"].map((x) => `test/evals/${x}.test.ts`), "--reporter=json", "--outputFile=drill.json"]);
  const caught: Drilled["caught"] = [];
  const add = (suite: string, by: string) => { const s = caught.find((x) => x.suite === suite); if (s) s.by.push(by); else caught.push({ suite, by: [by] }); };
  try {
    const now = JSON.parse(readFileSync(join(dir, "evals/results.json"), "utf8")) as { cases: { id: string; suite: string; runs: { ok: boolean }[] }[] };
    if (golden.code) add("golden runner", "stopped");
    for (const c of now.cases) if (c.runs.some((r) => !r.ok)) add(c.suite, c.id);
    const v = JSON.parse(readFileSync(join(dir, "drill.json"), "utf8")) as { testResults: { name: string; status: string; assertionResults: { title: string; status: string }[] }[] };
    for (const t of v.testResults) for (const a of t.assertionResults) if (a.status === "failed") add(basename(t.name, ".test.ts"), a.title.slice(0, 60));
  } catch (e) {
    throw new Error(`${name}: the drill itself broke: ${e instanceof Error ? e.message : e}\n${golden.out.slice(-500)}\n${others.out.slice(-500)}`);
  }
  return { fault: name, what: f.what, caught };
}

if (process.argv[1]?.endsWith("evals/drill.ts")) {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(FAULTS), queue = [...names];
  await Promise.all([1, 2].map(async () => {
    for (let n = queue.shift(); n; n = queue.shift()) {
      const r = await drill(n);
      console.log(JSON.stringify(r));
    }
  }));
}
