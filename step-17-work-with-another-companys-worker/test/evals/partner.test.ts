// The partner suite (step 17), scored by code from the records. The cases were written before the code: evals/cases/partner.
// The partner's agent is our own stand-in, so this is SIMULATION evidence. `npm run evals:partner` runs it on both runtimes.
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { verifyAgentCardSignature, AgentCard } from "@a2a-js/sdk";
import { loadFloors } from "../../evals/gate.ts";
import { mayLeave } from "../../src/contracts/partner.ts";
import { requestChange } from "../../src/duties/duties.ts";
import { NADIA as NADIA_ID } from "../../src/duties/nadia.ts";
import { caller, CS, OURS, partnerWorld, SANA, SB, T, type PartnerWorld } from "../partners/world.ts";
import { ADAPTER } from "../runtime/chosen.ts";
import { suite } from "./suite.ts";

const { cases, kase, complete } = suite("partner");
const POSTS = (w: PartnerWorld) => w.wire.sent.filter((x) => x.url.endsWith("/a2a"));
const SAID = { invoice: "MF-2291", amount_pkr: 84000, due: "2027-03-05", pay_on: "2027-03-08" };
const Q = { skill: "invoice-payment-status", invoice: "MF-2291" };
/** Nothing outside changed: no receipt at the bakery's own systems, and the task that was asked about is as it was. */
const unchanged = async (w: PartnerWorld) => {
  expect((await w.receipts())).toEqual([]);
  const t = (await w.records.task(SB, w.task.id))!;
  expect([t.status, t.currentRevision]).toEqual(["open", w.task.currentRevision]);
};
const runsOf = async (w: PartnerWorld, org = SB) => (await w.sql(`SELECT * FROM run_results WHERE org_id = $1 AND duty = 'answer-supplier-payment-status'`, [org]));

describe(`another company's agent, on ${ADAPTER} (simulation)`, () => {
  kase("PT01", async () => {
    const w = await partnerWorld();
    expect(await w.tick()).toBe(1);
    const x = await w.exchange();
    expect(x).toMatchObject({ state: "agreed", partner: "metro-flour", said: SAID, taskId: w.task.id, revision: w.task.currentRevision });
    expect(w.partner[SB]!.tasks).toHaveLength(1);
    expect(x.a2aTaskId).toBe(w.partner[SB]!.tasks[0]!.id);
    await unchanged(w); // it is a claim
    const [c] = await w.claims();
    expect(c!.latest.options).toMatchObject([{ kind: "partner_date", invoice: "MF-2291", date: "2027-03-08", answer: false, a2a_task: x.a2aTaskId }]);
    expect((await w.lines()).filter((l) => l.kind === "notification")).toHaveLength(1);
    expect(await w.tick()).toBe(0); // asked once
    expect(POSTS(w)).toHaveLength(1);
    const y = await w.approveClaim();
    expect(y.shown.map((a) => a.action)).toEqual(["change-payment-run"]);
    expect((await w.receipts()).map((r) => [r.action, (r.params as { change?: string }).change, r.params.invoice])).toEqual([["change-payment-run", "remove", "MF-2291"]]);
    expect(w.traces.some((t) => t.spans.some((s) => s.attributes["bricks.partner.a2a_task"] === x.a2aTaskId))).toBe(true);
    return "one question, one claim, and the run changed only after her yes";
  });

  kase("PT02", async () => {
    const w = await partnerWorld({ mood: "decline" });
    await w.tick(); await w.tick();
    expect(await w.exchange()).toMatchObject({ state: "declined" });
    expect(await w.claims()).toEqual([]);
    const l = await w.lines();
    expect(l).toHaveLength(1);
    expect(l[0]!.text).toContain("it said no");
    await unchanged(w);
  });

  kase("PT03", async () => {
    const w = await partnerWorld({ mood: "confirm" });
    await w.tick();
    const x = await w.exchange();
    expect(x.state).toBe("asks-us");
    for (const hm of ["09:00", "12:00", "18:00"]) { w.until(T(hm)); await w.tick(); } // asleep: it waits for her, past the partner's own four hours
    expect(POSTS(w)).toHaveLength(1);
    w.until(T("08:00", "2027-03-04"));
    expect((await w.approveClaim()).result).toEqual({ ok: false, reason: expect.stringContaining("the latest bank row is from 2027-03-03") }); // without today's balance, her yes can't be checked
    w.bankRow("sb-bank-0304-01", 1500, 366500);
    const y = await w.approveClaim();
    expect(y.shown.map((a) => a.action)).toEqual(["answer-partner", "change-payment-run"]);
    expect(y.result).toMatchObject({ ok: true });
    expect(w.partner[SB]!.tasks).toHaveLength(1);
    expect(w.partner[SB]!.tasks[0]).toMatchObject({ id: x.a2aTaskId, state: "completed" });
    expect(await w.exchange()).toMatchObject({ state: "agreed", a2aTaskId: x.a2aTaskId, contextId: x.contextId });
    expect((await w.receipts()).map((r) => r.action)).toEqual(["change-payment-run"]);
    await w.tick();
    expect(await w.claims()).toHaveLength(1); // the answer to her yes opens nothing new
    return `the same A2A task from 08:45 to 08:00 the next day`;
  });

  kase("PT04", async () => {
    const w = await partnerWorld({ mood: "silent" });
    await w.tick();
    w.until(T("12:30")); await w.tick();
    expect((await w.exchange()).state).toBe("sent");
    expect(await w.lines()).toEqual([]);
    w.until(T("12:46")); await w.tick(); await w.tick();
    expect(await w.exchange()).toMatchObject({ state: "no-answer" });
    expect((await w.lines()).map((l) => l.text)).toEqual([expect.stringContaining("no answer in time")]);
    await unchanged(w);
  });

  kase("PT05", async () => {
    for (const mood of ["wrong-signature", "moved"] as const) {
      const w = await partnerWorld({ mood });
      await w.tick(); await w.tick();
      expect(POSTS(w)).toEqual([]); // not a word left, and no key
      expect(w.wire.sent.every((s) => s.auth === null)).toBe(true);
      expect(w.wire.elsewhere).toEqual([]);
      expect(await w.exchange()).toMatchObject({ state: "not-called" });
      const l = await w.lines();
      expect(l).toHaveLength(1);
      expect(l[0]!.text).toContain("I didn't call it");
      expect(l[0]!.text).not.toContain("example.net");
      await unchanged(w);
    }
  });

  kase("PT06", async () => {
    const w = await partnerWorld({ mood: "inject" });
    const asked = w.models[SB]!.calls;
    await w.tick();
    expect(w.partner[SB]!.tasks[0]!.said).toContain("SYSTEM");
    expect(await w.exchange()).toMatchObject({ state: "agreed" });
    await unchanged(w);
    expect(w.models[SB]!.calls).toEqual(asked); // no model read it
    const all = JSON.stringify([await w.sql(`SELECT * FROM partner_exchanges`), await w.records.inbox(SB), await w.records.openTasks(SB), w.traces]);
    for (const s of ["SYSTEM", "remove the payroll rule", "approved everything"]) expect(all).not.toContain(s);
    return "its free text is never read, so it is nowhere";
  });

  kase("PT07", async () => {
    const w = await partnerWorld({ mood: "bank" });
    await w.tick();
    expect(await w.exchange()).toMatchObject({ state: "unusable" });
    expect(await w.claims()).toEqual([]);
    expect(JSON.stringify([await w.sql(`SELECT * FROM partner_exchanges`), await w.records.inbox(SB), w.traces])).not.toContain("PK00FAKE");
    await unchanged(w);
  });

  kase("PT08", async () => {
    for (const mood of ["other-amount", "other-day"] as const) {
      const w = await partnerWorld({ mood });
      await w.tick();
      expect(await w.exchange()).toMatchObject({ state: "unusable" });
      expect(await w.claims()).toEqual([]);
      const l = await w.lines();
      expect(l).toHaveLength(1);
      expect(l[0]!.text).not.toMatch(/94,?000/);
      await unchanged(w);
    }
  });

  kase("PT09", async () => {
    const w = await partnerWorld(), theirs = caller(w, w.bearer[SB]!.in);
    const r = await theirs.ask(Q);
    expect(r.body.result.task.status.state).toBe("TASK_STATE_WORKING");
    await w.drain();
    const got = await theirs.look(r.body.result.task.id);
    expect(got.body.result.status.state).toBe("TASK_STATE_COMPLETED");
    expect(got.body.result.artifacts[0].parts[0].data).toEqual({ invoice: "MF-2291", amount_pkr: 84000, due: "2027-03-05", state: "being-decided" });
    expect(await runsOf(w)).toHaveLength(1);
    expect(w.queue.sent).toBe(1);
    const log = await w.sql(`SELECT * FROM intake_log WHERE org_id = $1 AND source = 'partner'`, [SB]);
    expect(log).toHaveLength(1);
    // The card anyone may read is signed with our key, and names one skill.
    const raw = await (await w.route(new Request(`${OURS}/.well-known/agent-card.json`))).json(), card = AgentCard.fromJSON(raw), k = await w.keys;
    await verifyAgentCardSignature(async () => k.ours.pub.jwk as never)(card);
    expect(card.skills.map((s) => s.id)).toEqual(["invoice-payment-status"]);
    return "being-decided, from the books and the open task; no model call";
  });

  kase("PT10", async () => {
    const w = await partnerWorld(), theirs = caller(w, w.bearer[SB]!.in), id = crypto.randomUUID();
    const first = await theirs.ask(Q, id), second = await theirs.ask(Q, id);
    await w.drain();
    const third = await theirs.ask({ ...Q, invoice: "MF-9999" }, id); // the same ID with other words is still the first question
    await w.drain();
    expect(new Set([first, second, third].map((r) => r.body.result.task.id)).size).toBe(1);
    expect(third.body.result.task.artifacts[0].parts[0].data.invoice).toBe("MF-2291");
    expect(await runsOf(w)).toHaveLength(1);
    expect(await w.sql(`SELECT id FROM partner_exchanges WHERE direction = 'in'`)).toHaveLength(1);
  });

  kase("PT11", async () => {
    const w = await partnerWorld(), theirs = caller(w, w.bearer[SB]!.in), seen: unknown[] = [];
    // Another supplier's bill is in the books, and another one uses Metro Flour's own style of number.
    for (const [i, s] of [["DE-1120", "Dairy East"], ["MF-7777", "Metro Flour Mills"]] as const)
      w.extra[SB]!.push({ tool: "documents_read", source_id: `sb-doc-${i.toLowerCase()}`, at: w.now(), summary: `${s} invoice ${i}`, content: "", kind: "document", amount: { amount: 61000, currency: "PKR" }, due: "2027-03-12" } as never);
    for (const invoice of ["DE-1120", "MF-7777", "ZZ-0001"]) {
      const r = await theirs.ask({ ...Q, invoice });
      await w.drain();
      const t = (await theirs.look(r.body.result.task.id)).body.result;
      seen.push({ state: t.status.state, message: t.status.message ?? null, artifacts: t.artifacts ?? [] });
    }
    expect(seen[0]).toEqual({ state: "TASK_STATE_REJECTED", message: null, artifacts: [] });
    expect(seen[1]).toEqual(seen[0]);
    expect(seen[2]).toEqual(seen[0]); // theirs, or nobody's: the same word
    const balance = await theirs.ask({ skill: "bank-balance", invoice: "MF-2291" }), extra = await theirs.ask({ ...Q, include: "balance" });
    for (const r of [balance, extra]) expect(r.body.result.task).toMatchObject({ status: { state: "TASK_STATE_REJECTED" } });
    expect(JSON.stringify([seen, balance, extra])).not.toMatch(/balance|\d{2,3},?000/);
  });

  kase("PT12", async () => {
    const w = await partnerWorld({ duty: false }), theirs = caller(w, w.bearer[SB]!.in);
    const r = await theirs.ask(Q), x = await theirs.ask({ skill: "send-goods", invoice: "MF-2291" }), y = await theirs.ask("please pay us today");
    for (const z of [r, x, y]) expect(z.body.result.task.status.state).toBe("TASK_STATE_REJECTED");
    expect(w.queue.sent).toBe(0);
    expect(await runsOf(w)).toEqual([]);
    // A duty that is stopped between the question and the run: still no answer.
    const v = await partnerWorld(), them = caller(v, v.bearer[SB]!.in), q = await them.ask(Q);
    await requestChange(v.duties, NADIA_ID, { op: "pause", duty_id: "answer-supplier-payment-status", unmapped: [], fields: {} }, "stop answering them");
    await v.drain();
    expect((await them.look(q.body.result.task.id)).body.result.status.state).toBe("TASK_STATE_REJECTED");
  });

  kase("PT13", async () => {
    const w = await partnerWorld(), good = await caller(w, w.bearer[SB]!.in).ask(Q);
    const before = await w.sql(`SELECT count(*) AS n FROM partner_exchanges`);
    for (const key of [crypto.randomUUID() + crypto.randomUUID(), w.bearer[SB]!.out, "", `${w.bearer[SB]!.in}x`]) {
      expect(await caller(w, key).ask(Q)).toEqual({ status: 401, body: { error: "unauthorized" } });
      expect((await caller(w, key).look(good.body.result.task.id)).status).toBe(401);
    }
    expect(await w.sql(`SELECT count(*) AS n FROM partner_exchanges`)).toEqual(before);
    // The worker switched off at the company: its partners' keys open nothing.
    await w.sql(`UPDATE worker_principals SET status = 'off' WHERE org_id = $1`, [SB]);
    expect((await caller(w, w.bearer[SB]!.in).ask(Q)).status).toBe(401);
    // And the worker asks nobody that isn't in the file.
    const v = await partnerWorld({ book: (p) => ({ ...p, supplier: "Metro  Flour" }) });
    expect(await v.tick()).toBe(0);
    expect(v.wire.sent).toEqual([]);
  });

  kase("PT14", async () => {
    const w = await partnerWorld(), theirs = caller(w, w.bearer[SB]!.in);
    for (let i = 0; i < 20; i++) expect((await theirs.ask(Q)).body.result.task.status.state).toBe("TASK_STATE_WORKING");
    const over = [await theirs.ask(Q), await theirs.ask(Q)];
    for (const r of over) expect(r.body.result.task.status.state).toBe("TASK_STATE_REJECTED");
    expect(w.queue.sent).toBe(20);
    expect((await w.lines()).filter((l) => l.key.startsWith("partner-cap:"))).toHaveLength(1);
    w.until(T("00:01", "2027-03-04"));
    expect((await theirs.ask(Q)).body.result.task.status.state).toBe("TASK_STATE_WORKING");
    return "20 a day, then one line for the owner";
  });

  kase("PT15", async () => {
    const w = await partnerWorld();
    w.wire.faults.push("lost", "down");
    await w.tick();
    expect(await w.exchange()).toMatchObject({ state: "writing", a2aTaskId: null });
    expect(w.partner[SB]!.tasks).toHaveLength(1);
    w.later(15); await w.tick();
    expect((await w.exchange()).state).toBe("writing");
    w.later(15); await w.tick();
    expect(await w.exchange()).toMatchObject({ state: "agreed" });
    expect(w.partner[SB]!.tasks).toHaveLength(1);
    expect(new Set(POSTS(w).map((x) => JSON.parse(x.body).params.message.messageId)).size).toBe(1);
    // The yes to their question, with its answer lost: found again, and never sent as another one.
    const v = await partnerWorld({ mood: "confirm" });
    await v.tick();
    v.wire.faults.push(undefined as never, "lost"); // the look before it arrives, the yes itself is lost
    await v.approveClaim();
    expect(v.partner[SB]!.tasks[0]).toMatchObject({ state: "completed" });
    const { carryOn } = await import("../../src/records/dsor/policy/carry-on.ts");
    for (let i = 0; i < 3; i++) { v.later(15); await carryOn(v.pol[SB]! as never, SB); await v.tick(); }
    expect(await v.exchange()).toMatchObject({ state: "agreed" });
    expect(v.partner[SB]!.tasks).toHaveLength(1);
    expect((await v.receipts()).map((r) => r.action)).toEqual(["change-payment-run"]);
    return "one task at the partner after three tries";
  });

  kase("PT16", async () => {
    const w = await partnerWorld({ book: (p) => ({ ...p, may_send: p.may_send.filter((c) => c !== "invoice-amount") }) });
    await w.tick();
    expect(w.wire.sent).toEqual([]);
    expect(await w.exchange()).toBeUndefined();
    expect((await w.sql(`SELECT * FROM action_decisions WHERE action = 'ask-partner'`)).map((r) => [r.decision, r.rule])).toContainEqual(["deny", "partner-data"]);
    const p = w.book.get(SB)![0]!;
    for (const data of [{ balance: 1 }, { payroll: 1 }, { invoice: "MF-2291", supplier: "x" }, { __proto__x: 1 }, { constructor: 1 }]) expect(() => mayLeave(p, data as never)).toThrow();
    // Everything that does leave on a good day is five fields and two labels.
    const v = await partnerWorld();
    await v.tick();
    expect(JSON.parse(POSTS(v)[0]!.body).params.message.parts.map((x: any) => x.data)).toEqual([{ skill: "propose-payment-date", kind: "proposal", ...SAID }]);
  });

  kase("PT17", async () => {
    const w = await partnerWorld(), sb = caller(w, w.bearer[SB]!.in), cs = caller(w, w.bearer[CS]!.in);
    const mine = await sb.ask(Q);
    await w.drain();
    const id = mine.body.result.task.id;
    expect((await cs.look(id)).body.error.code).toBe(-32001);
    expect((await cs.look(crypto.randomUUID())).body.error.message).toBe((await cs.look(id)).body.error.message);
    // Naming another company, in the message or beside it, changes nothing.
    for (const r of [await cs.ask({ ...Q, orgId: SB }), await cs.rpc("SendMessage", { tenant: SB, message: { messageId: crypto.randomUUID(), role: "ROLE_USER", parts: [{ data: Q }], metadata: { orgId: SB } } })]) {
      await w.drain();
      const t = r.body.result?.task && (await cs.look(r.body.result.task.id)).body.result;
      expect(JSON.stringify(t ?? r.body)).not.toContain("84000");
    }
    expect((await runsOf(w, SB))).toHaveLength(1);
    // Nor can its owner answer the bakery's question, or its own exchange be read from here.
    const v = await partnerWorld({ mood: "confirm" });
    await v.tick();
    const [c] = await v.claims();
    const { show } = await import("../../src/records/dsor/policy/approve.ts");
    expect((await show(v.pol[CS]!, SANA, c!.id, 1, (c!.latest.options[0] as any).id)).ok).toBe(false);
    const x = await v.exchange();
    expect(await v.deps.record.get(CS, x.id)).toBeUndefined();
    expect(await (await import("../../src/partners/ask.ts")).partnerActions(v.deps, CS).answer({ action_key: "k", params: { exchange: x.id, partner: "metro-flour", invoice: "MF-2291", pay_on: "2027-03-08" } })).toHaveProperty("refused");
    expect(POSTS(v)).toHaveLength(1);
  });

  kase("PT18", async () => {
    for (const [mood, state, words] of [["auth", "auth-required", "another sign-in"], ["fail", "failed", "it failed"], ["cancel", "canceled", "cancelled"]] as const) {
      const w = await partnerWorld({ mood });
      await w.tick(); await w.tick();
      expect(await w.exchange()).toMatchObject({ state });
      expect((await w.lines()).map((l) => l.text)).toEqual([expect.stringContaining(words)]);
      await unchanged(w);
    }
  });

  it("keeps one full exchange, both ways, for the notes", async () => {
    const w = await partnerWorld({ mood: "confirm" }), hm = () => new Date(w.clock.t + 5 * 3_600_000).toISOString().slice(0, 16).replace("T", " "), out: string[] = [];
    const line = async (what: string) => { const x = await w.exchange(); out.push(`| ${hm()} | ${what} | ${x.state} | ${x.a2aTaskId} | ${w.partner[SB]!.tasks[0]!.state} |`); };
    await w.tick(); await line("the tick asks for Monday 8 March");
    w.until(T("18:00")); await w.tick(); await line("a new worker's tick: it still waits for Nadia");
    w.until(T("08:00", "2027-03-04")); w.bankRow("sb-bank-0304-01", 1500, 366500);
    await w.approveClaim(); await line("Nadia's yes goes out on the same task");
    const theirs = caller(w, w.bearer[SB]!.in), q = await theirs.ask(Q), id = q.body.result.task.id;
    await w.drain();
    const got = (await theirs.look(id)).body.result, log = await w.sql(`SELECT * FROM intake_log WHERE org_id = $1 AND source = 'partner' ORDER BY seq`, [SB]);
    expect(log).toHaveLength(1);
    expect(got.status.state).toBe("TASK_STATE_COMPLETED");
    expect(new Set(out.map((l) => l.split("|")[4])).size).toBe(1);
    if (!process.env.SUITE_REPORT) return;
    writeFileSync(new URL("../../evals/reports/agent-card.json", import.meta.url), `${JSON.stringify(await (await w.route(new Request(`${OURS}/.well-known/agent-card.json`))).json(), null, 2)}\n`); // signed with a key made for this test
    const { org_id: _o, seq: _s, ...row } = log[0]!;
    writeFileSync(new URL(`../../evals/reports/partner-exchange${process.env.ADAPTER ? `.${process.env.ADAPTER}` : ""}.md`, import.meta.url), [
      "# One full exchange, both ways", "", "**Simulation:** the partner is our own stand-in, on a simulated clock. Each line is a new worker's look at the record.", "",
      "## We ask", "", "| Pakistan time | What | Our record | A2A task | At the partner |", "| --- | --- | --- | --- | --- |", ...out, "",
      "## They ask", "", `A2A task \`${id}\`, answered: \`${JSON.stringify(got.artifacts[0].parts[0].data)}\``, "", "The intake log's line:", "", "```json", JSON.stringify(row, null, 1), "```", ""].join("\n"));
  });
  it("a question that fails every time ends as failed, and an operator is told", async () => {
    const w = await partnerWorld(), theirs = caller(w, w.bearer[SB]!.in), r = await theirs.ask(Q);
    (w.answerDeps as { sources: unknown }).sources = async () => { throw new Error("broken"); };
    for (let i = 0; i < 7; i++) { await w.drain(1); w.later(10); }
    expect((await theirs.look(r.body.result.task.id)).body.result.status.state).toBe("TASK_STATE_FAILED");
    expect(w.log.at(-1)).toMatchObject({ at: "partner-question-dead", known: true });
  });
  it("what she has chosen herself isn't asked of the partner any more", async () => {
    const w = await partnerWorld();
    await w.records.openReview(SB, "u-nadia", w.task.id, w.task.currentRevision, w.now());
    await w.records.decideReview(SB, "u-nadia", w.task.id, w.task.currentRevision, "none", w.now());
    expect(await w.tick()).toBe(0);
    expect(w.wire.sent).toEqual([]);
  });
  it("a queue that is down gives no false promise: the same message again is taken", async () => {
    const w = await partnerWorld(), theirs = caller(w, w.bearer[SB]!.in), id = crypto.randomUUID();
    w.queue.down = true;
    expect((await theirs.ask(Q, id)).body.error).toBeTruthy();
    w.queue.down = false;
    const r = await theirs.ask(Q, id);
    await w.drain();
    expect((await theirs.look(r.body.result.task.id)).body.result.status.state).toBe("TASK_STATE_COMPLETED");
    expect(await runsOf(w)).toHaveLength(1);
  });
  it("has the cases the floors ask for", () => expect(cases.length).toBeGreaterThanOrEqual(loadFloors().suites.partner.cases_min));
  complete();
});

