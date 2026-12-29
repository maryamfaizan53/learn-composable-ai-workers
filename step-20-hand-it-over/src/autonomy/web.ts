// The page "How far I may go" (step 18): each kind of action with its rung, who may raise it, and the bank lines that wait for an
// answer. The owner and the accountant answer here as themselves. The page can't raise a rung: that is a signed yes to an item.
import { RUNG_WORDS } from "../contracts/autonomy.ts";
import { CATEGORIES } from "../contracts/bank-lines.ts";
import { grantorsOf } from "../contracts/roster.ts";
import { esc } from "../inbox/web.ts";
import { JOB } from "../role/job.ts";
import { AUTONOMY, ceilingOf, TEAMS } from "./company-file.ts";
import type { AutonomyDeps } from "./deps.ts";
import { heldBy } from "./ledger.ts";
import { linesOf } from "./lines/book.ts";
import { needless, settleLine, type Person } from "./people.ts";

const HEADERS = { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'", "cache-control": "no-store" };
export async function handleAutonomy(req: Request, d: AutonomyDeps, who: Person): Promise<Response> {
  const url = new URL(req.url);
  if (who.role !== "owner" && who.role !== "accountant") return new Response("Only the owner and the accountant see this page.", { status: 403 });
  let say = "";
  if (req.method === "POST") {
    if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
    const f = await req.formData();
    say = (f.has("line") ? await settleLine(d, who, String(f.get("line")), String(f.get("category"))) : await needless(d, who, String(f.get("alert")))).say;
  } else if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const team = TEAMS.get(who.orgId), name = (id: string) => team?.people.find((p) => p.id === id)?.name ?? id;
  const duties = (d.book ?? AUTONOMY).get(who.orgId)?.workers.find((w) => w.worker === JOB.manifest.worker)?.duties ?? [];
  const rows = (await Promise.all(duties.map((x) => heldBy(d, who.orgId, x.duty)))).flat().map((h) =>
    `<tr><td>${esc(h.type)}</td><td>${esc(h.duty)}</td><td>${RUNG_WORDS[h.rung]}${h.changed.length ? ` (was "${RUNG_WORDS[h.before]}": ${esc(h.changed.join(", ").replaceAll("-", " "))})` : ""}</td><td>${RUNG_WORDS[ceilingOf(h.type)]}</td><td>${esc(grantorsOf(team, JOB.manifest.worker, h.type).map(name).join(", ") || "nobody")}</td></tr>`).join("");
  const open = (await linesOf(d.db, who.orgId)).filter((l) => !l.settledBy && (l.state !== "filed" || l.look)).slice(0, 50);
  const lines = open.map((l) => `<li>${esc(l.at.slice(0, 10))}, ${l.direction}, Rs ${l.amountPkr.toLocaleString("en-US")}, "${esc(l.summary)}"${l.state === "watched" ? "" : `: ${esc(l.state === "filed" ? `filed as ${l.category}` : l.proposed ? `perhaps ${l.proposed}; ${l.because}` : l.because)}`}
<form method="post" action="/autonomy"><input type="hidden" name="line" value="${esc(l.id)}"><label>Category <select name="category" required><option value=""></option>${CATEGORIES.map((c) => `<option>${c}</option>`).join("")}</select></label> <button>File it</button></form></li>`).join("");
  const since = Date.parse(d.now()) - 7 * 86_400_000, alerts = (await d.records.inbox(who.orgId)).filter((e) => e.kind === "notification" && e.taskId && Date.parse(e.deliverAt) >= since);
  const rung = alerts.map((e) => `<li>${esc(e.deliverAt.slice(0, 10))}: ${esc(e.text.slice(0, 120))} <form method="post" action="/autonomy"><input type="hidden" name="alert" value="${esc(e.actionKey)}"><button>I didn't need this</button></form></li>`).join("");
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>How far I may go</title><h1>How far I may go by myself</h1>${say ? `<p role="status">${esc(say)}</p>` : ""}
<table><tr><th>Kind of action</th><th>Duty</th><th>Now</th><th>At most, ever</th><th>Who may raise it</th></tr>${rows}</table>
<h2>Bank lines for you</h2>${lines ? `<ul>${lines}</ul>` : "<p>None.</p>"}
${who.role === "owner" ? `<h2>This week's alerts</h2>${rung ? `<ul>${rung}</ul>` : "<p>None.</p>"}` : ""}</html>`, { headers: HEADERS });
}
