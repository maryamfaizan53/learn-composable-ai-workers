// Step 10: what comes back from memory. First what may not be used is taken out, by company, person, status, dates, scope and
// the released set; only what is left is ranked. So a perfect match that isn't allowed is never even scored.
// Pure: no database, no model, no index. A company holds a handful of memories, so words in common are enough to rank them.
import { RecallQuery, type Asker, type Block, type MemoryRecord, type MemorySet, type Recalled } from "../contracts/memory.ts";

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Why this record may not be used for this question now, or nothing. */
export function blockedBy(r: MemoryRecord, q: Pick<RecallQuery, "about">, who: Asker, set: MemorySet, now: string): Block | undefined {
  const t = Date.parse(now), about = r.scope.about;
  if (r.org !== who.orgId || set.org !== who.orgId) return "other-company";
  if (r.scope.person !== null && r.scope.person !== who.personId) return "other-person";
  if (r.status !== "active") return "not-active";
  if (Date.parse(r.validity.from) > t || (r.validity.until !== null && Date.parse(r.validity.until) <= t)) return "not-valid";
  if (q.about && about.type !== "always" && !q.about.some((b) => (about.type === "invoice" ? same(about.invoice, b.invoice) : same(about.supplier, b.supplier)))) return "out-of-scope";
  // The version counts too: a set that was released before she changed it doesn't hold the changed one.
  if (!set.records.some((e) => e.id === r.id && e.version === r.version)) return "not-in-the-set";
  return undefined;
}

const COMMON = new Set("the a an and or of to in is it this that for not no on with shop customer supplier never always which who what means mean does".split(" "));
const words = (s: string) => new Set(s.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter((w) => w.length > 1 && !COMMON.has(w)) ?? []);
const textOf = (r: MemoryRecord) => (r.body.kind === "lesson" ? r.body.text : `${r.provenance.words} ${r.body.rule.kind === "no-phrase" ? r.body.rule.phrase : ""}`);
const NARROW = { invoice: 2, supplier: 1, always: 0 };

export function recall(question: RecallQuery, who: Asker, set: MemorySet, records: MemoryRecord[], now: string): Recalled {
  const q = RecallQuery.parse(question), blocked: Recalled["blocked"] = [];
  const allowed = records.filter((r) => q.kinds.includes(r.body.kind)).filter((r) => {
    const why = blockedBy(r, q, who, set, now);
    if (why) blocked.push({ id: r.id, why });
    return !why;
  });
  const asked = words(q.text ?? "");
  const score = (r: MemoryRecord) => [...words(textOf(r))].filter((w) => asked.has(w)).length;
  const ranked = allowed.map((r) => ({ r, s: score(r) })).sort((a, b) => NARROW[b.r.scope.about.type] - NARROW[a.r.scope.about.type] || b.s - a.s || a.r.id.localeCompare(b.r.id));
  let lessons = 0;
  const out = ranked.filter(({ r, s }) => r.body.kind === "correction" || (s > 0 && lessons++ < q.lessons)).map((x) => x.r);
  return { set: { name: set.name, version: set.version }, records: out, blocked };
}
