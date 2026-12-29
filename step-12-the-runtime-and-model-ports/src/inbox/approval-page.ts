// The approval page (step 8): where a link from a message leads, and the only place a "passkey" proof is made. The person signs
// in themselves; the link only says which decision. It shows exactly what would be done, on the revision it was prepared on.
//   GET  /approval/<token>            the screen
//   POST /approval/<token>/challenge  what her device must sign, for one option's hashes
//   POST /approval/<token>            approve; the link is used up by it
//   GET, POST /passkeys               her passkeys: add, remove
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { proofFor } from "../contracts/contact.ts";
import type { TenantDb } from "../records/db/types.ts";
import { approve, show } from "../records/dsor/policy/approve.ts";
import type { PolicyDeps } from "../records/dsor/policy/authorize.ts";
import { takeApproval } from "../intake/approval.ts";
import type { IntakeLog } from "../intake/log.ts";
import { contactsOf } from "./contacts.ts";
import { linkOf, useLink } from "./gateway.ts";
import type { Viewer } from "./inbox.ts";
import { add, addOptions, approveOptions, listOf, proves, remove, type Site } from "./passkeys.ts";
import { esc } from "./web.ts";

export type PageDeps = { db: TenantDb; policy: PolicyDeps; site: Site; now(): string; arrivals?: IntakeLog; /** Tells the person, in their inbox and by email, that a passkey was added. */ told(who: Viewer, text: string, key: string): Promise<void> };
const TOKEN = /^\/approval\/([A-Za-z0-9_-]{43})(\/challenge)?$/, HASH = /^[0-9a-f]{64}$/;

const html = (body: string, status = 200, script = "") => {
  const nonce = crypto.randomUUID();
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ledger Desk: your approval</title><style>body{font:16px/1.5 system-ui;max-width:40rem;margin:2rem auto;padding:0 1rem}pre{white-space:pre-wrap;border:1px solid;padding:.75rem}button{font:inherit;padding:.6rem 1rem}</style></head><body><main>${body}<p role="status" id="say"></p></main>${script ? `<script nonce="${nonce}">${script}</script>` : ""}</body></html>`, {
    status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-frame-options": "DENY", "content-security-policy": `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'` },
  });
};
const json = (x: unknown, status = 200) => Response.json(x, { status, headers: { "cache-control": "no-store" } });

export async function handleApproval(req: Request, d: PageDeps, who: Viewer | undefined): Promise<Response> {
  const url = new URL(req.url), m = TOKEN.exec(url.pathname);
  if (!m) return new Response("Not found", { status: 404 });
  if (!who) return html("<h1>Sign in first</h1><p>Sign in to Ledger Desk, then open the link again.</p>", 401);
  if (req.method === "POST" && req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
  const token = m[1]!, link = await linkOf(d.db, who.companyId, token);
  // Another person's link, or another company's, looks like one that doesn't exist.
  if (!link || link.userId !== who.userId) return html("<h1>This link isn't for you</h1><p>Nothing was done.</p>", 404);
  if (link.usedAt) return html("<h1>This link was already used</h1><p>One link is for one decision. What was done is in your inbox.</p>", 410);
  if (Date.parse(link.expiresAt) <= Date.parse(d.now())) return html("<h1>This link has ended</h1><p>Nothing was done. What waits for you is in your inbox.</p>", 410);
  const t = await d.policy.records.task(who.companyId, link.taskId);
  if (!t || t.status !== "open" || t.currentRevision !== link.revision) return html("<h1>Something changed since this message</h1><p>The options are not the same any more, so this link approves nothing. Look again in your inbox.</p>", 409);
  const contacts = await contactsOf(d.db, who.companyId);
  const of = async (option: string) => {
    const r = await show(d.policy, who, link.taskId, link.revision, option);
    if (!r.ok) return undefined;
    const proofs = r.actions.map((a) => proofFor(contacts, who.userId, a.amountPkr)), no = proofs.find((p) => !p.ok);
    return { actions: r.actions, hashes: r.actions.map((a) => a.hash), no: no && !no.ok ? no.reason : undefined, proof: proofs.some((p) => p.ok && p.proof === "passkey") ? "passkey" as const : "signed-in" as const };
  };
  if (req.method === "GET") {
    const parts = [`<h1>${esc(t.title)}</h1><p>Prepared on revision ${link.revision}. Nothing happens until you press a button here.</p>`];
    for (const o of t.latest.options as { id: string; label?: string }[]) {
      const x = await of(o.id);
      if (!x) continue;
      parts.push(`<section><h2>${esc(o.label ?? o.id)}</h2>${x.actions.map((a) => `<p>${esc(a.say)}</p>${typeof a.params.body === "string" ? `<pre>${esc(a.params.body)}</pre>` : ""}`).join("")}${x.no ? `<p>You can't approve this one: ${esc(x.no)}</p>` : `<button data-option="${esc(o.id)}" data-hashes="${x.hashes.join(",")}" data-proof="${x.proof}">Approve${x.proof === "passkey" ? " with your passkey" : ""}</button>`}</section>`);
    }
    if (parts.length === 1) parts.push("<p>There is nothing here that I could do for you. Look in your inbox.</p>");
    return html(parts.join(""), 200, SCRIPT);
  }
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const b = (await req.json().catch(() => ({}))) as { option?: unknown; hashes?: unknown; passkey?: AuthenticationResponseJSON };
  const option = typeof b.option === "string" ? b.option : "", hashes = Array.isArray(b.hashes) ? b.hashes.filter((h): h is string => typeof h === "string" && HASH.test(h)) : [];
  const screen = { taskId: link.taskId, revision: link.revision, hashes };
  if (!option || !hashes.length) return json({ ok: false, say: "I didn't get what you approved. Nothing was done." }, 400);
  if (m[2]) {
    const o = await approveOptions(d.db, who, d.site, screen, d.now());
    return o ? json(o) : json({ ok: false, say: "This amount needs a passkey, and you have none that counts yet. Add one on the passkeys page; it counts a day later." }, 409);
  }
  const passkey = b.passkey ? await proves(d.db, who, d.site, screen, b.passkey, d.now()) : false;
  if (b.passkey && !passkey) return json({ ok: false, say: "I couldn't check that passkey, so nothing was approved." }, 403);
  const x = await of(option);
  if (!x || x.no) return json({ ok: false, say: `Not approved: ${x?.no ?? "that option isn't there any more"}. Nothing was done.` }, 409);
  if (x.proof === "passkey" && !passkey) return json({ ok: false, say: "This amount needs your passkey. Nothing was done." }, 403);
  const r = await takeApproval(d.arrivals, { orgId: who.companyId, userId: who.userId, dutyId: t.duty, id: `${link.taskId}:${link.revision}:${option}`, type: "approve", at: d.now() }, {
    claim: () => useLink(d.db, who.companyId, token, d.now()),
    run: () => approve(d.policy, who, { ...screen, option, proof: passkey ? "passkey" : "signed-in" }),
    ok: (x) => x.ok,
  });
  if (!r) return json({ ok: false, say: "This link was already used. Nothing more was done." }, 410);
  if (!r.ok) return json({ ok: false, say: `Not approved: ${r.reason}. Nothing was done.` }, 409);
  await d.policy.records.decideReview(who.companyId, who.userId, link.taskId, link.revision, option, d.now());
  return json({ ok: r.steps.every((s) => s.outcome.ok), say: r.steps.map((s) => (s.outcome.ok ? `Done: ${s.say} Receipt ${s.outcome.receipt.receipt_id}.` : `Not confirmed: ${s.say} ${s.outcome.reason}.`)).join("\n") });
}

export async function handlePasskeys(req: Request, d: Omit<PageDeps, "policy">, who: Viewer | undefined): Promise<Response> {
  const url = new URL(req.url);
  if (!who) return html("<h1>Sign in first</h1>", 401);
  if (req.method === "GET") {
    const list = await listOf(d.db, who);
    return html(`<h1>Your passkeys</h1><p>A larger approval needs one. A new passkey counts a day after you add it.</p><ul>${list.map((k) => `<li>Added ${esc(k.addedAt.slice(0, 16).replace("T", " "))}, counts from ${esc(k.countsFrom.slice(0, 16).replace("T", " "))} UTC <button data-remove="${esc(k.id)}">Remove</button></li>`).join("")}</ul><button id="add">Add a passkey on this device</button>`, 200, SCRIPT);
  }
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (req.headers.get("origin") !== url.origin) return new Response("Forbidden", { status: 403 });
  const b = (await req.json().catch(() => ({}))) as { remove?: unknown; passkey?: RegistrationResponseJSON };
  if (typeof b.remove === "string") return json({ ok: await remove(d.db, who, b.remove, d.now()), say: "Removed." });
  if (!b.passkey) return json(await addOptions(d.db, who, d.site, d.now()));
  const r = await add(d.db, who, d.site, b.passkey, d.now());
  if (r.ok) await d.told(who, "A passkey that can approve larger amounts was added to your sign-in. It counts from tomorrow. If this wasn't you, remove it on the passkeys page now.", `passkey-added:${b.passkey.id.slice(0, 40)}`);
  return json({ ok: r.ok, say: r.ok ? "Added. It counts from tomorrow." : "I couldn't add that passkey." }, r.ok ? 200 : 403);
}

/** The page's own few lines: no library, and no way to send anything anywhere else (the page's content policy). */
const SCRIPT = `
const b=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)),t=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");
const say=s=>{document.getElementById("say").textContent=s},post=async(u,x)=>(await fetch(u,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(x)})).json();
document.addEventListener("click",async e=>{const x=e.target;if(x.tagName!=="BUTTON")return;x.disabled=true;try{
if(x.dataset.remove){say((await post("/passkeys",{remove:x.dataset.remove})).say);return}
if(x.id==="add"){const o=await post("/passkeys",{});o.challenge=b(o.challenge);o.user.id=b(o.user.id);o.excludeCredentials=(o.excludeCredentials||[]).map(c=>({...c,id:b(c.id)}));const c=await navigator.credentials.create({publicKey:o});say((await post("/passkeys",{passkey:{id:c.id,rawId:t(c.rawId),type:c.type,clientExtensionResults:c.getClientExtensionResults(),response:{clientDataJSON:t(c.response.clientDataJSON),attestationObject:t(c.response.attestationObject)}}})).say);return}
const q={option:x.dataset.option,hashes:x.dataset.hashes.split(",")};
if(x.dataset.proof==="passkey"){const o=await post(location.pathname+"/challenge",q);if(!o.challenge){say(o.say);return}o.challenge=b(o.challenge);o.allowCredentials=o.allowCredentials.map(c=>({...c,id:b(c.id)}));const c=await navigator.credentials.get({publicKey:o});q.passkey={id:c.id,rawId:t(c.rawId),type:c.type,clientExtensionResults:c.getClientExtensionResults(),response:{clientDataJSON:t(c.response.clientDataJSON),authenticatorData:t(c.response.authenticatorData),signature:t(c.response.signature),userHandle:c.response.userHandle?t(c.response.userHandle):undefined}}}
say((await post(location.pathname,q)).say)}catch{x.disabled=false;say("Nothing was done. Please try again.")}});`;
