// A partner's question, off the queue (step 17). It is an event like any other: known by its row in the company's own record, taken
// once by receive(), and it wakes one run of the duty that answers it. The answer goes through the door and onto the row; the
// partner reads it from there. A no is the same word whatever the reason, because a reason could give something away.
import type { z } from "zod";
import { START } from "../contracts/authorize.ts";
import { EVENT_VERSION, intakeKey, type WorkerEvent } from "../contracts/event.ts";
import type { StatusAnswer, StatusQuestion } from "../contracts/partner.ts";
import { statusOf } from "../duties/payment-status.ts";
import type { DutyRuns } from "../duties/runs.ts";
import { LEASE_MS } from "../intake/event-keys.ts";
import type { IntakeLog } from "../intake/log.ts";
import type { PartnerEvent } from "../intake/partner.ts";
import { receive } from "../intake/receive.ts";
import { booksFrom, type SourceRow } from "../money/ledger.ts";
import { act, command } from "../records/dsor/door.ts";
import { createNeonDoorLog } from "../records/dsor/log.ts";
import { createNeonKsor } from "../records/ksor/ksor.ts";
import { BY_WORKER } from "../records/made-by.ts";
import type { Exchange } from "../records/ssor/partners.ts";
import { quiet, sealed, type RoleResult } from "../results/make.ts";
import type { ResultStore } from "../results/store.ts";
import { dutyRun, gatedSources, type GateDeps, type Run } from "../role/gate.ts";
import type { SourcesClient } from "../sources/client.ts";
import { whyHalted } from "../stop/switch.ts";
import { activeStops, whyStopped } from "../stops/stops.ts";
import { partnerOf } from "./company-file.ts";
import type { PartnerDeps } from "./deps.ts";

export type AnswerDeps = PartnerDeps & { gate: GateDeps; runs: DutyRuns; arrivals: IntakeLog; results: ResultStore; serves(orgId: string): boolean; sources(orgId: string): Promise<SourcesClient> };
export class NotOurs extends Error {}
const SHARE = "share-payment-status";

const eventOf = (org: string, duty: string, x: Exchange, now: string): WorkerEvent => ({
  version: EVENT_VERSION, orgId: org, source: "partner", sender: { verified_by: "partner-credential", id: x.partner }, eventId: `${x.partner}:${x.messageId}`, type: "partner-message", dutyId: duty,
  occurredAt: x.at, receivedAt: new Date(now).toISOString(), late: false, payload: { a2a_task: x.a2aTaskId, ...x.said },
});
export async function takeQuestion(d: AnswerDeps, body: unknown): Promise<"answered" | "rejected" | "duplicate" | "held"> {
  const m = body as Partial<PartnerEvent> | null, org = typeof m?.orgId === "string" ? m.orgId : "";
  if (m?.version !== 1 || typeof m.id !== "string" || !d.serves(org)) throw new NotOurs("not a question of a company this worker serves");
  const x = await d.record.get(org, m.id), p = x && partnerOf(d.book, org, x.partner);
  if (!x || x.direction !== "in" || !p?.asks) throw new NotOurs("this company's record has no such question");
  const duty = p.asks.duty, e = eventOf(org, duty, x, d.now()), key = intakeKey(e), requestId = crypto.randomUUID();
  const go = async () => {
    const r = await receive<"answered" | "rejected">({ log: d.arrivals, note: (i) => d.trace?.note({ "bricks.intake": i }) }, e, {
      claim: async () => { const c = await d.records.events.claim(org, key, duty, Date.parse(d.now()), LEASE_MS); return c.kind === "claimed" ? "new" : c.status === "done" ? "duplicate" : "busy"; },
      wake: async () => {
        const now = (await d.record.get(org, x.id))!; // a worker that stopped after it answered: the answer stands
        const out = now.state !== "writing" ? { value: now.state === "answered" ? "answered" as const : "rejected" as const, result: undefined } : await d.runs.event<{ value: "answered" | "rejected"; result: RoleResult }>(
          { orgId: org, dutyId: duty, requestId, eventKey: key, source: x.id, taskId: x.id, text: "", kind: "other", at: new Date(d.now()).toISOString() }, async () => { const v = await answer(d, org, x, duty, requestId); return { value: v, result: v.result }; });
        if (out.result) {
          await d.records.events.decide(org, key, { sourceId: x.id, summary: `a question from ${p.id}`, arrivedAt: x.at, decidedAt: d.now(), class: null, by: "code", action: "never", reasons: [out.value] });
          await d.results.save(org, { duty, wake: "partner", eventId: x.id, caseId: x.id, result: out.result }, d.now());
          d.trace?.note({ "bricks.outcome": out.value, "bricks.acted": out.value === "answered", "bricks.result.status": out.result.status });
        }
        await d.records.events.done(org, key);
        return { value: out.value };
      },
    });
    return r.value ?? (r.claimed === "busy" ? "held" : "duplicate");
  };
  return d.trace ? d.trace.run({ org, wake: "partner", dutyId: duty, eventId: e.eventId, requestId, arrivedAt: x.at }, () => { d.trace!.note({ "bricks.partner.id": p.id, "bricks.partner.a2a_task": x.a2aTaskId! }); return go(); }) : go();
}

async function answer(d: AnswerDeps, org: string, x: Exchange, duty: string, requestId: string): Promise<{ value: "answered" | "rejected"; result: RoleResult }> {
  const p = partnerOf(d.book, org, x.partner)!, now = d.now();
  const no = async (reason: string, result = quiet(`rejected: ${reason}`)) => { await d.record.move(org, x.id, ["writing"], "rejected", { reason }, d.now()); return { value: "rejected" as const, result: sealed(result) }; };
  const run: Run = dutyRun(d.gate, { orgId: org, dutyId: duty, eventId: x.id, caseId: x.id, requestId });
  if (await whyHalted(d.db, org)) return no("the worker is stopped at the moment");
  const stop = whyStopped(await activeStops(d.db, org, now), duty, x.id);
  if (stop) return no(stop);
  if (!(await d.duties.get(org, duty))?.spec.events.includes("partner-message")) return no("the duty takes no partner's message");
  for (const name of [START, SHARE]) { const may = await run.check({ name }, { fresh: true }); if (may.decision !== "allow") return no(may.reason, { version: 1, status: "refused", code: "not-allowed", reason: may.reason }); }
  const src = gatedSources(await d.sources(org), run), rows = (await Promise.all((["bank_transactions", "documents_read"] as const).map((t) => src.call(t, { as_of: now })))).flat() as SourceRow[];
  const said = x.said as z.infer<typeof StatusQuestion>, a = statusOf(p, said.invoice, { books: booksFrom(rows, now), rows, open: await d.records.openTasks(org), now });
  if (!a) return no("not an invoice of this partner's supplier that I can speak about");
  const r = await act<StatusAnswer>({ log: createNeonDoorLog(d.db), relied: createNeonKsor(d.db).relied, now: d.now, by: BY_WORKER }, run.envelope,
    command({ action: SHARE, arguments: { partner: p.id, ...a }, key: x.id, context: run.envelope, subject: `partner-question:${x.id}`, revision: 1 }), {
      revisionNow: async () => 1, // a question never changes: another one has another ID
      first: async (go) => { await d.db.withTenant(org, async (q) => { await go(q); }); await d.record.move(org, x.id, ["writing"], "answered", { reply: { ...a } }, d.now()); return { status: "done", reason: "it is on the record for the partner to read", data: a }; },
      again: async () => { await d.record.move(org, x.id, ["writing"], "answered", { reply: { ...a } }, d.now()); return { status: "already_done", reason: "it was answered before", data: a }; },
    });
  return r.status === "refused" ? no(r.reason) : { value: "answered", result: sealed(quiet(`told ${p.id} how ${a.invoice} stands: ${a.state}`)) };
}


export type QueueMessage = { id: string; body: unknown; attempts: number; ack(): void; retry(o?: { delaySeconds?: number }): void };
type Log = (l: Record<string, unknown>) => void;
export async function takeQuestions(messages: readonly QueueMessage[], d: AnswerDeps, log: Log = (l) => console.log(JSON.stringify(l))): Promise<void> {
  for (const m of messages) {
    try {
      const out = await takeQuestion(d, m.body);
      if (out === "held") m.retry({ delaySeconds: Math.ceil(LEASE_MS / 1000) + 1 }); else m.ack();
      log({ at: "partner-question", message: m.id, out });
    } catch (e) {
      log({ at: "partner-question", message: m.id, attempts: m.attempts, error: e instanceof NotOurs ? e.message : e instanceof Error ? e.name : "error" });
      m.retry({ delaySeconds: Math.min(300, 2 ** m.attempts * 5) });
    }
  }
}
/** What failed every time: the partner sees `failed`, and an operator is told. */
export async function deadQuestions(messages: readonly QueueMessage[], d: Pick<AnswerDeps, "record" | "serves" | "now">, alert: Log = (l) => console.error(JSON.stringify(l))): Promise<void> {
  for (const m of messages) {
    const b = m.body as Partial<PartnerEvent> | null, ours = typeof b?.orgId === "string" && typeof b.id === "string" && d.serves(b.orgId);
    if (ours) await d.record.move(b!.orgId!, b!.id!, ["writing"], "failed", { reason: "it failed every time it was tried" }, d.now());
    alert({ at: "partner-question-dead", message: m.id, known: ours });
    m.ack();
  }
}
