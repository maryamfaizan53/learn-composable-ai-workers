// What a person says about the worker's work (step 18): this line belongs there, none of these, that alert wasn't needed. Each is the
// signed-in person's own act, through the door like any other, and each can cost the worker a rung at once. Nobody has to ask for it.
import { personEnvelope } from "../contracts/tenant-envelope.ts";
import { Category } from "../contracts/bank-lines.ts";
import { act, command, Refused } from "../records/dsor/door.ts";
import { createNeonDoorLog } from "../records/dsor/log.ts";
import { createNeonKsor } from "../records/ksor/ksor.ts";
import { BY_PERSON } from "../records/made-by.ts";
import { createRun } from "../role/gate.ts";
import { JOB } from "../role/job.ts";
import { AUTONOMY } from "./company-file.ts";
import { CATEGORISE_DUTY, FILE, type AutonomyDeps } from "./deps.ts";
import { LINES } from "./evidence.ts";
import { dropTx, movesTx, type Move } from "./ledger.ts";
import { linesOf, settleTx } from "./lines/book.ts";
import { tellMoves } from "./run.ts";

export type Person = { orgId: string; userId: string; role: string };
export type Said = { ok: boolean; say: string; dropped?: Move };
const MISTAKES = ["correction", "rejection", "safety-failure", "needless-alert"];

/** The person's own right to it: the contract's list of who may approve this action, with the role from the sign-in. */
async function may(d: AutonomyDeps, who: Person): Promise<string | undefined> {
  const c = (d.job ?? JOB).contract.may.find((m) => m.name === FILE), run = createRun(d.gate, personEnvelope({ orgId: who.orgId, userId: who.userId })), x = await run.check({ name: FILE }, { fresh: true });
  if (x.decision === "deny") return x.reason;
  return c?.approved_by.includes(who.role as "owner") ? undefined : "only the owner or the accountant files a bank line";
}

export async function settleLine(d: AutonomyDeps, who: Person, line: string, to: string): Promise<Said> {
  const category = Category.safeParse(to), no = category.success ? await may(d, who) : "there is no such category", was = (await linesOf(d.db, who.orgId, "line_id = $1", [line]))[0];
  if (no || !category.success) return { ok: false, say: `Not allowed: ${no}. Nothing changed.` };
  if (!was) return { ok: false, say: "I know no such line. Nothing changed." };
  const e = personEnvelope({ orgId: who.orgId, userId: who.userId }), at = d.now();
  let dropped: Move | undefined;
  const r = await act<true>({ log: createNeonDoorLog(d.db), relied: createNeonKsor(d.db).relied, now: d.now, by: BY_PERSON }, e,
    command({ action: FILE, arguments: { line, category: category.data }, key: `line-answer:${line}:${was.settledAt ?? "first"}:${category.data}`, context: e, subject: `bank-line:${line}`, revision: 1 }), {
      revisionNow: async () => 1,
      first: async (go) => {
        await d.db.withTenant(who.orgId, async (q) => {
          await go(q);
          const before = await settleTx(q, line, category.data, who.userId, at);
          if (!before) throw new Refused("the line is gone");
          // It was sure, and it was wrong. Something it wasn't sure of, it asked about: that is no mistake. The same answer twice isn't two.
          if (!before.sure || before.proposed === category.data || (before.settledBy && before.category !== before.proposed)) return;
          // Work from before the last mistake was done by a worker that has paid for it already.
          const last = (await movesTx(q, (d.job ?? JOB).manifest.worker, CATEGORISE_DUTY)).filter((m) => m.type === LINES && MISTAKES.includes(m.why)).at(-1), done = before.filedAt ?? before.seenAt;
          if (last && Date.parse(done) <= Date.parse(last.at)) return;
          dropped = await dropTx(d, q, who.orgId, { duty: CATEGORISE_DUTY, type: LINES, why: "correction", cause: line, detail: `"${before.summary}" was filed as ${before.proposed}, and it is ${category.data}`, at });
        });
        return { status: "done", reason: `filed as ${category.data}`, data: true };
      },
      again: async () => ({ status: "already_done", reason: "it was answered so before", data: true }),
    });
  if (dropped) await tellMoves(d, who.orgId, [dropped]);
  return r.data ? { ok: true, say: `Filed as ${category.data}.${dropped ? " I had it wrong, so I go one step back with bank lines." : ""}`, ...(dropped ? { dropped } : {}) } : { ok: false, say: `${r.reason}. Nothing changed.` };
}

/** "None of these" to an item. For most offers that is her choice; for the kinds the ledger names, it means that the worker was wrong. */
export async function declined(d: AutonomyDeps, who: Person, taskId: string, revision: number): Promise<Move | undefined> {
  const t = await d.records.task(who.orgId, taskId), f = (d.book ?? AUTONOMY).get(who.orgId);
  if (!t || !f || t.duty !== CATEGORISE_DUTY || !f.no_means_wrong.includes(LINES) || !(t.latest.options as { kind?: string }[]).some((o) => o.kind === "file_lines")) return undefined;
  const m = await d.db.withTenant(who.orgId, (q) => dropTx(d, q, who.orgId, { duty: t.duty, type: LINES, why: "rejection", cause: `${taskId}:r${revision}`, detail: `"none of these" to ${t.title}`, at: d.now() }));
  if (m) await tellMoves(d, who.orgId, [m]);
  return m;
}

/** An alert that its owner says wasn't needed. It costs the kinds of action that alert people in that duty: its offers. */
export async function needless(d: AutonomyDeps, who: Person, actionKey: string): Promise<Said> {
  if (who.role !== "owner") return { ok: false, say: "Only the owner says which alerts weren't needed." };
  const e = (await d.records.inbox(who.orgId)).find((x) => x.actionKey === actionKey && x.kind === "notification"), t = e?.taskId ? await d.records.task(who.orgId, e.taskId) : undefined, job = d.job ?? JOB;
  if (!e || !t) return { ok: false, say: "I know no such alert. Nothing changed." };
  const types = (d.book ?? AUTONOMY).get(who.orgId)?.workers.find((w) => w.worker === job.manifest.worker)?.duties.find((x) => x.duty === t.duty)?.types.map((x) => x.type) ?? [];
  const offers = types.filter((x) => job.contract.action_types.find((a) => a.name === x)!.actions.some((n) => job.contract.may.find((m) => m.name === n)?.kind === "offer"));
  const out = await d.db.withTenant(who.orgId, async (q) => {
    const all: Move[] = [];
    for (const type of offers.length ? offers : types) { const m = await dropTx(d, q, who.orgId, { duty: t.duty, type, why: "needless-alert", cause: actionKey, detail: `the alert "${t.title}" wasn't needed`, at: d.now() }); if (m) all.push(m); }
    return all;
  });
  await tellMoves(d, who.orgId, out);
  return { ok: true, say: out.length ? "Noted. I go one step back with what I alert you about." : "Noted.", ...(out[0] ? { dropped: out[0] } : {}) };
}
