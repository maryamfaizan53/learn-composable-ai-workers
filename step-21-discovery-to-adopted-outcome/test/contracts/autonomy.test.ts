// The roster and the ledger as files (step 18): what is too high, without evidence, or granted by nobody the roster names is refused
// when it is loaded. And the page where people answer.
import { readFileSync } from "node:fs";
import { expect, it, test } from "vitest";
import { parse } from "yaml";
import { AutonomyFile, Evidence, missing, RungProposal } from "../../src/contracts/autonomy.ts";
import { grantorsOf, Roster } from "../../src/contracts/roster.ts";
import { AUTONOMY, loadAutonomy, TEAMS } from "../../src/autonomy/company-file.ts";
import { handleAutonomy } from "../../src/autonomy/web.ts";
import { autonomyWorld, bookAt, IMRAN, NADIA, SB, type AutonomyWorld } from "../autonomy/world.ts";

const files = () => structuredClone([...AUTONOMY.values()]) as AutonomyFile[], with_ = (f: (x: any) => void) => { const all = files(); f(all.find((x) => x.company === SB)); return all; };
const payment = (x: any) => x.workers.flatMap((w: any) => w.duties).flatMap((d: any) => d.types).find((t: any) => t.type === "payment.propose");
test("the generated files are what the YAML says", () => {
  for (const [org, f] of AUTONOMY) {
    const all = AutonomyFile.parse(parse(readFileSync(new URL(`../../autonomy/${org}.yaml`, import.meta.url), "utf8")));
    expect(f).toEqual({ ...all, workers: all.workers.filter((w) => w.worker === "ledger-desk-worker") }); // each deployed worker carries its own part
  }
  expect([...TEAMS.values()]).toEqual(Roster.parse(parse(readFileSync(new URL("../../team/ROSTER.yaml", import.meta.url), "utf8"))).companies);
});
it.each<[string, (x: any) => void]>([
  ["a rung above the contract's ceiling", (x) => { payment(x).rung = "execute"; }], ["a rung above observe that nothing carried and nobody granted", (x) => { payment(x).carried = null; }],
  ["a kind of action the contract doesn't have", (x) => { payment(x).type = "payment.sign"; }], ["a duty the worker doesn't have", (x) => { x.workers[0].duties[0].duty = "sign-cheques"; }], ["a field nobody knows", (x) => { x.admin = true; }],
])("a ledger file with %s isn't loaded", (_what, f) => expect(() => loadAutonomy(with_(f))).toThrow());
test("a proposal with one piece missing, or with two rungs at once, is no proposal", () => {
  const good = { worker: "ledger-desk-worker", duty: "categorise-bank-lines", type: "bank.categorise", from: "execute_with_approval", to: "execute", since: "2027-03-01T00:00:00Z", grantors: ["u-nadia"], evidence: { cases: 20, accepted: 20, pass_k: 1, report: "r", quiet_days: 3, window: { from: "2027-03-01", to: "2027-03-10" } } };
  expect(RungProposal.safeParse(good).success).toBe(true);
  for (const k of Object.keys(good)) { const { [k as "to"]: _gone, ...rest } = good; expect(RungProposal.safeParse(rest).success, k).toBe(false); }
  expect(RungProposal.safeParse({ ...good, from: "draft" }).success).toBe(false);
  expect(RungProposal.safeParse({ ...good, grantors: [] }).success).toBe(false);
  expect(Evidence.safeParse({ ...good.evidence, accepted: 21 }).success).toBe(false);
  expect(missing({ ...good.evidence, accepted: 1 }, "execute", AUTONOMY.get(SB)!).length).toBeGreaterThan(0);
});
test("the roster names who may raise what, and a worker is never among them", () => {
  const team = TEAMS.get(SB);
  expect(grantorsOf(team, "ledger-desk-worker", "bank.categorise")).toContain("u-nadia");
  expect(grantorsOf(team, "ledger-desk-worker", "no.such")).toEqual([]);
  expect(grantorsOf(undefined, "ledger-desk-worker", "bank.categorise")).toEqual([]);
  const all = structuredClone(Roster.parse(parse(readFileSync(new URL("../../team/ROSTER.yaml", import.meta.url), "utf8")))) as any;
  all.companies[0].may_grant[0].people = ["ledger-desk-worker"];
  expect(Roster.safeParse(all).success).toBe(false);
});
test("the page: who sees it, a form from elsewhere, and what an answer does", async () => {
  const w: AutonomyWorld = await autonomyWorld({ book: bookAt("execute") }), d = w.deps(), url = "https://desk.example/autonomy";
  await w.known("Payment to <b>LESCO</b>", 20_000, "utilities");
  const id = w.line("Payment to <b>LESCO</b>", 20_100); w.set.chance = 0; await w.run(); w.later(1);
  const who = (p: { companyId: string; userId: string }, role: string) => ({ orgId: p.companyId, userId: p.userId, role }), page = await handleAutonomy(new Request(url), d, who(NADIA, "owner")), html = await page.text();
  expect(page.status).toBe(200); expect(html).toContain("&lt;b&gt;LESCO"); expect(html).not.toContain("<b>LESCO"); expect(html).toContain("filed as utilities"); expect(html).toContain("alerts");
  expect((await handleAutonomy(new Request(url), d, who(NADIA, "staff"))).status).toBe(403);
  const post = (origin: string, body: Record<string, string>, p = NADIA, role = "owner") => handleAutonomy(new Request(url, { method: "POST", headers: { origin, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) }), w.deps(), who(p as typeof NADIA, role));
  expect((await post("https://evil.example", { line: id, category: "rent" })).status).toBe(403);
  expect(await (await post("https://desk.example", { line: id, category: "gold" })).text()).toContain("no such category");
  expect(await (await post("https://desk.example", { line: id, category: "rent" }, IMRAN as never, "accountant")).text()).toContain("I had it wrong, so I go one step back");
  expect(await w.rung()).toBe("execute_with_approval");
});
