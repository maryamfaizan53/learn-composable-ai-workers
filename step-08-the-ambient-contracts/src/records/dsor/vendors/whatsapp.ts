// WhatsApp's own API (Meta), the only place that calls it (step 7). It answers a person who wrote, or reminds an owner who linked
// their number: talk, not an action, so it carries no command. Nothing sent here can approve, pay or change a record.
/** Read from the environment by the Worker's own wiring, like every other secret. */
export type WhatsApp = { version: string; phoneNumberId: string; token: string };

/** Meta said no (a closed 24-hour window, a bad number): nothing was sent. A 5xx or silence may have been. */
export class WhatsAppRefused extends Error {}
async function post(w: WhatsApp, body: Record<string, unknown>, what: string) {
  const r = await fetch(`https://graph.facebook.com/${w.version}/${w.phoneNumberId}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${w.token}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
  });
  if (!r.ok) throw r.status < 500 ? new WhatsAppRefused(`whatsapp ${what} failed: ${r.status}`) : new Error(`whatsapp ${what} failed: ${r.status}`); // the status only; never log the message text
  return ((await r.json().catch(() => ({}))) as { messages?: { id?: string }[] }).messages?.[0]?.id ?? "accepted";
}
export const sendWhatsApp = (w: WhatsApp, to: string, text: string) => post(w, { to, type: "text", text: { body: text } }, "send");
/** Step 41: outreach goes out only as a Meta-approved template (outside the 24-hour window free text is refused). */
export const sendOutreachTemplate = (w: WhatsApp, to: string, template: string) => post(w, { to, type: "template", template: { name: template, language: { code: "ur" } } }, "template send");
