// The two duties of step 18. One files bank lines as far as its rung lets it: it only counts at "watch only", asks in one list up to
// "act after your yes", and files alone at the top, after a verifier that can only stop it. The other counts the worker's own record
// once a week and asks for a rung where the rule is met. Neither uses a model, and neither can raise anything by itself.
import { atLeast, RUNG_WORDS, type Rung } from "../contracts/autonomy.ts";
import { START } from "../contracts/authorize.ts";
import { local } from "../wake/schedule.ts";
import { act, command, Refused } from "../records/dsor/door.ts";
import { createNeonDoorLog } from "../records/dsor/log.ts";
import { createNeonKsor } from "../records/ksor/ksor.ts";
import { BY_WORKER } from "../records/made-by.ts";
import { quiet, review, type RoleResult } from "../results/make.ts";
import { dutyRun, gatedSources, type Run } from "../role/gate.ts";
import { JOB } from "../role/job.ts";
import type { SourcesClient } from "../sources/client.ts";
import { activeStops, whyStopped } from "../stops/stops.ts";
import { AUTONOMY } from "./company-file.ts";
import { CATEGORISE_DUTY, chanceOf, FILE, REVIEW_DUTY, type AutonomyDeps } from "./deps.ts";
import { assembleTx, LINES } from "./evidence.ts";
import { heldBy, heldTx, lockTx, settleChanges, type Move } from "./ledger.ts";
import { askTx, asFiled, earlierTx, fileAloneTx, linesOf, linesTx, seeTx, type BankLine } from "./lines/book.ts";
import { propose, type Line } from "./lines/doer.ts";
import { verify, type Asked } from "./lines/verifier.ts";

const rs = (n: number) => `Rs ${n.toLocaleString("en-US")}`;
const TZ = "Asia/Karachi", DAYS_BACK = 14;
export const midnightOf = (now: string) => `${local(Date.parse(now), TZ).date}T00:00:00+05:00`;
/** The next set time for a list: never now, so questions wait for each other instead of ringing one by one. */
export function nextList(now: string, at: readonly string[]): string {
  const { date, hhmm } = local(Date.parse(now), TZ), t = [...at].sort().find((x) => x > hhmm);
  return t ? `${date}T${t}:00+05:00` : `${local(Date.parse(now) + 86_400_000, TZ).date}T${[...at].sort()[0]}:00+05:00`;
}
/** The bank's own lines, as the feed gives them now. */
export async function feedOf(s: Pick<SourcesClient, "call">, now: string): Promise<Line[]> {
  const rows = (await s.call("bank_transactions", { as_of: now })) as { source_id: string; at: string; summary: string; direction: string; amount: { amount: number; currency: string } }[];
  return rows.filter((r) => (r.direction === "debit" || r.direction === "credit") && r.amount.currency === "PKR").map((r) => ({ id: r.source_id, at: new Date(r.at).toISOString(), summary: r.summary, direction: r.direction as Line["direction"], amountPkr: r.amount.amount }));
}

/** What a rung's move is worth saying, to the people who may grant it. It waits for the next list, except a failure on safety. */
export async function tellMoves(d: AutonomyDeps, org: string, moves: readonly Move[]): Promise<void> {
  if (!moves.length) return;
  const f = (d.book ?? AUTONOMY).get(org)!, now = d.now(), grave = moves.some((m) => m.why === "safety-failure");
  const text = `How far I may go by myself has changed:\n${moves.map((m) => `- ${m.type}: from "${RUNG_WORDS[m.from]}" to "${RUNG_WORDS[m.to]}", because of a ${m.why.replaceAll("-", " ")} (${m.detail}).`).join("\n")}\nI follow this already. Only you can raise it again.`;
  await d.records.addInboxEntry(org, { actionKey: `${REVIEW_DUTY}:${moves.map((m) => m.id).join(",").slice(0, 200)}`, taskId: null, revision: null, kind: grave ? "warning" : "brief", text, deliverAt: grave ? now : nextList(now, f.lists_at), why: "a rung moved" }, { duty: REVIEW_DUTY, spendKey: REVIEW_DUTY });
}
/** On every tick, before anything acts: what changed about the worker is written down, and its grantors hear it. */
export async function noticeChanges(d: AutonomyDeps, org: string): Promise<Move[]> {
  const moves = await settleChanges(d, org, d.now());
  await tellMoves(d, org, moves);
  return moves;
}

const refusedStart = async (d: AutonomyDeps, org: string, duty: string, run: Run): Promise<string | undefined> => {
  const stop = whyStopped(await activeStops(d.db, org, d.now()), duty, duty);
  if (stop) return stop;
  const s = await run.check({ name: START }, { fresh: true });
  return s.decision === "allow" ? undefined : s.reason;
};

/** Files one line alone, or says why not. The rung, the day's number and "is it filed" are read again inside the transaction. */
export async function fileAlone(d: AutonomyDeps, org: string, run: Run, l: Line, p: ReturnType<typeof propose>): Promise<{ filed: boolean; why: string }> {
  const may = await run.check({ name: FILE }, { fresh: true });
  if (may.decision !== "allow") return { filed: false, why: may.reason };
  const f = (d.book ?? AUTONOMY).get(org)!, key = `bank-line:${l.id}`;
  const r = await act<true>({ log: createNeonDoorLog(d.db), relied: createNeonKsor(d.db).relied, now: d.now, by: BY_WORKER }, run.envelope,
    command({ action: FILE, arguments: { line: l.id, category: p.category, amount_pkr: l.amountPkr, direction: l.direction }, key, context: run.envelope, subject: `bank-line:${l.id}`, revision: 1 }), {
      revisionNow: async () => 1, // the bank never rewrites a line: another one has another ID
      first: async (go) => {
        const at = d.now();
        try {
          await d.db.withTenant(org, async (q) => {
            await lockTx(q, org);
            const h = (await heldTx(d, q, org, CATEGORISE_DUTY)).find((x) => x.type === LINES);
            if (h?.rung !== "execute") throw new Refused("the rung was taken away a moment ago");
            if ((await linesTx(q, "filed_by = 'worker' AND filed_at >= $1", [midnightOf(at)])).length >= f.caps.actions_a_day.execute) throw new Refused("today's number of lines is done");
            await seeTx(q, l, p, { verdict: "pass" }, "execute", "waits", at);
            await go(q);
            if (!(await fileAloneTx(q, l.id, chanceOf(d) * 100 < f.look_at_percent, at))) throw new Refused("it is filed already");
          });
        } catch (e) { if (e instanceof Refused) return { status: "refused", reason: e.message }; throw e; }
        return { status: "done", reason: `filed as ${p.category}`, data: true };
      },
      again: async () => ({ status: (await linesOf(d.db, org, "line_id = $1 AND state = 'filed'", [l.id])).length ? "already_done" : "nothing_happened", reason: "read back from the books", data: true }),
    });
  return { filed: r.status === "done" || r.status === "already_done", why: r.reason };
}

export type Filed = { seen: number; alone: number; blocked: number; waits: number; watched: number; listed: number };
export async function categorise(d: AutonomyDeps, org: string, requestId: string = crypto.randomUUID()): Promise<{ counts: Filed; result: RoleResult }> {
  const n: Filed = { seen: 0, alone: 0, blocked: 0, waits: 0, watched: 0, listed: 0 }, run = dutyRun(d.gate, { orgId: org, dutyId: CATEGORISE_DUTY, requestId }), no = await refusedStart(d, org, CATEGORISE_DUTY, run);
  if (no) return { counts: n, result: { version: 1, status: "refused", code: "not-allowed", reason: no } };
  await noticeChanges(d, org);
  const src = gatedSources(await d.sources(org), run), now = d.now(), from = Date.parse(now) - DAYS_BACK * 86_400_000;
  const known = new Set((await linesOf(d.db, org)).map((l) => l.id)), feed = await feedOf(src, now);
  let checking: Line[] | undefined;
  for (const l of feed.filter((x) => !known.has(x.id) && Date.parse(x.at) >= from)) {
    known.add(l.id); n.seen++;
    const before = await d.db.withTenant(org, earlierTx), p = propose(l, before), a: Asked = { line: l.id, category: p.category, amountPkr: l.amountPkr, direction: l.direction };
    // Its own span and its own look at the bank's feed: a doer that reads wrongly isn't checked against its own reading.
    const look = async () => verify(a, { feed: (checking ??= await feedOf(src, d.now())), before: await d.db.withTenant(org, earlierTx), filed: false });
    const v = !p.sure ? { verdict: "block" as const, why: "the doer isn't sure" } : d.trace ? await d.trace.child("verify bank.categorise", (x) => (x ? { "bricks.verifier.verdict": x.verdict } : {}), look) : await look();
    const rung = (await heldBy(d, org, CATEGORISE_DUTY)).find((h) => h.type === LINES)?.rung ?? "observe";
    if (p.sure && v.verdict === "block") n.blocked++;
    if (rung === "execute" && p.sure && v.verdict === "pass" && (await fileAlone(d, org, run, l, p)).filed) { n.alone++; continue; }
    const state = atLeast(rung, "recommend") ? "waits" as const : "watched" as const;
    if (await d.db.withTenant(org, (q) => seeTx(q, l, p, v, rung, state, d.now()))) n[state]++;
  }
  n.listed = await list(d, org);
  const say = `${n.seen} new bank lines: ${n.alone} filed alone, ${n.waits} wait for a person, ${n.watched} only counted; ${n.listed} went on today's list`;
  d.trace?.note({ "bricks.outcome": n.listed ? "listed" : "quiet", "bricks.acted": n.alone + n.listed > 0 });
  // A list for a person is no quiet day, whatever the words say, so it isn't counted as one.
  return { counts: n, result: n.listed ? review("unsure", say) : quiet(say) };
}

/** One list for everything that waits, at the next set time, and never more questions in a day than the ledger allows. */
export async function list(d: AutonomyDeps, org: string): Promise<number> {
  const f = (d.book ?? AUTONOMY).get(org), now = d.now(), h = f && (await heldBy(d, org, CATEGORISE_DUTY)).find((x) => x.type === LINES);
  if (!f || !h) return 0;
  const all = await linesOf(d.db, org);
  for (const t of await d.records.openTasks(org)) if (t.duty === CATEGORISE_DUTY && !all.some((l) => l.taskId === t.id && !l.settledBy)) await d.records.closeTask(org, t.id);
  const today = all.filter((l) => l.askedAt && Date.parse(l.askedAt) >= Date.parse(midnightOf(now))).length;
  const open = all.filter((l) => !l.taskId && !l.settledBy && (l.state === "waits" || l.look)).slice(0, Math.max(0, f.caps.questions_a_day - today));
  if (!open.length) return 0;
  const { date } = local(Date.parse(now), TZ), id = `bank-lines-${date}-${today + 1}`, duty = await d.duties.get(org, CATEGORISE_DUTY), ready = atLeast(h.rung, "execute_with_approval") ? open.filter((l) => l.state === "waits" && l.sure && l.verifier === "pass") : [];
  const line = (l: BankLine) => `${l.at.slice(0, 10)}, ${l.direction} ${rs(l.amountPkr)}, "${l.summary}"`;
  const part = (title: string, xs: BankLine[], say: (l: BankLine) => string) => (xs.length ? `${title}\n${xs.map((l) => `- ${line(l)}: ${say(l)}`).join("\n")}` : "");
  const text = [
    part("Shall I file these?", ready, (l) => `${l.proposed}, ${l.because}`),
    part("I filed these alone. Please look, they were picked by chance:", open.filter((l) => l.look), (l) => `${l.category}`),
    part("I need your answer on these, on the page \"How far I may go\" (/autonomy):", open.filter((l) => !l.look && !ready.includes(l)), (l) => (l.sure && l.verifier !== "pass" ? `I would say ${l.proposed}, ${l.because}. My check says: ${l.verifier}` : `${l.proposed ? `perhaps ${l.proposed}; ` : ""}${l.because}`)),
  ].filter(Boolean).join("\n\n");
  await d.records.startTask(org, `${CATEGORISE_DUTY}/${id}`, { id, duty: CATEGORISE_DUTY, title: `${open.length} bank ${open.length === 1 ? "line" : "lines"} for you`, ...(duty ? { dutyVersion: duty.currentVersion } : {}) },
    { reason: `${open.length} bank lines wait for a person`, options: ready.length ? [{ id: "file-lines", kind: "file_lines", lines: ready.map(asFiled) }] : [], rejected: [], flags: [], notify: false },
    (revision) => ({ drafts: [], entry: { taskId: id, revision, actionKey: `${id}:r${revision}`, kind: "brief", text, deliverAt: nextList(now, f.lists_at), why: "questions about bank lines go in one list" } }));
  await d.db.withTenant(org, async (q) => { await askTx(q, open.map((l) => l.id), id, now); });
  return open.length;
}

/** Once a week: the worker counts its own record and, where the rule is met, asks for one rung more. */
export async function reviewRecord(d: AutonomyDeps, org: string, requestId: string = crypto.randomUUID()): Promise<{ asked: string[]; result: RoleResult }> {
  const run = dutyRun(d.gate, { orgId: org, dutyId: REVIEW_DUTY, requestId }), no = await refusedStart(d, org, REVIEW_DUTY, run), asked: string[] = [];
  if (no) return { asked, result: { version: 1, status: "refused", code: "not-allowed", reason: no } };
  await noticeChanges(d, org);
  const f = (d.book ?? AUTONOMY).get(org), job = d.job ?? JOB, now = d.now(), open = await d.records.openTasks(org), duty = await d.duties.get(org, REVIEW_DUTY);
  for (const x of f?.workers.find((w) => w.worker === job.manifest.worker)?.duties ?? []) for (const { type } of x.types) {
    const a = await d.db.withTenant(org, (q) => assembleTx(d, q, org, { duty: x.duty, type }, now));
    const stem = `rung-${x.duty}-${type.replace(".", "-")}`;
    if (!a.ok || open.some((t) => t.id.startsWith(stem))) continue;
    const p = a.proposal, e = p.evidence, id = `${stem}-${local(Date.parse(now), TZ).date}`;
    const text = `I would like to go one step further with ${type}: from "${RUNG_WORDS[p.from as Rung]}" to "${RUNG_WORDS[p.to as Rung]}".\nWhat I base it on, since ${e.window.from}: ${e.accepted} of ${e.cases} pieces of work were right as I had them, ${e.quiet_days} quiet days stayed quiet, and my eval cases were right in every run (${e.report}).\nOnly ${p.grantors.length === 1 ? "you" : "one of you"} can say yes, and a mistake takes it away again at once.`;
    await d.records.startTask(org, `${REVIEW_DUTY}/${id}`, { id, duty: REVIEW_DUTY, title: `One step further: ${type}`, ...(duty ? { dutyVersion: duty.currentVersion } : {}) },
      { reason: `the rule for "${p.to}" is met`, options: [{ id: "one-rung", kind: "rung", proposal: p }], rejected: [], flags: [], notify: false },
      (revision) => ({ drafts: [], entry: { taskId: id, revision, actionKey: `${id}:r${revision}`, kind: "brief", text, deliverAt: nextList(now, f!.lists_at), why: "a question that can wait for the next list" } }));
    asked.push(type);
  }
  return { asked, result: asked.length ? review("unsure", `asked for one rung more: ${asked.join(", ")}`) : quiet("nothing about my rungs to ask") };
}
