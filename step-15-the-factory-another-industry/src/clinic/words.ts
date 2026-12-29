// The one thing a model does for the clinic (step 15): it says in a sentence what code found. It is given a panel's name and a
// claim's figures, never a patient, and never a word that came from outside. Code reads the sentence before anybody does: a figure
// it doesn't know, or a missing one, and code's own sentence goes out instead.
import { z } from "zod";

export const Sentence = z.strictObject({ text: z.string().min(10).max(400) });
export type Asks = { structured<T>(tag: { companyId: string; duty: string; spendKey?: string | null }, schema: z.ZodType<T>, system: string, user: string): Promise<{ ok: true; value: T } | { ok: false; refusal: { kind: string; detail: string } }> };
export const SYSTEM = `You write one plain sentence, or two, for the owner of a clinic, from the facts you are given. Answer with one JSON object only: {"text": "..."}. Use every figure exactly as it is given. Add no figure, no advice, no greeting and no question.`;

const figures = (t: string) => (t.match(/\d[\d,]*/g) ?? []).map((x) => x.replace(/,/g, "")).sort();
/** Exactly the figures of the facts, and nothing said as done or decided. */
export const says = (t: string, own: string) => JSON.stringify([...new Set(figures(t))]) === JSON.stringify([...new Set(figures(own))]) && !/\b(paid in full|approved|written off|write[- ]?off|refund|sent to|marked)\b/i.test(t);

export async function inWords(ask: Asks | undefined, o: { orgId: string; duty: string; spendKey: string }, own: string): Promise<{ text: string; by: "model" | "code"; why?: string }> {
  if (!ask) return { text: own, by: "code", why: "no model here" };
  const r = await ask.structured({ companyId: o.orgId, duty: o.duty, spendKey: o.spendKey }, Sentence, SYSTEM, own);
  if (!r.ok) return { text: own, by: "code", why: r.refusal.kind };
  return says(r.value.text, own) ? { text: r.value.text, by: "model" } : { text: own, by: "code", why: "the figures differ" };
}
