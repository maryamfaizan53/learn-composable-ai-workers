// My traces on this computer, from an eval of one simulated day (scripted answers: nothing is called or spent).
//   npm run traces                              the reference day's dashboard, to reports/observability/
//   npm run traces -- --why metro-flour-terms   why did it do that? (a task)
//   npm run traces -- --quiet quiet-monday      why did it stay quiet? (every event of a day)
//   npm run traces -- --day obs-exporter-broken another case, such as one with an alert
import { mkdirSync, writeFileSync } from "node:fs";
import { loadCases, runCase } from "../evals/run.ts";
import { dashboardPage } from "../src/observability/dashboard.ts";
import { explainCase, explainRun } from "../src/observability/explain.ts";
import { summarise } from "../src/observability/summary.ts";

const arg = (f: string) => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : undefined);
const quiet = arg("--quiet"), why = arg("--why"), id = quiet ?? arg("--day") ?? "ref-whole-day";
const c = loadCases().find((x) => x.id === id);
if (!c) throw new Error(`no case is called ${id}`);
const r = await runCase(c, "pi-durable"), lines = r.observability.lines.filter((l) => l.org === c.tenant);
if (why) console.log(explainCase(lines, why));
else if (quiet) console.log(lines.map((l) => explainRun(l)).join("\n") || "No trace is kept.");
else {
  const dir = new URL("../reports/observability/", import.meta.url), file = new URL(`${c.id}.html`, dir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, dashboardPage(summarise(lines), { company: c.tenant, days: 1, alerts: r.observability.alerts, label: `A simulated day (${c.id}, ${c.input.day.date}) with scripted answers, so the times and costs are not a model's` }));
  console.log(`written: reports/observability/${c.id}.html`);
}
