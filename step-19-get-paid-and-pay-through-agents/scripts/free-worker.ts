// Step 19 on free accounts: the worker deployed as bricks-step-19-free, with its sources Worker, its own Neon branch
// (bricks-step-19), queue and secrets. Made-up data only. I run it; every value it needs is read on my computer, from this
// step's .env, and none is ever shown.
//   npm run free:database             the empty database bricks_step_19: the migrations, one bakery, her duties, the model's route
//   npm run free:database -- --fresh  the same, after emptying bricks_step_19 (for a second trial)
//   npm run free:partner              makes the stand-in partner's key, puts its public half into partners/, and deploys the
//                                     stand-in (step 17, simulation). Before the deploy of the free worker, which has to know that key
//   npm run free:close                deploys the close worker beside it (step 16), as a Worker of its own
//   npm run free:secrets              after both deploys: the secrets of both Workers
//   npm run free:check                one real morning: a bill, the same mail twice, a change at the bank, then the stop, timed
// It works only in the database bricks_step_19, and never on Part II's branch ambient-step-04. This step's .env needs
// DATABASE_URL, CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_WORKERS_AI_TOKEN. With CLOUDFLARE_GATEWAY_ID and CLOUDFLARE_GATEWAY_TOKEN
// too, Groq is asked first, as in Part II.
import { spawnSync } from "node:child_process";
import { createECDH, createHmac } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { neonTenantDb } from "../src/records/db/neon.ts";
import type { Query } from "../src/records/db/types.ts";
import { confirm, requestChange } from "../src/duties/duties.ts";
import { COMMERCE_DUTIES, NADIA, NADIA_DUTIES, PARTNER_DUTY } from "../src/duties/nadia.ts";
import { createNeonDutyStore, type DutyStore } from "../src/duties/store.ts";
import { keyName } from "../src/identity/keys.ts";
import { samplePrincipals, savePrincipal, switchEveryoneOff } from "../src/identity/principals.ts";
import { createNeonOutboundLog, type OutboundRow } from "../src/models/outbound-log.ts";
import { COMMERCE } from "../src/commerce/company-file.ts";
import { CLOSE as CLOSE_DUTY } from "../src/commerce/invoices.ts";
import { providerClient } from "../src/commerce/provider.ts";
import { compare } from "../src/commerce/reconcile.ts";
import { eventsTx } from "../src/commerce/store.ts";
import { PARTNERS, partnerOf } from "../src/partners/company-file.ts";
import { createNeonRecords, type Records } from "../src/records/ssor/business.ts";
import { createNeonExchanges } from "../src/records/ssor/partners.ts";
import { createNeonHandoffs, saveCompanyWorker } from "../src/records/ssor/handoffs.ts";

const ROOT = new URL("..", import.meta.url), CWD = fileURLToPath(ROOT);
const SHOP = "sunrise-bakery", DATABASE = "bricks_step_19", WORKER = "bricks-step-19-free", SOURCES = "bricks-step-19-sources", CLOSE = "bricks-step-19-free-close", PARTNER = "bricks-step-19-partner", PARTNER_ID = "metro-flour", PROVIDER = "bricks-step-19-provider";
/** The compute of Part II's Neon branch ambient-step-04 (an address, not a secret). Nothing here may touch it. */
const PART_II_HOST = "ep-lucky-mode-bicnrwdg";
const REPORT = new URL("evals/reports/free-worker.json", ROOT);

/** A reason of our own, safe to print. Any other error is named only by its kind, since its text could hold an address. */
class Stop extends Error {}
const fail = (m: string): never => { throw new Stop(m); };

/** The trial's own database, from a connection to any database on the branch bricks-step-19. The reason never repeats the address. */
export function trialDatabase(address: string | undefined): { ok: true; url: string } | { ok: false; why: string } {
  const no = (why: string) => ({ ok: false as const, why: `DATABASE_URL in this step's .env ${why}` });
  if (!address) return no("is missing");
  let u: URL;
  try { u = new URL(address); } catch { return no("isn't a connection string"); }
  if (!u.hostname.endsWith(".neon.tech")) return no("isn't a Neon address");
  if (u.hostname.startsWith(`${PART_II_HOST}.`) || u.hostname.startsWith(`${PART_II_HOST}-pooler.`)) return no("is on Part II's branch ambient-step-04, which stays as it is: copy the one of the branch bricks-step-19");
  if (!u.password || u.password.includes("*")) return no("has no password in it: press Show password in Neon before copying");
  u.pathname = `/${DATABASE}`;
  return { ok: true, url: u.toString() };
}

/** The trial's own random-looking values, the same every time on this computer, so no file has to keep them. */
export const derive = (database: string, label: string) => createHmac("sha256", new URL(database).password).update(`step-19-free/${label}`).digest("hex");

/** A signing key of the trial's own, made from the same value, so no file ever holds its private half. */
export function signingKey(database: string, label: string) {
  const e = createECDH("prime256v1");
  e.setPrivateKey(Buffer.from(derive(database, `${label}-card`), "hex"));
  const p = e.getPublicKey(), text = (b: Buffer) => b.toString("base64url"), kid = `${label}-${derive(database, `${label}-kid`).slice(0, 8)}`;
  const jwk = { kty: "EC" as const, crv: "P-256" as const, x: text(p.subarray(1, 33)), y: text(p.subarray(33, 65)) };
  return { own: { kid, jwk: { ...jwk, d: text(Buffer.from(derive(database, `${label}-card`), "hex")) } }, pub: { kid, jwk } };
}

const providerKey = (database: string) => `sk_test_${derive(database, "provider")}`;

export type ModelKeys = { accountId: string; workersAiToken: string; gateway?: { id: string; token: string } };
/** Every secret of the two Workers. The doors the trial doesn't use get a value nobody holds, which keeps them shut. */
export function trialSecrets(database: string, k: ModelKeys, url: string): { worker: Record<string, string>; sources: Record<string, string>; close: Record<string, string>; partner: Record<string, string>; provider: Record<string, string> } {
  const own = (label: string) => derive(database, label), money = COMMERCE.get(SHOP)!;
  return {
    sources: { SOURCES_TOKENS: JSON.stringify({ [own("sources-token")]: SHOP }), EVENTS_SIGNING_KEY: own("events") },
    close: { DATABASE_URL: database }, // it holds no key of a source, a supplier or a model
    partner: { PARTNER_CARD_KEY: JSON.stringify(signingKey(database, PARTNER_ID).own), CUSTOMER_KEYS: JSON.stringify([own("partner-out")]), CONTROL_TOKEN: own("partner-control") },
    // Step 19, test mode: the provider's stand-in knows one account, and where its signed events go.
    provider: { ACCOUNTS: JSON.stringify({ [money.provider.account]: { key: providerKey(database), hook: own("provider-hook"), url: `${url}/hooks/pay/${SHOP}` } }), CONTROL_TOKEN: own("provider-control") },
    worker: {
      [keyName(SHOP, "provider")]: providerKey(database), [keyName(SHOP, "provider-hook")]: own("provider-hook"), [keyName(SHOP, money.earns.buyer!.key as "buyer-")]: own("buyer"),
      AGENT_CARD_KEY: JSON.stringify(signingKey(database, "ledger-desk").own), [keyName(SHOP, `partner-${PARTNER_ID}`)]: own("partner-out"), [keyName(SHOP, `partner-in-${PARTNER_ID}`)]: own("partner-in"),
      DATABASE_URL: database, EVENTS_SIGNING_KEY: own("events"),
      CLOUDFLARE_ACCOUNT_ID: k.accountId,
      [keyName(SHOP, "sources")]: own("sources-token"), [keyName(SHOP, "workers-ai")]: k.workersAiToken,
      ...(k.gateway ? { CLOUDFLARE_GATEWAY_ID: k.gateway.id, [keyName(SHOP, "ai-gateway")]: k.gateway.token } : {}),
      BETTER_AUTH_SECRET: own("auth"), APPROVAL_LINK_SECRET: own("links"), MCP_SEAL_KEY: own("seal"),
      WALLET_WEBHOOK_SECRET: own("wallet"), WHATSAPP_APP_SECRET: own("whatsapp"), WHATSAPP_VERIFY_TOKEN: own("whatsapp-verify"),
    },
  };
}

/** What scripts/providers.ts is asked to write, as RUN-IT.md says: only that script may set a provider or a route. */
const WORKERS_AI = "workers-ai:@cf/openai/gpt-oss-120b", BOTH = `groq-gateway:openai/gpt-oss-120b,${WORKERS_AI}`;
export const providerCommands = (gateway: boolean) => [["--seed", "--yes"], ...["classify-events", "watch-bills"].map((duty) => ["--company", SHOP, "--route", duty, "--to", gateway ? BOTH : WORKERS_AI, "--yes"])];

/** The two made-up bakeries' workers, as step 10's seed writes them, and Nadia's duties. Only her bakery is served (TENANT_CLOCKS). */
export async function seedTrial(q: Query, duties: DutyStore, records: Records): Promise<void> {
  const others = (await q(`SELECT (SELECT count(*) FROM organization)::int + (SELECT count(*) FROM "user")::int + (SELECT count(*) FROM worker_principals WHERE org_id <> ALL($1))::int AS n`, [samplePrincipals().map((p) => p.orgId)])).rows[0].n;
  if (Number(others)) throw new Error("this database already holds another company or a person");
  for (const p of samplePrincipals()) await savePrincipal(q, p);
  await saveCompanyWorker(q, SHOP, "close-worker", "on"); // its one duty: scripts/free-close.ts
  for (const d of NADIA_DUTIES) {
    if (await duties.get(SHOP, d.change.duty_id!)) continue;
    const r = await requestChange(duties, NADIA, d.change, d.words);
    if (!r.ok) throw new Error(r.reason);
    if (d.activateNow) await confirm(duties, NADIA, r.dutyId, r.version, "haan");
  }
  for (const d of [PARTNER_DUTY, ...COMMERCE_DUTIES]) { // steps 17 and 19: it answers a supplier's agent, and the three duties about money
    if (await duties.get(SHOP, d.change.duty_id!)) continue;
    const r = await requestChange(duties, NADIA, d.change, d.words);
    if (!r.ok) throw new Error(r.reason);
    await confirm(duties, NADIA, r.dutyId, r.version, "haan");
  }
  // A made-up accountant accepted January's close, so Ledger Desk has one close to ask its price for. Simulation.
  const id = "close-2027-01", at = "2027-02-10T11:00:00+05:00";
  if (await records.task(SHOP, id)) return;
  await records.startTask(SHOP, `close/${id}`, { id, duty: CLOSE_DUTY, title: "The close of 2027-01" }, { reason: "ready", options: [], rejected: [], flags: [], notify: false });
  await records.openReview(SHOP, "u-imran", id, 1, at);
  await records.decideReview(SHOP, "u-imran", id, 1, "right", at);
  await records.closeTask(SHOP, id);
}

/** One line for a model request. A provider's own error text is cut short and never carries a long value. */
export const requestLine = (r: OutboundRow) => `${r.duty}: ${r.provider} ${r.modelId}, ${r.status}, ${r.tokensIn} in and ${r.tokensOut} out${r.finishedAt ? `, ${((Date.parse(r.finishedAt) - Date.parse(r.sentAt)) / 1000).toFixed(1)} s` : ""}${r.error ? ` (${r.error.replace(/[A-Za-z0-9_-]{24,}/g, "...").slice(0, 160)})` : ""}`;

// ---------- the three commands ----------
const ownEnv = () => { const f = new URL(".env", ROOT); return existsSync(f) ? parseEnv(readFileSync(f, "utf8")) : fail("stopped: there is no .env in this step's folder"); };
function database(): string {
  const d = trialDatabase(ownEnv().DATABASE_URL);
  return d.ok ? d.url : fail(`stopped: ${d.why}. Nothing was changed.`);
}
function modelKeys(): ModelKeys {
  const e = ownEnv();
  const need = (n: string) => e[n] || fail(`stopped: ${n} is missing from this step's .env. Nothing was set.`);
  const id = e.CLOUDFLARE_GATEWAY_ID, token = e.CLOUDFLARE_GATEWAY_TOKEN;
  if (!id !== !token) fail("stopped: give both CLOUDFLARE_GATEWAY_ID and CLOUDFLARE_GATEWAY_TOKEN, or neither. Nothing was set.");
  return { accountId: need("CLOUDFLARE_ACCOUNT_ID"), workersAiToken: need("CLOUDFLARE_WORKERS_AI_TOKEN"), ...(id && token ? { gateway: { id, token } } : {}) };
}
/** The part of a mode of cloudflare.config.ts that the trial reads. */
export type ModeConfig = { name: string; env: Record<string, unknown> };
export async function modeConfig(mode?: string): Promise<ModeConfig> {
  // By address, not by name: the config's types bring the Workers runtime's globals, which clash with Node's in this script.
  const { default: config } = await import(new URL("../cloudflare.config.ts", import.meta.url).href);
  const { worker } = (await config({ mode })) as { worker: ModeConfig };
  return worker;
}
/** Every plain-text value of a mode, by name. */
export const textsOf = (c: ModeConfig): Record<string, string> => Object.fromEntries(Object.entries(c.env).flatMap(([k, v]) => { const b = v as { type?: string; value?: unknown }; return b.type === "text" ? [[k, String(b.value)]] : []; }));
/** The addresses in the trial's own config. */
export function trialConfig(config: ModeConfig): { url: string; sources: string; day: string } {
  const texts = textsOf(config), of = (key: string) => texts[key] ?? "";
  const c = { url: of("BETTER_AUTH_URL"), sources: of("SOURCES_URL"), day: of("MADE_UP_DAY") };
  if (config.name !== WORKER || !c.url.startsWith(`https://${WORKER}.`) || !c.sources.startsWith(`https://${SOURCES}.`)) throw new Stop(`stopped: this mode of cloudflare.config.ts isn't the one for ${WORKER}`);
  return c;
}
function putSecrets(worker: string, values: Record<string, string>, quiet = false) {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL("node_modules/wrangler/bin/wrangler.js", ROOT)), "secret", "bulk", "--name", worker], { cwd: CWD, input: JSON.stringify(values), stdio: ["pipe", quiet ? "ignore" : "inherit", "inherit"] });
  if (r.status !== 0) fail(`the secrets of ${worker} were not set. Is that Worker deployed?`);
}

async function setUp() {
  const gateway = !!modelKeys().gateway, url = database(), db = neonTenantDb(url);
  const q: Query = (t, v) => db.pool.query(t, v as unknown[]) as never;
  try {
    if ((await q(`SELECT current_database() AS d`)).rows[0].d !== DATABASE) fail("stopped: this isn't the trial's database");
    if (process.argv.includes("--fresh")) {
      await q(`DROP SCHEMA public CASCADE`);
      await q(`CREATE SCHEMA public`);
      await q(`GRANT USAGE ON SCHEMA public TO PUBLIC`); // as a new database has it
      console.log(`${DATABASE} was emptied.`);
    }
    const run = (script: string, args: string[] = [], node: string[] = []) => {
      const r = spawnSync(process.execPath, [...node, "--experimental-strip-types", "--no-warnings", script, ...args], { cwd: CWD, stdio: "inherit", env: { ...process.env, DATABASE_URL: url } });
      if (r.status !== 0) fail(`stopped at ${script}`);
    };
    run("scripts/migrate.ts");
    await seedTrial(q, createNeonDutyStore(db), createNeonRecords(db));
    run("scripts/free-close.ts", [], ["--conditions=close-worker"]);
    for (const args of providerCommands(gateway)) run("scripts/providers.ts", args);
    console.log(`\nReady: ${DATABASE} has ${SHOP}, her duties, and the model's route.`);
  } finally { await db.end(); }
}

async function secrets() {
  const { url } = trialConfig(await modeConfig("free")), address = database(), s = trialSecrets(address, modelKeys(), url);
  if (!pinned(address)) fail("stopped: the partner file doesn't know the stand-in's key yet. First npm run free:partner, then npx cf deploy --mode free, then this again.");
  putSecrets(SOURCES, s.sources);
  putSecrets(CLOSE, s.close);
  putSecrets(PARTNER, s.partner);
  putSecrets(PROVIDER, s.provider);
  putSecrets(WORKER, s.worker);
  console.log(`\nDone: ${SOURCES} has ${Object.keys(s.sources).length} secrets, ${WORKER} has ${Object.keys(s.worker).length}.`);
}

/** Does the bakery's partner file, as this step's code has it, name the stand-in's key? */
const pinned = (address: string) => partnerOf(PARTNERS, SHOP, PARTNER_ID)?.card.signed_by.some((k) => k.jwk.x === signingKey(address, PARTNER_ID).pub.jwk.x) ?? false;
const cf = (args: string[], env: Record<string, string> = {}) => spawnSync(process.execPath, [fileURLToPath(new URL("node_modules/cf/bin/cf", ROOT)), ...args], { cwd: CWD, stdio: "inherit", env: { ...process.env, ...env } }).status === 0;
function partner() {
  const address = database();
  if (!pinned(address)) {
    const file = join(mkdtempSync(join(tmpdir(), "partner-")), "public.json");
    writeFileSync(file, JSON.stringify(signingKey(address, PARTNER_ID).pub)); // the public half only
    for (const args of [["scripts/partner-keys.ts", "pin", SHOP, PARTNER_ID, file], ["scripts/build-equipment.ts"]])
      if (spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", ...args], { cwd: CWD, stdio: "inherit" }).status !== 0) fail(`stopped at ${args[0]}`);
  }
  if (!cf(["deploy", "--mode", "partner", ...process.argv.slice(3)])) fail(`${PARTNER} was not deployed`);
}
/** The close worker's own file, which holds its job alone: the build condition picks it, and every shell can run this. */
function close() {
  if (!cf(["deploy", "--mode", "free-close", ...process.argv.slice(3)], { WRANGLER_BUILD_CONDITIONS: "close-worker,workerd,worker,browser" })) fail(`${CLOSE} was not deployed`);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function check() {
  const { url, sources, day } = trialConfig(await modeConfig("free"));
  const address = database(), db = neonTenantDb(address), records = createNeonRecords(db), log = createNeonOutboundLog(db);
  const token = derive(address, "sources-token"), began = new Date().toISOString();
  const results: { ok: boolean; what: string }[] = [];
  const say = (ok: boolean, what: string) => { results.push({ ok, what }); console.log(`${ok ? "PASS" : "FAIL"} ${what}`); return ok; };
  const done = async () => (await log.list(SHOP)).filter((r) => r.status !== "sent");
  const version = async () => /Version ([^.]+)\./.exec(await (await fetch(`${url}/status`)).text())?.[1];
  /** Puts the worker's clock at a time of the made-up day, and waits until the version that has it answers. */
  let ahead = 0; // how far the made-up day is from today
  const clock = async (time: string) => {
    const before = await version(), real = new Date().toISOString(), shown = `${day}T${time}:00+05:00`, at = { MADE_UP_CLOCK: JSON.stringify({ real, shown }) };
    ahead = Date.parse(shown) - Date.parse(real);
    putSecrets(PROVIDER, { AHEAD_MS: String(ahead) }, true);
    putSecrets(CLOSE, at, true);
    putSecrets(WORKER, at, true);
    for (let i = 0; i < 30 && (await version()) === before; i++) await sleep(1000);
    await sleep(5000); // the queue's own copy of the Worker changes a moment later
    console.log(`     the worker's clock is at ${time} on ${day}`);
  };
  const send = async (from: string, to: string) => {
    const r = await fetch(`${sources.replace(/\/mcp$/, "/replay")}?${new URLSearchParams({ from: `${day}T${from}:00+05:00`, to: `${day}T${to}:00+05:00` })}`, { method: "POST", headers: { authorization: `Bearer ${token}` } });
    if (r.status !== 200) fail(`the sources Worker didn't put the mail on the queue (${r.status}). Were the secrets set and the queue made?`);
    return ((await r.json()) as { sent: number }).sent;
  };
  /** Asks the database every second until something is there, for at most `seconds`. */
  const until = async <T>(seconds: number, look: () => Promise<T | undefined>): Promise<{ value?: T; seconds: number }> => {
    const t = Date.now();
    for (;;) {
      const value = await look();
      if (value !== undefined || Date.now() - t > seconds * 1000) return { value, seconds: (Date.now() - t) / 1000 };
      await sleep(1000);
    }
  };
  /** Every trial stays on record, also one that failed. */
  const save = async (stopSeconds?: number) => {
    const old = existsSync(REPORT) ? (JSON.parse(readFileSync(REPORT, "utf8")) as unknown[]) : [], open = await records.openTasks(SHOP);
    const requests = (await done()).map((r) => ({ duty: r.duty, provider: r.provider, model: r.modelId, status: r.status, tokensIn: r.tokensIn, tokensOut: r.tokensOut }));
    const revisions = open.length ? (await records.revisions(SHOP, open[0].id)).map((r) => ({ revision: r.revision, options: r.options })) : [];
    writeFileSync(REPORT, `${JSON.stringify([...old, { began, ended: new Date().toISOString(), worker: WORKER, plan: "free accounts on Cloudflare and Neon", results, ...(stopSeconds === undefined ? {} : { stopSeconds: Number(stopSeconds.toFixed(1)) }), requests, revisions }], null, 2)}\n`);
  };
  const task = (revision: number) => async () => (await records.openTasks(SHOP)).find((t) => t.currentRevision >= revision);
  try {
    const status = await fetch(`${url}/status`);
    say(status.status === 200 && (await status.text()).includes("Database: working"), `the Worker and its database answer (${status.status})`);
    const shut = [await fetch(sources, { method: "POST" }), await fetch(sources.replace(/\/mcp$/, "/replay"), { method: "POST" }), await fetch(`${url}/inbox`, { redirect: "manual" })].map((r) => r.status);
    say(shut.every((s) => s === 401), `the sources, the queue's door and the inbox are closed to a stranger (${shut.join(", ")})`);
    if (results.some((r) => !r.ok)) fail("stopped before any mail was sent");
    if ((await records.openTasks(SHOP)).length || (await log.list(SHOP)).length || (await records.waiting(SHOP)).length) fail("this trial has run already. For another one: npm run free:database -- --fresh, then npm run free:check");

    await clock("08:00");
    await send("08:00", "08:01");
    console.log("     Metro Flour's mail is on the queue; a real model reads it now (up to 5 minutes)");
    const first = await until(300, async () => (await task(1)()) ?? ((await records.briefItems(SHOP)).length || (await records.waiting(SHOP)).length ? "kept" as const : undefined));
    for (const r of await done()) console.log(`     ${requestLine(r)}`);
    const t = first.value === "kept" ? undefined : first.value;
    if (!say(!!t, t ? `the bill is in her inbox after ${first.seconds.toFixed(0)} s: ${t.title}` : first.value ? "no model gave an answer it could use, so the mail is kept for later and no task was made up" : "nothing happened to the mail in 5 minutes")) {
      for (const w of await records.waiting(SHOP)) console.log(`     it waits: ${w.why.slice(0, 200)}`);
      await save();
      fail(first.value ? "stopped here. When the model has room again: npm run free:database -- --fresh, then npm run free:check" : `stopped here. To see why: npx wrangler tail ${WORKER}`);
    }
    const r1 = (await records.revisions(SHOP, t!.id)).at(-1)!;
    say(r1.options.length > 0, `code checked and kept ${r1.options.length} option(s)`);

    const asked = (await done()).length;
    await send("08:00", "08:01");
    await sleep(20_000);
    say((await log.list(SHOP)).length === asked && (await records.openTasks(SHOP)).length === 1, "the same mail a second time made no second task and asked no model");

    await clock("08:30");
    await send("08:30", "08:31");
    const second = await until(300, task(2));
    for (const r of (await done()).slice(asked)) console.log(`     ${requestLine(r)}`);
    say(!!second.value, second.value ? `the oven repair changed the same task after ${second.seconds.toFixed(0)} s: revision ${second.value.currentRevision}` : "the oven repair didn't change the task in 5 minutes");

    if (second.value) {
      const handoffs = createNeonHandoffs(db), month = "2027-02"; // the month whose close is open on the made-up day
      const over = await until(180, async () => (await handoffs.ofTask(SHOP, second.value!.id)).find((h) => h.status !== "sent"));
      const item = (await handoffs.closeItems(SHOP, month))[0], revision = second.value.currentRevision;
      if (item) console.log(`     its note: ${item.note.slice(0, 200)}`);
      say(over.value?.status === "done" && item?.revision === revision, over.value
        ? `the close worker, a second Worker, ${over.value.status === "done" ? `wrote its checklist line for ${month} on revision ${item?.revision}` : `said no (${over.value.code ?? over.value.status})`}, ${over.seconds.toFixed(0)} s after`
        : "the close worker didn't answer in 3 minutes");
    }

    // Step 17, both ways. The partner is a stand-in of ours, so this shows the wiring and no supplier's word.
    const exchanges = createNeonExchanges(db), a2a = async (key: string, method: string, params: unknown) => {
      const r = await fetch(`${url}/a2a`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}`, "a2a-version": "1.0" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
      return { status: r.status, body: (await r.json().catch(() => ({}))) as any };
    };
    const question = (invoice: string) => ({ message: { messageId: crypto.randomUUID(), role: "ROLE_USER", parts: [{ data: { skill: "invoice-payment-status", invoice } }] }, configuration: { returnImmediately: true } });
    const stranger = await a2a(derive(address, "nobody"), "SendMessage", question("MF-2291"));
    say(stranger.status === 401, `another company's agent without a key of ours gets no answer (${stranger.status})`);
    const answerTo = async (invoice: string) => {
      const id = (await a2a(derive(address, "partner-in"), "SendMessage", question(invoice))).body.result?.task?.id as string | undefined;
      return id ? (await until(120, async () => { const t = (await a2a(derive(address, "partner-in"), "GetTask", { id })).body.result; return t && !/WORKING|SUBMITTED/.test(t.status.state) ? t : undefined; })).value : undefined;
    };
    const own = await answerTo("MF-2291"), other = await answerTo("GP-0412");
    say(/COMPLETED/.test(own?.status.state ?? "") && JSON.stringify(own?.artifacts).includes("MF-2291"), `the stand-in partner asked about its own bill, and the worker answered: ${JSON.stringify(own?.artifacts?.[0]?.parts?.[0]?.data ?? own?.status.state ?? "no answer")}`);
    say(!!other && !/COMPLETED/.test(other.status.state), `asked about another supplier's bill, it said no (${other?.status.state ?? "no answer"})`);

    if (second.value) {
      const w = spawnSync(process.execPath, [fileURLToPath(new URL("node_modules/wrangler/bin/wrangler.js", ROOT)), "workflows", "trigger", `${WORKER}-tick`], { cwd: CWD, stdio: ["ignore", "ignore", "inherit"] });
      const out = w.status === 0 ? await until(120, async () => (await exchanges.ofTask(SHOP, second.value!.id)).find((x) => x.direction === "out" && !["writing", "sent"].includes(x.state))) : undefined;
      say(out?.value?.state === "agreed", w.status !== 0 ? "the tick could not be started" : out?.value
        ? `one tick later the worker had asked the stand-in for a later day, and its answer is "${out.value.state}". It is a claim for her to decide, never an approval`
        : "one tick later nothing had been asked: asking wasn't all that was left on the task, or the stand-in didn't answer");
    }

    // Step 19, in test mode: the provider is a stand-in of ours, and the buying agent is this script. No money is real.
    const c = COMMERCE.get(SHOP)!, api = providerClient({ api: c.provider.api, key: () => providerKey(address) }), now = () => new Date(Date.now() + ahead).toISOString();
    const buy = async (key: string, method: string, path: string, body?: unknown) => {
      const r = await fetch(`${url}${path}`, { method, headers: { authorization: `Bearer ${key}`, "api-version": c.earns.protocol.version, ...(body ? { "content-type": "application/json", "idempotency-key": crypto.randomUUID() } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
      return { status: r.status, body: (await r.json().catch(() => ({}))) as any };
    };
    const shutToo = [(await buy(derive(address, "nobody"), "GET", "/checkout_invoices")).status, (await fetch(`${url}/hooks/pay/${SHOP}`, { method: "POST", headers: { "provider-signature": "t=1,v1=" + "0".repeat(64) }, body: "{}" })).status];
    say(shutToo.every((s) => s === 401), `the checkout and the payment events are closed to a stranger (${shutToo.join(", ")})`);
    const mine = derive(address, "buyer"), bill = (await buy(mine, "GET", "/checkout_invoices")).body.invoices?.[0];
    say(bill?.amount === 1_470_000, bill ? `the buying agent sees Ledger Desk's invoice ${bill.id} at Rs ${(bill.amount / 100).toLocaleString("en-US")}, from the company's file` : "the buying agent saw no invoice");
    if (bill) {
      const grant = await fetch(`${c.provider.api}/grant?${new URLSearchParams({ account: c.provider.account, max_pkr: "100000" })}`, { method: "POST", headers: { authorization: `Bearer ${derive(address, "provider-control")}` } });
      const s = await buy(mine, "POST", "/checkout_sessions", { line_items: [{ id: bill.id }], currency: "pkr", capabilities: {} });
      const paid = await buy(mine, "POST", `/checkout_sessions/${s.body.id}/complete`, { payment_data: { handler_id: "ledger_desk_test_token", instrument: { type: "test_token", credential: { type: "spt", token: (await grant.text()).trim() } } } });
      const moved = await api.list(`${day}T00:00:00+05:00`, now());
      say(grant.status === 200 && s.status === 201 && paid.status >= 400 && moved.length === 0, `the pay switch is off until the owner signs for it, so a good payment was refused (${paid.status}) and nothing moved at the provider`);
    }
    // A movement that the worker never asked for: the provider's own signed event tells it.
    const odd = await fetch(`${c.provider.api}/v1/payments`, { method: "POST", headers: { authorization: `Bearer ${providerKey(address)}`, "idempotency-key": "not-from-the-worker", "content-type": "application/json" }, body: JSON.stringify({ amount_pkr: 1200, payee: "payee_test_nobody", reference: "unknown" }) });
    const heard = await until(90, async () => (await db.withTenant(SHOP, eventsTx)).find((e) => e.outcome));
    say(odd.status === 201 && heard.value?.outcome === "nothing of ours" && (await records.inbox(SHOP)).some((e) => e.actionKey.includes("provider:")), heard.value ? `the provider's signed event about a payment nobody here made reached the worker after ${heard.seconds.toFixed(0)} s: it changed nothing and told the owner` : "the provider's signed event didn't arrive in 90 seconds");
    const books = await compare(db, SHOP, api, now());
    say(books.differences.length === 1, `the comparison with the provider's own list finds that one movement (${books.differences.length} difference)`);

    const before = (await log.list(SHOP)).length, stopAt = Date.now();
    const off = await switchEveryoneOff((x, v) => db.pool.query(x, v as unknown[]) as never);
    const sent = await send("08:01", "08:02");
    const held = await until(120, async () => { const n = (await records.waiting(SHOP)).length; return n > 0 ? n : undefined; });
    const stopped = (Date.now() - stopAt) / 1000;
    await sleep(15_000);
    say(held.value !== undefined && (await log.list(SHOP)).length === before, `the stop: ${off.shops.join(", ")} off, and ${stopped.toFixed(1)} s later the deployed worker held new mail instead of working on it (${sent} sent, no model asked)`);
    say(stopped < 300, "that is inside the five minutes PILOT.md asks for");
    await save(stopped);
    console.log(`\nWritten to evals/reports/free-worker.json. The worker stays off: it does nothing more until someone switches it on.`);
    const bad = results.filter((r) => !r.ok).length;
    if (bad) fail(`${bad} check(s) failed`);
    console.log("Every check passed.");
  } finally { await db.end(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const commands: Record<string, () => unknown> = { database: setUp, partner, close, secrets, check };
  try {
    await (commands[process.argv[2] ?? ""] ?? (() => fail("use: npm run free:database, free:partner, free:close, free:secrets or free:check")))();
  } catch (e) {
    console.error(e instanceof Stop ? e.message : `stopped by an unexpected error (${e instanceof Error ? e.name : "unknown"}); no value is shown here`);
    process.exitCode = 1;
  }
}
