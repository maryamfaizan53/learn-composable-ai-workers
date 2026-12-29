// Takes out what must never leave, before a trace is sampled, stored or sent. The trace contract already refuses unknown
// attributes, so no prompt or answer has a place here; this searches the values that come from outside this repo.
import type { DataClass, Policy } from "../contracts/observability.ts";
import type { Attributes, Trace } from "../contracts/trace.ts";

const luhn = (digits: string) => [...digits].reverse().reduce((n, c, i) => n + (i % 2 ? (Number(c) * 2 > 9 ? Number(c) * 2 - 9 : Number(c) * 2) : Number(c)), 0) % 10 === 0;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** In this order: a key can hold what looks like a phone number. */
const FIND: Record<Exclude<DataClass, "private-word">, (s: string) => string> = {
  secret: (s) => s
    .replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi, "[secret]")
    .replace(/\b(?:sk|pk|rk|gsk|whsec|xox[abpr]|ghp|gho|github_pat|napi|cfut|AKIA)[-_A-Za-z0-9]{12,}/g, "[secret]")
    .replace(/\beyJ[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)?/g, "[secret]")
    .replace(/\b(postgres(?:ql)?|https?):\/\/[^\s:/@]+:[^\s@]+@/gi, "$1://[secret]@")
    .replace(/\b(pass(?:word|wd)?|token|secret|api[_-]?key)\s*[=:]\s*\S+/gi, "$1=[secret]")
    .replace(/(?<![A-Za-z0-9_-])(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_]{32,}(?![A-Za-z0-9_-])/g, "[secret]"),
  card: (s) => s.replace(/(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g, (m) => (luhn(m.replace(/\D/g, "")) ? "[card]" : m)),
  email: (s) => s.replace(/[A-Z0-9._%+-]+@[A-Z0-9-]+(\.[A-Z0-9-]+)*\.[A-Z]{2,}/gi, "[email]"),
  phone: (s) => s.replace(/(?<![\dA-Za-z])(?:\+|00)\d(?:[ -]?\d){8,13}(?!\d)|(?<![\dA-Za-z-])(?:92|0)3\d{2}[ -]?\d{7}(?!\d)/g, "[phone]"),
};

export function redactText(value: string, masked: readonly DataClass[], privateWords: readonly string[] = []): string {
  if (UUID.test(value)) return value;
  let out = value;
  for (const [c, f] of Object.entries(FIND)) if (masked.includes(c as DataClass)) out = f(out);
  if (masked.includes("private-word")) for (const w of privateWords) if (w) out = out.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "[private]");
  return out;
}

export function redact(trace: Trace, policy: Pick<Policy, "searched" | "masked">, privateWords: readonly string[] = []): Trace {
  const clean = (s: string) => redactText(s, policy.masked, privateWords);
  return { ...trace, spans: trace.spans.map((s) => {
    const a: Record<string, unknown> = { ...s.attributes };
    delete a["bricks.eval.arguments"]; // for scoring an eval, never for a store
    for (const k of policy.searched) {
      const v = a[k];
      if (typeof v === "string") a[k] = clean(v);
      else if (Array.isArray(v)) a[k] = v.map((x) => clean(String(x)));
    }
    return { ...s, name: clean(s.name), attributes: a as Attributes };
  }) };
}
