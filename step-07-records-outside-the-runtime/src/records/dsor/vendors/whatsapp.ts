// WhatsApp's own API (Meta), the only place that calls it (step 7). It answers a person who wrote, or reminds an owner who linked
// their number: talk, not an action, so it carries no command. Nothing sent here can approve, pay or change a record.
export type WhatsAppEnv = { WHATSAPP_GRAPH_VERSION: string; WHATSAPP_PHONE_NUMBER_ID?: string; WHATSAPP_TOKEN?: string };

async function post(env: WhatsAppEnv, body: Record<string, unknown>, what: string) {
  const r = await fetch(`https://graph.facebook.com/${env.WHATSAPP_GRAPH_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.WHATSAPP_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
  });
  if (!r.ok) throw new Error(`whatsapp ${what} failed: ${r.status}`); // the status only; never log the message text
}
export const sendWhatsApp = (env: WhatsAppEnv, to: string, text: string) => post(env, { to, type: "text", text: { body: text } }, "send");
/** Step 41: outreach goes out only as a Meta-approved template (outside the 24-hour window free text is refused). */
export const sendOutreachTemplate = (env: WhatsAppEnv, to: string, template: string) => post(env, { to, type: "template", template: { name: template, language: { code: "ur" } } }, "template send");
