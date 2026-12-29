// The Agentic Commerce Protocol, version 2026-04-17 (beta), on the wire (step 19): four calls and a list. It turns requests into
// checkout.ts's words and back, and decides nothing. Amounts are in paisa here, as the protocol wants minor units. Another protocol
// would be another file like this one.
import { z } from "zod";
import { PROTOCOLS, type Commerce } from "../contracts/commerce.ts";
import { cancel, complete, open, openInvoices, read, type Client, type SettleDeps, type Shown } from "./checkout.ts";

export const PATH = "/checkout_sessions", LIST = "/checkout_invoices", HANDLER = "ledger_desk_test_token";
// What isn't read is left alone, as the protocol asks: a price or a discount in a request has no name here.
const Create = z.object({ line_items: z.array(z.object({ id: z.string().max(80) })).length(1), currency: z.string() });
const Complete = z.object({ payment_data: z.object({ handler_id: z.literal(HANDLER), instrument: z.object({ type: z.string(), credential: z.object({ type: z.string(), token: z.string().max(200) }) }) }) });

const json = (status: number, body: unknown, h: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "api-version": PROTOCOLS.acp, ...h } });
const error = (status: number, type: "invalid_request" | "processing_error" | "service_unavailable", code: string, message: string) => json(status, { type, code, message });
const notFound = () => error(404, "invalid_request", "not_found", "There is no such invoice or checkout for you.");
const STATUS = { ready: "ready_for_payment", charging: "complete_in_progress", completed: "completed", canceled: "canceled" } as const;

export function session(x: Shown, c: Commerce, origin: string, message?: string) {
  const minor = (n: number) => n * 100, total = (type: string, display_text: string, n: number) => ({ type, display_text, amount: minor(n) }), { checkout, invoice, due } = x;
  const totals = [total("items_base_amount", "Accepted close", due.price_pkr), ...(due.discount_pkr ? [total("discount", `Paid by ${due.discount_until}`, due.discount_pkr)] : []), total("subtotal", "Subtotal", due.total_pkr), total("tax", "Tax", 0), total("total", "Total", due.total_pkr)];
  return {
    id: checkout.id, protocol: { version: PROTOCOLS.acp }, status: STATUS[checkout.state], currency: c.currency.toLowerCase(),
    line_items: [{ id: `li_${invoice.id}`, item: { id: invoice.id }, quantity: 1, name: `Ledger Desk, close of ${invoice.taskId.replace("close-", "")}`, totals }], totals, fulfillment_options: [],
    messages: message ? [{ type: "error", code: "payment_declined", severity: "high", resolution: "recoverable", content_type: "plain", content: message }] : [],
    links: [], capabilities: { payment: { handlers: [{ id: HANDLER, name: "org.ledgerdesk.test_token", version: PROTOCOLS.acp, spec: `${origin}/docs/test-token`, requires_delegate_payment: true, requires_pci_compliance: false, psp: "stand-in (simulation, test mode)", config_schema: `${origin}/docs/test-token`, instrument_schemas: [], config: {} }] } },
    ...(checkout.state === "completed" ? { order: { id: invoice.id, checkout_session_id: checkout.id, permalink_url: `${origin}/money` } } : {}),
  };
}

export async function serveCheckout(req: Request, d: SettleDeps, clientBy: (bearer: string) => Promise<Client | undefined>): Promise<Response> {
  const url = new URL(req.url), who = await clientBy(/^Bearer ([\x21-\x7e]{32,200})$/.exec(req.headers.get("authorization") ?? "")?.[1] ?? "");
  if (!who) return error(401, "invalid_request", "unauthorized", "This key opens nothing here.");
  if (req.headers.get("api-version") !== PROTOCOLS.acp) return error(400, "invalid_request", "unsupported_api_version", `This checkout speaks ${PROTOCOLS.acp}.`);
  const c = d.book.get(who.orgId)!, say = (x: Shown, status = 200, message?: string) => json(status, session(x, c, url.origin, message));
  if (url.pathname === LIST && req.method === "GET") return json(200, { invoices: (await openInvoices(d, who)).map((i) => ({ id: i.id, currency: "pkr", amount: i.due.total_pkr * 100, discount_until: i.due.discount_until, due_on: i.due_on })) });
  const [, , id, step, more] = url.pathname.split("/");
  if (more !== undefined || !url.pathname.startsWith(PATH)) return notFound();
  if (id && !step && req.method === "GET") { const x = await read(d, who, id); return x ? say(x) : notFound(); }
  if (req.method !== "POST") return error(405, "invalid_request", "method_not_allowed", "That can't be done to a checkout.");
  const key = req.headers.get("idempotency-key") ?? "";
  if (!/^[\x21-\x7e]{8,200}$/.test(key)) return error(400, "invalid_request", "idempotency_key_required", "Send an Idempotency-Key of 8 to 200 characters.");
  const text = await req.text();
  let body: unknown;
  try { body = text.length > 20_000 ? undefined : text ? JSON.parse(text) : {}; } catch { body = undefined; }
  if (body === undefined) return error(400, "invalid_request", "invalid_json", "That isn't JSON I can read.");
  if (!id) {
    const p = Create.safeParse(body);
    if (!p.success || p.data.currency.toUpperCase() !== c.currency) return error(400, "invalid_request", "invalid", "Name one invoice, in PKR.");
    const x = await open(d, who, p.data.line_items[0]!.id, key);
    return x === "conflict" ? error(409, "invalid_request", "idempotency_conflict", "That key was used for another invoice.") : x ? say(x, 201) : notFound();
  }
  if (step === "cancel") { const x = await cancel(d, who, id); return x === "too-late" ? error(405, "invalid_request", "not_cancelable", "It can't be canceled any more.") : x ? say(x) : notFound(); }
  if (step === "complete") {
    const p = Complete.safeParse(body);
    if (!p.success) return error(400, "invalid_request", "invalid", "Send a token from the test provider, and nothing else.");
    const r = await complete(d, who, id, p.data.payment_data.instrument.credential.token, key);
    if (r.ok) return say(r.shown);
    if (r.why === "not-found") return notFound();
    if (r.why === "declined") { const x = await read(d, who, id); return x ? say(x, 200, r.say) : notFound(); }
    return r.why === "busy" ? error(409, "invalid_request", "idempotency_in_flight", r.say) : error(409, "invalid_request", "not_completable", r.say);
  }
  // Nothing in a checkout can be changed: there is one invoice in it, and its price is ours.
  if (!step) { const x = await read(d, who, id); return x ? say(x) : notFound(); }
  return notFound();
}
