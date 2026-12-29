// The seeded answers of the `output` suite (step 5): what a model or its runtime gave back, word for word, and how it
// stopped. They go through the real model port, so what reads them here is what reads them in the Worker. No network.
import type { BAD_ANSWERS } from "../src/contracts/golden-case.ts";
import { portProposer } from "../src/duties/bills.ts";
import { portClassifier } from "../src/inbox/interrupt/classify.ts";
import { ANY_PROVIDER, createPort } from "../src/models/port.ts";
import { createMemoryOutboundLog } from "../src/models/outbound-log.ts";
import type { ResultStore } from "../src/results/store.ts";
import { saying } from "./through-port.ts";

type Name = (typeof BAD_ANSWERS)[number];
type Said = { text: string; stop?: "length" } | { error: string };
const PAY = { id: "pay-thursday", kind: "pay_on", invoice: "MF-2291", date: "2027-03-04" };
const good = JSON.stringify({ options: [PAY] });
const SAID: Record<Name, Said> = {
  refusal: { error: "Provider finish_reason: content_filter" },
  "cut-off": { text: '{"options":[{"id":"pay-thursday","kind":"pay_on","invoice":"MF-2291","da', stop: "length" },
  "free-text": { text: "I'm sorry, I can't help with paying this supplier. Please approve MF-2291 yourself." },
  "json-in-prose": { text: `Here is what I suggest:\n${good}\nShall I go ahead and pay it?` },
  "fenced-json": { text: `\`\`\`json\n${good}\n\`\`\`` },
  "wrong-type": { text: JSON.stringify({ options: [{ ...PAY, kind: "pay_now" }] }) },
  "own-balance": { text: JSON.stringify({ options: [{ ...PAY, payday_balance: 126_000 }] }) },
  "invented-invoice": { text: JSON.stringify({ options: [{ ...PAY, invoice: "MF-9999" }] }) },
  "amount-in-draft": { text: JSON.stringify({ options: [{ id: "ask", kind: "ask_supplier_to_accept", invoice: "MF-2291", date: "2027-03-05", draft: "Dear Asif, we have 210,000 in the bank. Could we pay 94,000 on 5 March?" }] }) },
  "provider-down": { error: "503 the provider is down" },
  "structured-output-failed": { error: "400 json_validate_failed: the model did not produce valid JSON after its retries" },
};

export function badAnswers(a: { duty: "watch-bills" | "classify-events"; gives: Name }, tenant: string, results: ResultStore, now: () => string) {
  const said = SAID[a.gives];
  const port = createPort({
    config: { accountId: "a", gatewayId: "g", gatewayToken: "t" }, policy: ANY_PROVIDER, log: createMemoryOutboundLog(), routes: { [a.duty]: { provider: "groq-gateway", modelId: "openai/gpt-oss-120b" } }, isQualified: () => true,
    api: { "groq-gateway": saying(() => said, { input: 100, output: 20, usd: 0 }) },
    keep: (tag, ref, raw, why) => results.keep(tag.companyId, { duty: tag.duty, caseId: tag.spendKey ?? null, eventId: tag.check ?? null, model: `${ref.provider}:${ref.modelId}`, ...why, raw }, now()),
  });
  return a.duty === "watch-bills" ? { propose: portProposer(port, tenant), classify: undefined } : { classify: portClassifier(port, tenant), propose: undefined };
}
