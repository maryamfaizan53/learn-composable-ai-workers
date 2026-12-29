// WhatsApp's own API (Meta), the only place that calls it (step 7). It answers a person who wrote, or reminds an owner who linked
// their number: talk, not an action, so it carries no command. Nothing sent here can approve, pay or change a record.
/** Read from the environment by the Worker's own wiring, like every other secret. */
export type WhatsApp = { version: string; phoneNumberId: string; token: string };

async function post(w: WhatsApp, body: Record<string, unknown>, what: string) {
  const r = await fetch(`https://graph.facebook.com/${w.version}/${w.phoneNumberId}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${w.token}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
  });
  if (!r.ok) throw new Error(`whatsapp ${what} failed: ${r.status}`); // the status only; never log the message text
}
export const sendWhatsApp = (w: WhatsApp, to: string, text: string) => post(w, { to, type: "text", text: { body: text } }, "send");
/** Step 41: outreach goes out only as a Meta-approved template (outside the 24-hour window free text is refused). */
export const sendOutreachTemplate = (w: WhatsApp, to: string, template: string) => post(w, { to, type: "template", template: { name: template, language: { code: "ur" } } }, "template send");
