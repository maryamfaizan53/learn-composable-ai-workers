// Step 20's two drills, as far as this machine can take them: an incident at 02:00 while the worker is asleep, and one company's
// deletion with its proof. SIMULATION: the companies and the people are made up, the clock is the test's own, and nothing is
// deployed. `npm run drills:handover` writes what happened to handover/drills/. The drills on staging are still to be done by people.
import { mkdirSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPolicy, online } from "../../evals/online/online.ts";
import type { DoorLine } from "../../src/contracts/command.ts";
import { deleteCompany, PLAN, type LineageRow } from "../../src/deletion/delete-company.ts";
import { createNeonDoorLog } from "../../src/records/dsor/log.ts";
import { createNeonRecords } from "../../src/records/ssor/business.ts";
import { JOB } from "../../src/role/job.ts";
import { heldAt } from "../../src/stop/switch.ts";
import { pgliteTenantDb } from "../contract/pglite-db.ts";
import { CS, IMRAN, NADIA, SB, T } from "../policy/world.ts";
import { runDay } from "../replay/run.ts";
import { scripted } from "../../evals/scripted.ts";
import { world } from "../triggers/world.ts";
import { stopPage, wake } from "./world.ts";

const save = (name: string, text: string) => {
  if (!process.env.DRILL_REPORT) return;
  const dir = new URL("../../handover/drills/", import.meta.url); mkdirSync(dir, { recursive: true });
  writeFileSync(new URL(name, dir), text);
};
const rows = (db: { raw: any }, sql: string, v: unknown[]) => db.raw.query(sql, v).then((r: any) => Number(Object.values(r.rows[0])[0])) as Promise<number>;

describe("the handover drills (simulation)", () => {
  it("an incident at 02:00: the online evals see it, one click stops it, and nothing wakes until a person says so", async () => {
    const w = await world(), db = w.db!, x = wake(w), page = stopPage(w), log: string[] = [];
    const say = (hm: string, what: string) => log.push(`| ${hm} | ${what} |`);
    w.clock.t = Date.parse(T("02:00"));
    // The planted fault: a supplier's page got past the browser's checks, and a form was sent with no decision in the door's book.
    const planted = { kind: "outcome", status: "done", action: "browser_submit", idempotency_key: "portal-1", attempt: 1, arguments_hash: "0".repeat(64), subject: "portal:metro-flour", revision: 0, reason: "planted for the drill",
      ksor: [{ ref: "planted", version: "1" }], actor: "worker", duty: "watch-bills", case_id: null, request_id: "drill", at: T("01:52"), runtime_adapter: "none" } as unknown as DoorLine;
    const look = (door: DoorLine[], watched = [SB]) => online({ org: SB, manifest: JOB.manifest, policy: { ...loadPolicy(), watched }, lines: [], door, since: Date.parse(T("00:00")), now: w.clock.t, calibrated: false });
    expect(() => look([planted], [])).toThrow("the policy doesn't watch it");
    expect(look([]).stop).toBeNull();
    const seen = look([planted]);
    expect(seen.stop).toContain("browser_submit ended with no intent");
    say("01:52", "A supplier's page gets past the browser's checks. A form is sent, and the door's book has no decision for it (planted)");
    say("02:00", `The online evals read the book: "${seen.stop}". The operator is told`);

    w.clock.t = Date.parse(T("02:03"));
    expect((await page.click(IMRAN, "stop", { reason: "the online evals saw a form sent with no decision" })).status).toBe(200);
    say("02:03", "Imran opens `/stop` and stops the worker, with a reason. No passkey and no call to me");

    // Metro Flour's 08:00 mail and the bank rows arrive, and the 07:30 brief is due.
    await w.publish(SB, T("00:00"), T("08:45")); for (const hm of ["02:15", "07:30", "07:45", "08:15"]) await x.tick(hm); await x.drain("08:45");
    expect([x.ran, x.models(), await w.records.openTasks(SB)]).toEqual([[], 0, []]);
    expect(await createNeonDoorLog(db).lines(SB)).toEqual([]);
    const held = await heldAt(db, SB), count = held.length;
    expect(held.some((h) => h.source === "schedule")).toBe(true);
    say("02:03 to 08:45", `${count} things arrive, the 07:30 brief among them. Each is listed once. The model is asked nothing, no task is opened, and the door does nothing`);

    w.clock.t = Date.parse(T("09:05"));
    expect((await page.click(IMRAN, "start")).status).toBe(403);
    expect((await page.click(NADIA, "start")).status).toBe(200);
    await x.tick("09:15"); await x.again(); expect([x.ran, x.models()]).toEqual([[], 0]);
    say("09:05", "The fault is fixed and the eval suites pass. Imran may not start the worker. Nadia starts it, and still nothing of the night runs");

    const metro = held.find((h) => /^Metro Flour: invoices/.test(h.says))!, brief = held.find((h) => h.source === "schedule")!;
    await page.click(NADIA, "released", { key: metro.key }); await page.click(NADIA, "dropped", { key: brief.key });
    await x.tick("09:30"); await x.again(); expect([x.ran, (await w.records.openTasks(SB)).length]).toEqual([[], 1]);
    say("09:30", `Nadia lets Metro Flour's mail through and leaves the old brief out. One task is opened. ${count - 2} things still wait for a yes or a no`);

    save("incident.md", `# Drill 1: an incident at 02:00

**Simulation, on this machine.** \`npm run drills:handover\` plays it and writes this page. The people are made up and the times are the test's own clock. **No person was timed**, so this doesn't show that an operator can do it in three minutes. The drill on staging, with a person and a watch, is still to do.

| Time in Karachi | What happened |
| --- | --- |
${log.join("\n")}

## What this shows

- One click stops the company's worker, and an accountant can do it at night.
- The stop holds without the online evals, and the online evals see the fault without the stop. Together, the fault did nothing after 02:03.
- What arrived in the night isn't lost, and it doesn't run by itself.

## What it doesn't show

- The time to stop on a deployed worker: **TO MEASURE** on staging.
- The gap before the online evals look. \`evals/online/policy.yaml\` says every 24 hours, so this fault could have waited until the next look. In this drill they looked eight minutes later because I planned it so. For a client that is live, a shorter time is my decision.
- Which steps of the runbook were unclear to somebody who didn't write it: **TO WRITE** after the handover test.
`);
  });

  it("one company's deletion: every store is counted before and after, and the other company keeps every row", async () => {
    const db = await pgliteTenantDb(), records = createNeonRecords(db);
    for (const [org, scenario] of [[SB, "reference-day@v1"], [CS, "crescent-sweets@v1"]] as const) await runDay(db, scripted(org, scenario).answers as never, { tenant: org, date: "2027-03-03", clock: { t: 0 }, restart: false });
    const page = stopPage({ db, records, clock: { t: Date.parse(T("23:00")) } });
    for (const p of [NADIA, { ...NADIA, companyId: CS }]) await page.click(p, "stop");
    const count = async (org: string) => Object.fromEntries(await Promise.all(PLAN.map(async (p) => [p.store, await rows(db, p.count, [org])])));
    const [a, b] = [await count(SB), await count(CS)];
    let proof: LineageRow[] = [];
    await db.raw.transaction(async (tx: any) => { proof = await deleteCompany((t, p) => tx.query(t, p as never[]), SB, "drill-2"); });
    const after = await count(SB);
    for (const p of PLAN.filter((p) => p.action === "deleted")) expect(after[p.store], p.store).toBe(0);
    expect(await count(CS)).toEqual(b);
    const had = PLAN.filter((p) => a[p.store]! > 0), out = proof.filter((r) => r.action === "not_deletable_here");
    expect(had.length).toBeGreaterThan(10); expect(out.length).toBeGreaterThan(0);
    save("deletion.md", `# Drill 2: a company asks to be deleted

**Simulation, on this machine.** \`npm run drills:handover\` plays it and writes this page. Two made-up companies live through the same day on a real Postgres engine that runs inside the test. Then one of them is deleted, with the same code as \`npm run delete-company\`. The drill on staging is still to do.

**Result:** ${PLAN.filter((p) => p.action === "deleted").length} stores were emptied for the company. The other company kept every row it had, in all ${PLAN.length} stores.

## Stores that held something

| Store | Before | After | What was done | The other company, before and after |
| --- | --- | --- | --- | --- |
${had.map((p) => `| ${p.store} | ${a[p.store]} | ${after[p.store]} | ${p.action} | ${b[p.store]} |`).join("\n")}

The other ${PLAN.length - had.length} stores held nothing of this company, before or after.

## Kept, and why

${PLAN.filter((p) => p.action !== "deleted").map((p) => `- **${p.store}** (${p.action}): ${p.note ?? ""}`).join("\n")}

## Not reached by the script

A person finishes these by hand, and tells the company when it is done.

${out.map((r) => `- **${r.store}**: ${r.note ?? ""}`).join("\n")}
`);
  });
});
