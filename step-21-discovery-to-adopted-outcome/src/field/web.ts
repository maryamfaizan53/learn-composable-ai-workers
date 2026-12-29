// Step 21: /pilot. The one person the outcome contract names begins the pilot, says go and ends it. Whoever the contract lists may
// bring it back to shadow with one click, because that only takes something away. Only a signed-in person's click gets here.
import { parse } from "yaml";
import { esc } from "../inbox/web.ts";
import type { TenantDb } from "../records/db/types.ts";
import { PILOT_CONTRACTS } from "./contracts.generated.ts";
import { contractHash, keptActions, OutcomeContract } from "./outcome-contract.ts";
import { endPilot, go, pilotMoves, toShadow } from "./pilot.ts";
import { readFacts, shadowBar } from "./report.ts";

const HEADERS = { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'", "cache-control": "no-store" };
const SAYS = { shadow: "in shadow: it works, nothing takes effect and nobody is told", acting: "acting, inside its limits", ended: "over: the worker does nothing more" } as const;
export type PilotDeps = { db: TenantDb; now(): string; contracts?: Record<string, string> };

export async function handlePilot(req: Request, d: PilotDeps, who: { orgId: string; userId: string; role: string }): Promise<Response> {
  const url = new URL(req.url), file = Object.hasOwn(d.contracts ?? PILOT_CONTRACTS, who.orgId) ? (d.contracts ?? PILOT_CONTRACTS)[who.orgId]! : null;
  if (!file) return new Response("There is no pilot at your company.", { status: 404 });
  const c = OutcomeContract.parse(parse(file)), hash = await contractHash(file), owner = c.go_no_go.person, back = c.rollback.who_may;
  if (who.userId !== owner && !back.includes(who.userId)) return new Response("The outcome contract doesn't name you.", { status: 403 });
  const state = async () => (await pilotMoves(d.db, who.orgId)).at(-1), bar = async () => shadowBar(c, hash, await readFacts(d.db, who.orgId));
  let say = "";
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    const f = await req.formData(), to = String(f.get("to")), last = await state();
    const said = { by: who.userId, reason: String(f.get("reason") ?? "").trim().slice(0, 300) || "no reason given", at: d.now() };
    if (to === "back") {
      // The contract of the pilot that runs, not the file's: a rollback never starts a new pilot.
      if (last?.to !== "acting") say = "It isn't acting, so nothing changed.";
      else { await toShadow(d.db, who.orgId, { contract: last.contract, kept: last.kept, ...said }); say = "Back in shadow. Nothing takes effect from now on."; }
    } else if (who.userId !== owner) return new Response("Only the person named in the outcome contract can do that.", { status: 403 });
    else if (to === "begin") {
      if (last && last.to !== "ended") say = "A pilot is running already.";
      else { await toShadow(d.db, who.orgId, { contract: hash, kept: keptActions(c), ...said }); say = "The pilot has begun, in shadow."; }
    } else if (to === "go") { const r = await go(d.db, who.orgId, { ...said, owner, bar: await bar() }); say = r.ok ? "It acts from now on, inside its limits." : `No: ${r.reason}.`; }
    else if (to === "end") { await endPilot(d.db, who.orgId, said); say = "The pilot is over."; }
    else say = "Nothing changed.";
  } else if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const last = await state(), b = last?.to === "shadow" ? await bar() : null;
  const button = (to: string, label: string) => `<form method="post" action="/pilot"><input type="hidden" name="to" value="${to}"><label>Why <input name="reason" maxlength="300"></label> <button>${label}</button></form>`;
  const mine = who.userId === owner, can = [
    mine && (!last || last.to === "ended") ? button("begin", "Begin, in shadow") : "", mine && last?.to === "shadow" ? button("go", "Go: let it act") : "",
    last?.to === "acting" ? button("back", "Back to shadow") : "", mine && last && last.to !== "ended" ? button("end", "End the pilot") : ""].join("");
  const note = c.evidence === "simulation" ? "<p><strong>Simulation.</strong> The company and its numbers are invented.</p>" : "";
  const shadow = b ? `<p>${b.cases} cases marked. ${b.met ? "The bar is met." : `The bar isn't met: ${esc(b.why.join("; "))}.`}</p>` : "";
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Pilot</title><h1>The pilot</h1>${say ? `<p role="status">${esc(say)}</p>` : ""}${note}<p>${last ? `It is ${SAYS[last.to]}. ${esc(last.by)}, ${esc(last.at)}: ${esc(last.reason)}` : "It hasn't begun."}</p>${shadow}<p>Back to shadow when: ${esc(c.rollback.trigger)}</p>${can}</html>`, { headers: HEADERS });
}
