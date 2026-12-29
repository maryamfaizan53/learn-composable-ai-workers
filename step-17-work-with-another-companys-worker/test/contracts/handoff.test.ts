// The handoff contract (step 16): what isn't there or isn't true is refused with a reason a person can read.
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { Answer, Handoff, Message, parentOf, readMessage, traceIdOf, traceparentOf } from "../../src/contracts/handoff.ts";
import { workerEnvelope } from "../../src/contracts/tenant-envelope.ts";

const good = {
  version: 1, id: "ho:t1:r2:close-item-changed:MF-2291", from: { worker: "ledger-desk-worker", version: "1.9.0" }, to: "close-worker", work: { kind: "close-item-changed", input: { invoice: "MF-2291", left_run: "2027-03-05" } },
  expects: "close-item-written", task: { id: "t1", revision: 2 }, deadline: "2027-03-03T12:30:00+05:00", hops: 1, after: null, envelope: workerEnvelope({ orgId: "sunrise-bakery", dutyId: "watch-bills", caseId: "t1" }),
  traceparent: `00-${"a".repeat(32)}-${"b".repeat(16)}-01`, note: null,
};
const read = (h: unknown) => readMessage({ is: "handoff", handoff: h });

describe("the handoff contract", () => {
  it("reads a whole one", () => expect(read(good)).toMatchObject({ ok: true }));
  it.each(["id", "envelope", "deadline", "traceparent", "hops", "task", "expects"])("refuses one without its %s", (k) => {
    const { [k as "id"]: _gone, ...rest } = good, r = read(rest);
    expect(r).toMatchObject({ ok: false });
    expect((r as { reason: string }).reason).toContain(k);
  });
  it.each([0, 2, "1"])("says that it can't read version %s", (version) => expect(read({ ...good, version })).toMatchObject({ ok: false, reason: expect.stringContaining("this worker reads version 1") }));
  it.each([
    ["a person's name on it", { envelope: { ...good.envelope, userId: "nadia", service: null } }], ["the wrong answer expected", { expects: "entry-corrected" }], ["itself as receiver", { to: "ledger-desk-worker" }],
    ["a second hop that follows nothing", { hops: 2 }], ["a field nobody knows", { approved: true }], ["an amount among the work", { work: { kind: "close-item-changed", input: { invoice: "MF-2291", left_run: "2027-03-05", amount: 1 } } }],
    ["a trace of zeros", { traceparent: `00-${"0".repeat(32)}-${"b".repeat(16)}-01` }],
  ])("refuses one with %s", (_what, over) => expect(read({ ...good, ...over })).toMatchObject({ ok: false }));
  it("carries a trace there and back", () => {
    const t = { traceId: crypto.randomUUID(), spanId: crypto.randomUUID() }, p = traceparentOf(t);
    expect(traceIdOf(p)).toBe(t.traceId);
    expect(parentOf(p)).toBe(t.spanId.replaceAll("-", "").slice(0, 16));
  });
  it("as JSON Schema: a change here is a new version", () => expect({ handoff: z.toJSONSchema(Handoff, { io: "input" }), answer: z.toJSONSchema(Answer, { io: "input" }), message: z.toJSONSchema(Message, { io: "input" }) }).toMatchSnapshot());
});

it("the deployed close worker holds no other worker's job, source, browser or vendor", async () => {
  const ROOT = fileURLToPath(new URL("../../", import.meta.url));
  const { build } = createRequire(createRequire(join(ROOT, "package.json")).resolve("wrangler"))("esbuild") as { build(o: object): Promise<{ metafile: { inputs: Record<string, unknown> } }> };
  const { metafile } = await build({ entryPoints: [join(ROOT, "src/close/worker.ts")], absWorkingDir: ROOT, bundle: true, write: false, metafile: true, format: "esm", platform: "neutral", mainFields: ["browser", "module", "main"], conditions: ["close-worker", "workerd", "worker", "browser"],
    external: ["node:*", "cloudflare:*"], loader: { ".html": "text", ".txt": "text", ".sql": "text" }, alias: { "@cloudflare/codemode": "./src/browser/no-codemode.ts" }, logLevel: "silent" });
  const files = Object.keys(metafile.inputs);
  expect(files).toContain("src/role/close-worker.generated.ts");
  expect(files.filter((f) => /^src\/(role\/(role|clinic-billing-desk)\.generated|duties\/(bills|brief|close-changes)|sources\/|browser\/(session|runner|client)|computer\/|records\/dsor\/vendors\/|clinic\/)/.test(f))).toEqual([]);
}, 60_000);
