// Step 8 of Part III: reaching a person, hearing back, and what counts as their approval. Real records, a real gate, real signatures.
import { describe, expect, it } from "vitest";
import { ContactContract, proofFor } from "../../src/contracts/contact.ts";
import { Evidence } from "../../src/contracts/approval-evidence.ts";
import { contactFiles } from "../../scripts/contact-files.ts";
import { saveContacts, setOptOut } from "../../src/inbox/contacts.ts";
import { signer } from "../../src/inbox/evidence.ts";
import { classOf, contactPerson, linkOf, makeLink, messagesOf, NotSent, type GatewayDeps, type Message, type Send } from "../../src/inbox/gateway.ts";
import { handleApproval, handlePasskeys, type PageDeps } from "../../src/inbox/approval-page.ts";
import { takeReply } from "../../src/inbox/replies.ts";
import { createNeonEventKeys } from "../../src/intake/event-keys.ts";
import { createNeonIntakeLog } from "../../src/intake/log.ts";
import { runLadder, type LadderDeps } from "../../src/process/ladder.ts";
import type { Step } from "../../src/process/udhaar-close.ts";
import { ladderFor } from "../../src/inbox/people-wire.ts";
import { dutyRun } from "../../src/role/gate.ts";
import { ASK, CS, NADIA, policyWorld, SANA, SB, T } from "../policy/world.ts";
import { device } from "./authenticator.ts";

const SITE = { origin: "https://ledgerdesk.example", name: "Ledger Desk" };
async function peopleWorld() {
  const w = await policyWorld(), now = () => new Date(w.clock.t).toISOString();
  const sent: { channel: string; to: string; text: string }[] = [], faults: Partial<Record<"whatsapp" | "email", "refused" | "lost">> = {};
  const send = (channel: "whatsapp" | "email"): Send => async (to, m) => {
    if (faults[channel] === "refused") throw new NotSent("the 24-hour window is closed");
    sent.push({ channel, to: `${to.org}/${to.userId}`, text: m.text });
    if (faults[channel] === "lost") throw new Error("timed out");
    return { id: `${channel}-${sent.length}` };
  };
  const g: GatewayDeps = { db: w.db, run: dutyRun(w.d.gate, { orgId: SB, dutyId: "watch-bills", caseId: w.task.id }), now, channels: { whatsapp: send("whatsapp"), email: send("email") }, outside: ["Metro Flour", "Asif"], privateWords: ["Haroon"], inboxUrl: `${SITE.origin}/inbox`, approvalUrl: (t) => `${SITE.origin}/approval/${t}` };
  const m = (o: Partial<Message> = {}): Message => ({ intent: "INFORM", userId: "u-nadia", key: "k1", text: "The payment run needs a look", taskId: w.task.id, revision: w.task.currentRevision, ...o });
  const told: string[] = [], page: PageDeps = { db: w.db, policy: w.d, site: SITE, now, told: async (_w, text) => { told.push(text); } };
  const get = (path: string, who: typeof NADIA | undefined = NADIA) => handleApproval(new Request(`${SITE.origin}${path}`), page, who);
  const post = (path: string, body: unknown, who: typeof NADIA | undefined = NADIA, origin = SITE.origin) => (path === "/passkeys" ? handlePasskeys : handleApproval)(new Request(`${SITE.origin}${path}`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) }), page, who);
  const reply = (text: string, messageId: string, o: { org?: string; userId?: string } = {}) => takeReply({ db: w.db, keys: createNeonEventKeys(w.db), log: createNeonIntakeLog(w.db), now }, { org: o.org ?? SB, userId: o.userId ?? "u-nadia", channel: "whatsapp", messageId, text, at: now() });
  const contacts = (change: (c: ContactContract) => void) => { const c = structuredClone(contactFiles().find((x) => x.org === SB)!); change(c); return saveContacts((t, v) => w.db.raw.query(t, v as unknown[] as any[]) as never, c, now()); };
  const token = async () => { const r = await contactPerson(g, m({ intent: "AUTHORIZE", key: "ask" })); expect(r.status).toBe("sent"); return sent.at(-1)!.text.split("/approval/")[1]!; };
  return { ...w, g, m, sent, faults, told, page, get, post, reply, contacts, token, now };
}

describe("the contact contract", () => {
  const [cs, sb] = contactFiles() as [ContactContract, ContactContract];
  it("both bakeries' files hold, and name no number or address", () => {
    expect([cs.org, sb.org]).toEqual([CS, SB]);
    expect(JSON.stringify([cs, sb])).not.toMatch(/@|\+?\d{10,}/);
  });
  it.each<[string, (c: any) => void]>([
    ["no company", (c) => { delete c.org; }], ["no consent", (c) => { delete c.people[0].consent; }], ["no consent date", (c) => { delete c.people[0].consent.at; }],
    ["AUTHORIZE with no proof named", (c) => { c.people[0].approves = []; }], ["a chat as a proof", (c) => { c.people[0].approves[0].proof = "whatsapp-reply"; }],
    ["a larger amount for less proof", (c) => { c.people[0].approves.reverse(); }], ["a ladder with someone who can't approve", (c) => { c.ladder.push("u-imran"); }],
  ])("refuses %s", (_n, change) => { const c = structuredClone(sb); change(c); expect(ContactContract.safeParse(c).success).toBe(false); });
  it("each amount has its proof, and a company that said nothing has none", () => {
    expect(proofFor(sb, "u-nadia", 84_000)).toEqual({ ok: true, proof: "signed-in" });
    expect(proofFor(sb, "u-nadia", 100_001)).toEqual({ ok: true, proof: "passkey" });
    for (const [c, u, n] of [[sb, "u-nadia", 500_001], [sb, "u-imran", 1], [sb, "u-other", 1], [undefined, "u-nadia", 1]] as const) expect(proofFor(c, u, n).ok).toBe(false);
  });
});

describe("a message out", () => {
  it("a chat holds a notice and never the figures; it is written down, and sent once", async () => {
    const w = await peopleWorld(), text = "Metro Flour's 84,000 leaves too little for payroll";
    expect(await contactPerson(w.g, w.m({ text }))).toMatchObject({ status: "sent", channel: "whatsapp" });
    expect(w.sent[0]!.text).not.toMatch(/Metro|84|payroll/);
    expect(w.sent[0]!.text).toContain("AI worker");
    expect(await contactPerson(w.g, w.m({ text }))).toMatchObject({ status: "already" });
    expect(w.sent).toHaveLength(1);
    expect(await messagesOf(w.db, SB)).toMatchObject([{ status: "sent", dataClass: "amount", taskId: w.task.id, text }]);
    const acts = await w.db.raw.query<{ n: number }>(`SELECT count(*)::int AS n FROM activity_records WHERE action = 'contact-person'`);
    expect(acts.rows[0]!.n).toBe(1);
  });
  it("tries the next channel when one refuses, and never again when nobody knows", async () => {
    const w = await peopleWorld();
    w.faults.whatsapp = "refused";
    expect(await contactPerson(w.g, w.m())).toMatchObject({ status: "sent", channel: "email" });
    expect((await messagesOf(w.db, SB))[0]!.tried.map((t) => t.channel)).toEqual(["whatsapp", "email"]);
    w.faults.whatsapp = "lost";
    expect(await contactPerson(w.g, w.m({ key: "k2" }))).toMatchObject({ status: "unknown" });
    w.faults.whatsapp = undefined;
    expect(await contactPerson(w.g, w.m({ key: "k2" }))).toMatchObject({ status: "unknown" });
    expect(w.sent).toHaveLength(2);
  });
  it("reaches nobody outside the list, nobody who said stop, and nothing private leaves", async () => {
    const w = await peopleWorld();
    for (const m of [w.m({ userId: "u-bilal" }), w.m({ userId: "u-sana" }), w.m({ userId: "u-imran", intent: "AUTHORIZE" }), w.m({ text: "Nadia sees Dr. Haroon at four" }), w.m({ text: "The IBAN is new" }), w.m({ revision: 1 })])
      expect(await contactPerson(w.g, m)).toMatchObject({ status: "refused" });
    for (const c of ["whatsapp", "email"] as const) await setOptOut(w.db, SB, "u-nadia", c, true, "test", w.now());
    expect(await contactPerson(w.g, w.m())).toMatchObject({ status: "refused", reason: expect.stringContaining("said stop") });
    expect(w.sent).toEqual([]);
  });
  it("waits for the end of quiet hours, and stops at the day's most", async () => {
    const w = await peopleWorld();
    w.clock.t = Date.parse(T("23:30"));
    expect(await contactPerson(w.g, w.m())).toMatchObject({ status: "waits", until: new Date(T("07:00", "2027-03-04")).toISOString() });
    expect(await contactPerson(w.g, w.m({ key: "now", cantWait: true }))).toMatchObject({ status: "sent" });
    w.clock.t = Date.parse(T("10:00", "2027-03-04"));
    for (let i = 0; i < 5; i++) expect(await contactPerson(w.g, w.m({ key: `n${i}` }))).toMatchObject({ status: "sent" });
    expect(await contactPerson(w.g, w.m({ key: "n6", cantWait: true }))).toMatchObject({ status: "waits", reason: expect.stringContaining("the most") });
  });
  it("reads what a text holds by code", () => {
    const d = { outside: ["Metro Flour"], privateWords: ["Haroon"] };
    expect([classOf("Please look at the run", d), classOf("Metro Flour wrote", d), classOf("Rs 500 more", d), classOf("Haroon at four", d), classOf("KEY_SUNRISE_BAKERY__ACTIONS", d)]).toEqual(["notice", "task-summary", "amount", undefined, undefined]);
  });
});

describe("a reply", () => {
  it("answers a question, once, and is an event in the log", async () => {
    const w = await peopleWorld();
    await contactPerson(w.g, w.m({ intent: "COLLECT", key: "q", text: "Which of the two notes is right?" }));
    expect([await w.reply("the second", "wa-1"), await w.reply("the second", "wa-1")]).toEqual(["answered", "duplicate"]);
    expect((await messagesOf(w.db, SB))[0]).toMatchObject({ answer: "the second" });
    expect((await createNeonIntakeLog(w.db).rows(SB)).map((r) => [r.source, r.decision])).toEqual([["whatsapp", "new"], ["whatsapp", "duplicate"]]);
  });
  it("a yes in a chat approves nothing", async () => {
    const w = await peopleWorld();
    await w.token();
    for (const [i, t] of ["yes, approved", "haan", "👍", "ok kar do"].entries()) expect(await w.reply(t, `wa-${i}`)).toBe("not-an-approval");
    const [a] = await w.shown();
    expect(await w.authorize(w.d, w.request(a!))).toMatchObject({ ok: false, reason: "you haven't approved this" });
    expect(await w.receipts()).toEqual([]);
  });
  it("stop is honoured at once, and another company's question isn't answered", async () => {
    const w = await peopleWorld();
    await contactPerson(w.g, w.m({ intent: "COLLECT", key: "q", text: "Which note is right?" }));
    expect(await w.reply("the Sunrise one", "wa-9", { org: CS, userId: "u-sana" })).toBe("other");
    expect((await messagesOf(w.db, SB))[0]!.answer).toBeNull();
    expect(await w.reply("STOP", "wa-2")).toBe("stopped");
    w.faults.email = "refused";
    expect(await contactPerson(w.g, w.m({ key: "k3" }))).toMatchObject({ status: "failed" });
  });
});

describe("the approval page", () => {
  it("shows the exact action and approves it once, with signed proof", async () => {
    const w = await peopleWorld(), t = await w.token(), shown = await w.shown();
    const r = await w.get(`/approval/${t}`), text = await r.text();
    expect(r.status).toBe(200);
    for (const a of shown) expect(text).toContain(a.hash);
    expect(r.headers.get("content-security-policy")).toContain("default-src 'none'");
    const go = () => w.post(`/approval/${t}`, { option: ASK, hashes: shown.map((a) => a.hash) });
    expect(await (await go()).json()).toMatchObject({ ok: true });
    expect((await go()).status).toBe(410);
    expect(await w.receipts()).toHaveLength(2);
    const e = (await w.db.raw.query<{ claims: any; signature: string }>(`SELECT claims, signature FROM approval_evidence ORDER BY seq`)).rows.map((x) => Evidence.parse(x));
    expect(e.map((x) => x.claims)).toMatchObject(shown.map((a) => ({ person: "u-nadia", proof: "signed-in", revision: 2, action: a.action, actionHash: a.hash })));
    expect((await linkOf(w.db, SB, t))!.usedAt).not.toBeNull();
  });
  it("is for one person of one company, from our own page, for a while", async () => {
    const w = await peopleWorld(), t = await w.token(), body = { option: ASK, hashes: (await w.shown()).map((a) => a.hash) };
    expect((await w.get(`/approval/${t}`, undefined as never)).status).toBe(200); // the default viewer is Nadia
    expect((await handleApproval(new Request(`${SITE.origin}/approval/${t}`), w.page, undefined)).status).toBe(401);
    for (const who of [{ ...NADIA, userId: "u-imran" }, SANA]) expect((await w.post(`/approval/${t}`, body, who as never)).status).toBe(404);
    expect((await w.post(`/approval/${t}`, body, NADIA, "https://evil.example")).status).toBe(403);
    w.later(61);
    expect((await w.post(`/approval/${t}`, body)).status).toBe(410);
    expect(await w.receipts()).toEqual([]);
  });
  it("a new revision makes the link and the approval worth nothing", async () => {
    const w = await peopleWorld(), t = await makeLink(w.db, SB, { userId: "u-nadia", taskId: w.task.id, revision: 1, at: w.now(), minutes: 60 });
    expect((await w.get(`/approval/${t}`)).status).toBe(409);
  });
  it("a larger amount needs a passkey that is a day old, over exactly this screen", async () => {
    const w = await peopleWorld();
    await w.contacts((c) => { c.people[0]!.approves[0]!.up_to_pkr = 1000; });
    const hashes = (await w.shown()).map((a) => a.hash), body = { option: ASK, hashes };
    expect(await w.yes()).toMatchObject({ ok: false, reason: expect.stringContaining("passkey") });
    const added = async () => { const x = device(SITE.origin); expect(await (await w.post("/passkeys", { passkey: x.create((await (await w.post("/passkeys", {})).json()) as { challenge: string }) })).json()).toMatchObject({ ok: true }); return x; };
    await added();
    expect(w.told).toHaveLength(1);
    const t = await w.token();
    expect((await w.post(`/approval/${t}`, body)).status).toBe(403);
    expect((await w.post(`/approval/${t}/challenge`, body)).status).toBe(409); // added a moment ago, perhaps on a borrowed phone
    w.later(-3 * 24 * 60);
    const key = await added();
    w.later(3 * 24 * 60);
    const ask = async (b = body) => (await w.post(`/approval/${t}/challenge`, b)).json() as Promise<{ challenge: string }>;
    // Signed for one screen, sent with another; a device that didn't check the finger; somebody else's device.
    expect((await w.post(`/approval/${t}`, { ...body, passkey: key.get(await ask({ ...body, hashes: [hashes[0]!] })) })).status).toBe(403);
    expect((await w.post(`/approval/${t}`, { ...body, passkey: device(SITE.origin).get(await ask()) })).status).toBe(403);
    expect((await w.post(`/approval/${t}`, { ...body, passkey: device("https://evil.example").get(await ask()) })).status).toBe(403);
    expect(await w.receipts()).toEqual([]);
    const answer = key.get(await ask());
    const r = await (await w.post(`/approval/${t}`, { ...body, passkey: answer })).json() as { ok: boolean; say: string };
    expect(r.say).toContain("Done");
    expect(r).toMatchObject({ ok: true });
    expect((await w.db.raw.query<{ p: string }>(`SELECT DISTINCT claims->>'proof' AS p FROM approval_evidence`)).rows).toEqual([{ p: "passkey" }]);
  });
});

describe("the proof is checked when it acts, not only when it is given", () => {
  const cases: [string, (w: Awaited<ReturnType<typeof peopleWorld>>) => Promise<unknown>, RegExp][] = [
    ["no proof", (w) => w.db.raw.query(`DELETE FROM approval_evidence`), /no proof/],
    ["a proof signed with another key", async (w) => { const s = signer("another-key-that-is-long-enough-000001"); for (const r of (await w.db.raw.query<{ claims: any; approval_id: string }>(`SELECT * FROM approval_evidence`)).rows) await w.db.raw.query(`UPDATE approval_evidence SET signature = $2 WHERE approval_id = $1`, [r.approval_id, await s.sign(r.claims)]); }, /isn't one I signed/],
    ["a proof whose amount was edited", (w) => w.db.raw.query(`UPDATE approval_evidence SET claims = jsonb_set(claims, '{proof}', '"passkey"')`), /isn't one I signed/],
    ["a company that no longer lets her approve", (w) => w.contacts((c) => { c.people[0]!.approves = [{ up_to_pkr: 1000, proof: "signed-in" }]; }), /more than Nadia may approve/],
  ];
  it.each(cases)("%s", async (_n, harm, why) => {
    const w = await peopleWorld(), [send] = await w.approvedOnly();
    await harm(w);
    expect(await w.authorize(w.d, w.request(send!))).toMatchObject({ ok: false, status: "denied", reason: expect.stringMatching(why) });
    expect(w.calls.perform).toBe(0);
  });
});

describe("the ladder", () => {
  const fake = (events: (string | undefined)[] = []) => { const seen: string[] = []; const step: Step = { do: async (n, f) => { seen.push(n); return f(); }, waitForEvent: async (n) => { seen.push(n); const e = events.shift(); if (!e) throw new Error("timed out"); return { payload: e as never }; } }; return { step, seen }; };
  const P = (w: { task: { id: string } }) => ({ companyId: SB, duty: "watch-bills", taskId: w.task.id, revision: 2, text: "Please decide" });
  it("asks, reminds once, then stops the work and says so: silence is never a yes", async () => {
    const w = await peopleWorld(), p = P(w), f = fake();
    const d: LadderDeps = { ...ladderFor({ db: w.db, baseUrl: SITE.origin, company: () => "Sunrise Bakery", now: w.now }, p), ask: (m) => contactPerson(w.g, m) };
    expect(await runLadder(f.step, d, p)).toBe("stopped");
    expect((await messagesOf(w.db, SB)).map((m) => m.intent)).toEqual(["AUTHORIZE", "ESCALATE"]);
    expect((await w.records.inbox(SB)).filter((e) => e.kind === "warning")).toHaveLength(1);
    expect(await w.receipts()).toEqual([]);
  });
  it("ends when she decided or the facts changed, whatever woke it", async () => {
    const w = await peopleWorld(), p = P(w);
    const base = ladderFor({ db: w.db, baseUrl: SITE.origin, company: () => "Sunrise Bakery", now: w.now }, p);
    const d: LadderDeps = { ...base, ask: async (m) => { const r = await contactPerson(w.g, m); await w.yes(); return r; } };
    expect(await runLadder(fake(["yes"]).step, d, p)).toBe("decided");
    expect(await runLadder(fake().step, { ...base, ask: d.ask }, { ...p, revision: 1 })).toBe("changed");
  });
});
