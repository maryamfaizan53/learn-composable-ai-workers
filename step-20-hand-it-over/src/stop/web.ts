// Step 20: /stop. The owner or the accountant stops the worker with one click and no key: a stop must never wait for a signature. Only
// the owner starts it again, and says yes or no to each thing that arrived meanwhile. Only a signed-in person's click gets here.
import { esc } from "../inbox/web.ts";
import type { Records } from "../records/ssor/business.ts";
import type { TenantDb } from "../records/db/types.ts";
import { CLOSE_WORKER, decideHeld, heldAt, MAIN_WORKER, movesOf, startWorker, stopWorker, UNREADABLE, whyHalted, type Held } from "./switch.ts";

const HEADERS = { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'", "cache-control": "no-store" };
export const NAMES: Record<string, string> = { [MAIN_WORKER]: "The bookkeeping worker", [CLOSE_WORKER]: "The close worker" };
export type StopDeps = { db: TenantDb; records: Pick<Records, "addInboxEntry">; now(): string; /** Closes what is open in the company's browser. */ closeBrowser?(org: string): Promise<unknown> };
type Who = { orgId: string; userId: string; role: string };

const line = (h: Held) => `${h.occurredAt.slice(0, 16).replace("T", " ")} UTC, ${h.source}: ${h.says}`;
const counts = (held: Held[]) => [...new Set(held.map((h) => h.source))].map((s) => `${s}: ${held.filter((h) => h.source === s).length}`).join(", ");
/** The start, and the one entry that lists what waits for the owner's word. Nothing else happens. */
export async function start(d: StopDeps, who: Who, worker: string, reason: string): Promise<Held[]> {
  const at = d.now(), held = await startWorker(d.db, who.orgId, { by: who.userId, reason, at, worker });
  if (held.length) await d.records.addInboxEntry(who.orgId, {
    actionKey: `started:${worker}:${at}`, taskId: null, revision: null, kind: "notification", deliverAt: at,
    text: `I'm working again. While I was stopped, ${held.length === 1 ? "one thing" : `${held.length} things`} arrived (${counts(held)}), and I did none of it. The page "Stop" lists them: say there what I should still do.`,
  });
  return held;
}

export async function handleStop(req: Request, d: StopDeps, who: Who): Promise<Response> {
  const url = new URL(req.url);
  if (who.role !== "owner" && who.role !== "accountant") return new Response("Only the owner or the accountant can stop the worker.", { status: 403 });
  let say = "";
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    const f = await req.formData(), to = String(f.get("to")), worker = String(f.get("worker")), reason = String(f.get("reason") ?? "").trim().slice(0, 300) || "no reason given";
    if (!Object.hasOwn(NAMES, worker)) return new Response("No such worker", { status: 400 });
    if (to === "stop") {
      await stopWorker(d.db, who.orgId, { by: who.userId, reason, at: d.now(), worker });
      say = `${NAMES[worker]} is stopped. What arrives from now on waits here.`;
      // The stop holds already. A browser that doesn't answer is closed on the next wake.
      if (worker === MAIN_WORKER) await d.closeBrowser?.(who.orgId).catch(() => { say += " Its browser didn't answer, so that is closed within 15 minutes; it can send nothing meanwhile."; });
    } else if (who.role !== "owner") return new Response("Only the owner starts the worker again.", { status: 403 });
    // The founder's rule (1 January 2027): the cause is solved before a restart, and whoever starts it writes how.
    else if (to === "start" && reason === "no reason given") say = `${NAMES[worker]} is still stopped. Write first how the cause was solved.`;
    else if (to === "start") { const n = (await start(d, who, worker, reason)).length; say = `${NAMES[worker]} is working again.${n ? ` ${n} waiting for your word below.` : ""}`; }
    else if (to === "released" || to === "dropped") say = (await decideHeld(d.db, who.orgId, { key: String(f.get("key")), to, by: who.userId, at: d.now(), worker })) ? (to === "released" ? "I'll take it up within 15 minutes." : "Left out.") : "Nothing changed.";
    else say = "Nothing changed.";
  } else if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const parts = await Promise.all(Object.entries(NAMES).map(async ([worker, name]) => {
    const why = await whyHalted(d.db, who.orgId, worker), last = why === UNREADABLE ? undefined : (await movesOf(d.db, who.orgId, worker)).at(-1), held = why === UNREADABLE ? [] : await heldAt(d.db, who.orgId, worker), hidden = `<input type="hidden" name="worker" value="${worker}">`;
    const button = (to: string, label: string, more = "") => `<form method="post" action="/stop">${hidden}${more}<input type="hidden" name="to" value="${to}"><button>${label}</button></form>`;
    const list = held.map((h) => `<li>${esc(line(h))}${why ? "" : ` ${button("released", "Do it now", `<input type="hidden" name="key" value="${esc(h.key)}">`)} ${button("dropped", "Leave it out", `<input type="hidden" name="key" value="${esc(h.key)}">`)}`}</li>`).join("");
    const reason = `<label>Why <input name="reason" maxlength="300"></label> `;
    return `<section><h2>${name}: ${why ? "stopped" : "working"}</h2>${why === UNREADABLE ? `<p>${esc(why)}.</p>` : last ? `<p>${last.to === "stopped" ? "Stopped" : "Started"} by ${esc(last.by)} at ${esc(last.at)}: ${esc(last.reason)}</p>` : ""}${why ? (who.role === "owner" ? button("start", "Start it again", reason.replace("Why ", "How was the cause solved ")) : "") : button("stop", "Stop it now", reason)}${held.length ? `<h3>Arrived while it was stopped: ${held.length}</h3>${who.role === "owner" ? `<ul>${list}</ul>` : "<p>The owner decides about each.</p>"}` : ""}</section>`;
  }));
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Stop</title><h1>Stop or start the workers</h1>${say ? `<p role="status">${esc(say)}</p>` : ""}${parts.join("")}</html>`, { headers: HEADERS });
}
