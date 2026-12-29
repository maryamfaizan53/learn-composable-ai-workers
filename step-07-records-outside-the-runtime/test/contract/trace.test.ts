import { describe, expect, it } from "vitest";
import { SEMCONV, Trace, type Span } from "../../src/contracts/trace.ts";

const who = { "bricks.org_id": "sunrise-bakery", "bricks.user_id": "worker:sunrise-bakery", "bricks.request_id": "r1", "bricks.worker.version": "step-07", "bricks.manifest.version": "ledger-desk-worker@1.0.0" };
const root = (over: object = {}): Span => ({ trace_id: "t1", span_id: "s1", parent_span_id: null, name: "invoke_agent watch-bills", at: "2027-03-03T03:00:00.000Z", duration_ms: 1, status: "ok", attributes: { "gen_ai.operation.name": "invoke_agent", ...who, "bricks.wake": "event", "bricks.duty_id": "watch-bills", "bricks.event_id": "sb-x", ...over } as Span["attributes"] });
const chat = (over: object = {}, span: Partial<Span> = {}): Span => ({ ...root(), span_id: "s2", parent_span_id: "s1", name: "chat m", attributes: { "gen_ai.operation.name": "chat", ...who, "gen_ai.provider.name": "groq", "gen_ai.request.model": "m", ...over } as Span["attributes"], ...span });
const issues = (...spans: Span[]) => {
  const r = Trace.safeParse({ version: 1, semconv: SEMCONV, spans });
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe("the trace contract", () => {
  it("takes a duty run with its model call, without the fields later bricks add", () => expect(issues(root(), chat())).toEqual([]));
  it("takes those fields when a later step fills them in", () => expect(issues(root({ "bricks.adapter": "pi-durable", "bricks.manifest.version": "1", "bricks.authorize.decision": "allowed" }))).toEqual([]));
  it("refuses a run that doesn't say its company, what woke it, or its duty and event", () => {
    expect(issues(root({ "bricks.org_id": undefined }))).not.toEqual([]);
    expect(issues(root({ "bricks.wake": undefined }))).toContain("a run says what woke it");
    expect(issues(root({ "bricks.event_id": undefined }))).toContain("a duty run names its duty and its event");
  });
  it("refuses two companies in one trace", () => expect(issues(root(), chat({ "bricks.org_id": "crescent-sweets" }))).toContain("one trace carries one company"));
  it("refuses a prompt, an answer or any name it doesn't know", () => {
    for (const k of ["gen_ai.input.messages", "gen_ai.output.messages", "gen_ai.tool.call.result", "pi.entry"]) expect(issues(root(), chat({ [k]: "x" })), k).not.toEqual([]);
  });
  it("refuses a model call with no model, a lost parent, a repeated id and an error with no type", () => {
    expect(issues(root(), chat({ "gen_ai.request.model": undefined }))).toContain("a model call names its provider and model");
    expect(issues(root(), chat({}, { parent_span_id: "gone" }))).toContain("no such span");
    expect(issues(root(), chat({}, { span_id: "s1" }))).toContain("two spans have the same id");
    expect(issues(root(), chat({}, { status: "error" }))).toContain("an error says its type");
  });
});
