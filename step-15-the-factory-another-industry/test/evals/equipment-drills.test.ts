// Step 9: the five drills, and one Thursday visit and one workbook to read. Each is asserted; EQUIPMENT_REPORT=1 also writes the
// records down (npm run evals:equipment). SIMULATION: the portal, the browser and the machine are stand-ins.
import { writeFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { readXlsx } from "../../computer/jobs/xlsx.ts";
import { Killed } from "../../src/computer/engine.ts";
import { carryOn } from "../../src/records/dsor/policy/carry-on.ts";
import { browserWorld } from "../browser/world.ts";
import { computerWorld, DUTY as CLOSE, FEB, SB } from "../computer/world.ts";
import { NADIA } from "../policy/world.ts";

const out: string[] = [];
const table = (head: string[], rows: unknown[][]) => [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((r) => `| ${r.map((c) => String(c ?? "").replace(/\|/g, "/").replace(/\n/g, " ")).join(" | ")} |`)].join("\n");
const drill = (n: number, title: string, ...parts: string[]) => { out[n] = [`## ${title}`, ...parts].join("\n\n"); };
const at = (iso: string) => new Date(Date.parse(iso) + 5 * 3_600_000).toISOString().slice(0, 16).replace("T", " ");
type BW = Awaited<ReturnType<typeof browserWorld>>;
const visits = async (w: BW, id: string) => table(["Time in Karachi", "Step", "Who", "Page"], (await w.sb.engine.store.steps(id)).map((s) => [at(s.at), s.step, s.actor, `${s.host}${s.path}`]));
const pagesOf = async (w: BW, id: string) => table(["How", "Asked for", "Ended at"], (await w.sb.engine.store.get(id))!.pages.map((p) => [p.how, `${p.host}${p.path}`, p.to ?? "the same page"]));
const items = (xs: { kind: string; text: string }[]) => xs.map((e) => `> ${e.kind}: ${e.text.replace(/\n/g, "\n> ")}`).join("\n\n");
const usd = (n: number) => `$${n.toFixed(6)}`;

describe("the five drills", () => {
  it("a Thursday visit, page by page", async () => {
    const w = await browserWorld();
    const r = await w.sb.engine.fetchStatement("metro-flour", "scheduled:2027-03-04");
    expect(r.status).toBe("done");
    expect(new Set(w.sb.browser.requests.map((x) => x.host)).size).toBe(1);
    drill(0, "One Thursday visit", "Metro Flour's statement matches the books, so nobody is told anything.", `Hosts the session reached: \`${[...new Set(w.sb.browser.requests.map((x) => x.host))].join("`, `")}\`.`, await visits(w, r.id), await pagesOf(w, r.id));
  }, 120_000);

  it("take-over: a one-time code goes to Nadia, and the visit goes on after her", async () => {
    const w = await browserWorld();
    await w.switches(SB, { code: true });
    const r = await w.sb.engine.fetchStatement("metro-flour", "a");
    expect(r.status).toBe("waiting");
    w.later(3);
    expect(await w.sb.engine.takeOver(r.id, NADIA.userId)).toMatch(/^https:/);
    await w.sb.browser.asPerson(r.id, async (d) => d.submit("code", { code: (await w.code())! }));
    expect((await w.sb.engine.handBack(r.id, NADIA.userId))!.status).toBe("done");
    const s = await w.sb.engine.store.steps(r.id);
    expect(s.filter((x) => x.actor === NADIA.userId).map((x) => x.step)).toEqual(["took-over", "handed-back"]);
    drill(1, "Drill 1, take-over", "The portal asks for a one-time code. The worker stops there and asks; Nadia does that one thing and hands back; the worker reads the page again before it goes on.", await visits(w, r.id), items(await w.inbox()));
  }, 120_000);

  it("lost session: the worker dies in the middle of an approved upload, and the advice is there once", async () => {
    const w = await browserWorld();
    w.later(24 * 60);
    const task = await w.offered(), dying = w.sb.make({ dieAfter: "the-click" });
    const s = await w.shownFor(task.id, NADIA, w.sb, { ...w.sb.policy, actions: { ...w.sb.policy.actions, perform: (_a, a) => dying.submitAdvice(a) } });
    expect(await s.yes()).toMatchObject({ ok: true, steps: [{ outcome: { ok: false, status: "unknown" } }] });
    w.sb.browser.tabs.clear(); // the session is gone with its cookies
    w.later(15);
    expect(await carryOn(w.sb.policy, SB)).toMatchObject({ done: 1, unknown: 0 });
    expect(await w.advices()).toHaveLength(1);
    expect(w.sb.browser.opened()).toBe(2);
    const runs = await w.sb.engine.store.all();
    drill(2, "Drill 2, lost session", "The worker is killed right after it pressed Send on the advice Nadia approved. The next wake doesn't send again: it opens a new session and looks at the portal's own list first.", ...(await Promise.all(runs.map((r) => visits(w, r.id)))), `Advices on the portal: ${(await w.advices()).map((a) => `${a.id} for ${a.invoice}`).join(", ")}. One, not two.`);
  }, 120_000);

  it("redesign: the statement page changes overnight, and no figure of it is used", async () => {
    const w = await browserWorld();
    await w.switches(SB, { layout: "cards" });
    const r = await w.sb.engine.fetchStatement("metro-flour", "a");
    expect(r).toMatchObject({ status: "stopped" });
    expect((await w.inbox()).map((e) => e.kind)).toEqual(["stopped"]);
    drill(3, "Drill 3, redesign", "The portal shows the statement as cards instead of a table.", await visits(w, r.id), items(await w.inbox()));
  }, 120_000);

  it("restart: the machine stops halfway, and the same workbook comes out", async () => {
    const plain = await computerWorld();
    await plain.closeDay();
    const p = (await plain.mine.engine.prepareClose(FEB))!;
    const want = (await plain.db.raw.query(`SELECT id, sha256 FROM computer_documents`)).rows as { id: string; sha256: string }[];
    const w = await computerWorld();
    await w.closeDay();
    w.mine.box.fault.dieAt = plain.mine.box.commands.length - 2;
    const r = (await w.mine.engine.prepareClose(FEB))!, s = await w.mine.engine.store.steps(r.id);
    expect(r.status).toBe("done");
    expect(s.map((x) => x.step)).toContain("computer-lost");
    expect(((await w.db.raw.query(`SELECT sha256 FROM computer_documents`)).rows as { sha256: string }[]).map((x) => x.sha256)).toEqual([want[0].sha256]);
    drill(4, "Drill 4, restart", "The machine is stopped near the end of the job. The next one starts from the saved folder.", table(["Time in Karachi", "Step"], s.map((x) => [at(x.at), x.step])), `The workbook's fingerprint is \`${want[0].sha256.slice(0, 16)}…\` both without the stop and with it. Cost at list price: ${usd(p.costUsd)} without the stop, ${usd(r.costUsd)} with it.`);
    const sheets = readXlsx((await plain.mine.engine.store.document(want[0].id))!.bytes)!, sources = sheets.find((x) => x.name === "Sources")!;
    const task = (await plain.records.openTasks(SB)).find((t) => t.duty === CLOSE)!;
    expect(sources.rows.length).toBeGreaterThan(5);
    expect(task.title).toContain("February 2027");
    drill(6, "One workbook: its sources sheet and its task", table(sources.rows[0].map(String), sources.rows.slice(1).map((x) => x.map((c) => (typeof c === "string" && /^[0-9a-f]{64}$/.test(c) ? `${c.slice(0, 16)}…` : c)))), `Task \`${task.id}\`, revision ${task.currentRevision}, "${task.title}":`, `> ${task.latest.reason.replace(/\n/g, "\n> ")}`);
  }, 180_000);

  it("idle: a machine left running stops at its limit, and the wait has a price", async () => {
    const w = await computerWorld();
    await w.closeDay({ statement: false });
    await expect(w.mine.make({ dieAfter: "inputs" }).prepareClose(FEB)).rejects.toBeInstanceOf(Killed);
    w.later(14);
    expect(await w.mine.engine.wake()).toMatchObject({ idleStopped: false });
    w.later(2);
    expect(await w.mine.engine.wake()).toMatchObject({ idleStopped: true });
    expect(w.mine.box.box.running).toBe(false);
    const r = (await w.mine.engine.store.latest(CLOSE, FEB))!;
    expect(r.costUsd).toBeGreaterThan(0);
    drill(5, "Drill 5, idle", "The worker dies with its machine running. After 14 minutes it still runs; after 15 it is stopped.", table(["Time in Karachi", "Step"], (await w.mine.engine.store.steps(r.id)).map((x) => [at(x.at), x.step])), `The wait cost ${usd(r.costUsd)} at list price. Left on for a whole month it would be about $${((r.costUsd / 15) * 60 * 24 * 30).toFixed(2)}.`);
  }, 120_000);
});
afterAll(() => {
  if (process.env.EQUIPMENT_REPORT) writeFileSync(new URL("../../evals/reports/equipment-drills.md", import.meta.url), `# The five drills of step 09\n\nEvidence: **simulation**. The portal, the browser session and the machine are stand-ins, the people and companies are invented, and no model was called. The engine, the records, the policy, the approved script and the check are the real ones. Made by \`npm run evals:equipment\`.\n\n${out.filter(Boolean).join("\n\n")}\n`);
});
