// The week's report (step 18), from the records alone. The numbers are counted, never told by the worker; the worker's own part is
// "lessons and missteps", and that is marked as its draft. What the records can't say is said to be unknown.
import { RUNG_WORDS } from "../contracts/autonomy.ts";
import { JOB } from "../role/job.ts";
import { AUTONOMY, TEAMS } from "./company-file.ts";
import type { AutonomyDeps } from "./deps.ts";
import { evidenceTx } from "./evidence.ts";
import { heldTx, movesTx, printOf } from "./ledger.ts";
import { linesTx } from "./lines/book.ts";

const pct = (n: number, of: number) => (of ? `${Math.floor((100 * n) / of)}% (${n} of ${of})` : "unknown: nobody has looked at any yet");
export async function weekOf(d: Pick<AutonomyDeps, "db" | "book" | "job" | "proved">, org: string, week: { from: string; to: string }): Promise<string> {
  const job = d.job ?? JOB, f = (d.book ?? AUTONOMY).get(org), team = TEAMS.get(org), v = [week.from, week.to];
  if (!f || !team) throw new Error(`${org} has no autonomy file or no roster`);
  return d.db.withTenant(org, async (q) => {
    const n = async (sql: string) => Number((await q(sql, v)).rows[0].n), all = await movesTx(q, job.manifest.worker), moves = all.filter((m) => m.at >= week.from && m.at < week.to), rungs: string[] = [];
    for (const { duty } of f.workers.find((w) => w.worker === job.manifest.worker)?.duties ?? []) for (const h of await heldTx(d, q, org, duty)) {
      const { evidence: e } = await evidenceTx(d, q, h, all, await printOf(q, job, org, duty), week.to), counted = h.type === "bank.categorise" || h.type === "payment.propose";
      rungs.push(`| ${h.type} | ${RUNG_WORDS[h.rung]} | ${counted ? pct(e.accepted, e.cases) : "not counted yet"} | ${e.pass_k ? `${Math.round(e.pass_k * 100)}%` : "none on this version"} | ${e.quiet_days} | ${h.carried ? "carried over; nobody has granted it" : h.move?.by ? `${team.people.find((p) => p.id === h.move!.by)?.name ?? h.move.by}, ${h.move.at.slice(0, 10)}` : h.move ? `taken away: ${h.move.why.replaceAll("-", " ")}` : "where it started"} |`);
    }
    const lines = await linesTx(q, "seen_at >= $1 AND seen_at < $2", v), answers = await linesTx(q, "settled_at >= $1 AND settled_at < $2", v), wrong = answers.filter((l) => l.sure && l.proposed !== l.category), caught = lines.filter((l) => l.sure && l.verifier !== "pass");
    const alerts = await n(`SELECT count(*) AS n FROM inbox_entries WHERE kind = 'notification' AND deliver_at >= $1 AND deliver_at < $2`), briefs = await n(`SELECT count(*) AS n FROM inbox_entries WHERE kind = 'brief' AND deliver_at >= $1 AND deliver_at < $2`);
    const yes = await n(`SELECT count(*) AS n FROM approvals WHERE approved_at >= $1 AND approved_at < $2`), acts = await n(`SELECT count(*) AS n FROM door_lines WHERE kind = 'outcome' AND status = 'done' AND actor LIKE 'worker:%' AND at >= $1 AND at < $2`), no = await n(`SELECT count(*) AS n FROM action_decisions WHERE decision = 'deny' AND actor LIKE 'worker:%' AND at >= $1 AND at < $2`);
    const cost = (await q(`SELECT COALESCE(sum(cost_usd), 0) AS c FROM activity_records WHERE at >= $1 AND at < $2`, v)).rows[0].c;
    const lesson = [
      ...wrong.map((l) => `I filed or proposed "${l.summary}" as ${l.proposed}. It is ${l.category}. This payee has two categories now, so from here on I always ask.`),
      ...moves.filter((m) => m.why !== "granted").map((m) => `I went from "${RUNG_WORDS[m.from]}" to "${RUNG_WORDS[m.to]}" with ${m.type}: ${m.detail}.`),
      ...(caught.length ? [`My own check stopped ${caught.length} ${caught.length === 1 ? "line" : "lines"} that I was sure of.`] : []),
    ];
    return [
      `# ${team.company}: week from ${week.from.slice(0, 10)} to ${week.to.slice(0, 10)}`, "", `> ${team.north_star}`, "", "Counted from the records by `scripts/weekly-report.ts`. Nobody typed a number here.", "",
      "## What was done", "", "| What | How many |", "| --- | --- |",
      `| Alerts that interrupted somebody | ${alerts} |`, `| Lists and briefs at set times | ${briefs} |`, `| Approvals by people | ${yes} |`, `| Things the worker did itself, through the door | ${acts} |`, `| Things it was refused | ${no} |`,
      `| Bank lines seen, filed alone, stopped by the check | ${lines.length}, ${lines.filter((l) => l.filedBy === "worker").length}, ${caught.length} |`, `| Answers from people about bank lines, and how many put the worker right | ${answers.length}, ${wrong.length} |`, `| Model cost in the worker's own record | $${Number(cost).toFixed(4)} |`, "",
      "## How far it may go", "", "The share is of the work a person has settled since the last grant or mistake.", "", "| Kind of action | Now | Right without a correction | Evals, every run | Quiet days | Granted by |", "| --- | --- | --- | --- | --- | --- |", ...rungs, "",
      "## Moves this week", "", ...(moves.length ? ["| When | Kind of action | From | To | Why |", "| --- | --- | --- | --- | --- |", ...moves.map((m) => `| ${m.at.slice(0, 16).replace("T", " ")} | ${m.type} | ${RUNG_WORDS[m.from]} | ${RUNG_WORDS[m.to]} | ${m.why.replaceAll("-", " ")}: ${m.detail} |`)] : ["None."]), "",
      "## What stays with people", "", ...team.stays_with_people.map((s) => `- ${s.what}: ${team.people.find((p) => p.id === s.who)!.name}. ${s.why}`), "",
      "## Lessons and missteps", "", "*The worker's own draft, from the same records. A person reads it and strikes out what isn't true.*", "", ...(lesson.length ? lesson.map((l) => `- ${l}`) : ["- I know of no mistake this week. That may also mean that nobody looked."]), "",
      "## What these records can't say", "", "- Whether an alert that nobody called needless was useful.", "- How long people spent on this outside the inbox.", ""].join("\n");
  });
}
