// The memory contract, version 1 (step 10): what the worker may remember, whatever stores it and whatever runtime asks.
// A record says where it came from, who approved it, how long it holds and what happened to it. A set is the released list of
// records a worker version may read. Finding a record never means that it may be used: `blockedBy` decides first, and only
// then does anything get ranked (src/memory/recall.ts).
import { z } from "zod";
import { Org } from "./tenant-envelope.ts";

export const MEMORY_SCHEMA = 1;
/** The one set a manifest can name today. Each company has its own versions of it. */
export const MEMORY_SETS = ["owner-memory"] as const;

/** What a confirmed correction may be. Every kind can only REMOVE an option or a draft: none allows, approves, pays or loosens. */
export const CorrectionRule = z.discriminatedUnion("kind", [
  /** Suppliers: never offer to pay after the bill's own due date (or ask the supplier to accept a later one). */
  z.strictObject({ kind: z.literal("no-late-payment") }),
  /** Suppliers: never offer to ask the supplier for other terms or another date. */
  z.strictObject({ kind: z.literal("no-asking-supplier") }),
  /** Wording: a draft never uses this phrase. */
  z.strictObject({ kind: z.literal("no-phrase"), phrase: z.string().trim().min(2).max(80) }),
]);
export type CorrectionRule = z.infer<typeof CorrectionRule>;

export const Scope = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("invoice"), invoice: z.string().min(1).max(60) }),
  z.strictObject({ type: z.literal("supplier"), supplier: z.string().min(1).max(120) }),
  z.strictObject({ type: z.literal("always") }),
]);
export type Scope = z.infer<typeof Scope>;

const Id = z.string().min(1).max(200), At = z.iso.datetime({ offset: true });
/** Short, plain and without an "@", so it can stand in a trace. */
export const MemoryId = z.string().regex(/^[a-z0-9][a-z0-9-]{1,80}$/);
export const Change = z.strictObject({ version: z.number().int().positive(), what: z.enum(["approved", "ended", "retired"]), by: Id, at: At });
export type Change = z.infer<typeof Change>;

export const MemoryRecord = z
  .strictObject({
    schema: z.literal(MEMORY_SCHEMA),
    id: MemoryId,
    version: z.number().int().positive(),
    org: Org,
    /** `correction`: code enforces it. `lesson`: a hint for a model, never a rule. */
    body: z.discriminatedUnion("kind", [z.strictObject({ kind: z.literal("correction"), rule: CorrectionRule }), z.strictObject({ kind: z.literal("lesson"), text: z.string().min(10).max(300) })]),
    /** Whose it is (null: the whole company's), and what it is about. */
    scope: z.strictObject({ person: Id.nullable(), about: Scope }),
    /** There is no value for an email or a document. */
    provenance: z.strictObject({ source: z.enum(["owner-inbox", "owner-chat", "learned"]), by: Id, words: z.string().min(1).max(500), reference: Id, at: At.nullable(), evidence: z.array(Id) }),
    approval: z.strictObject({ by: Id, at: At }),
    /** `until` null: it holds until a person retires it. Only a lesson may. */
    validity: z.strictObject({ from: At, until: At.nullable() }),
    status: z.enum(["active", "retired"]),
    history: z.array(Change).min(1),
  })
  .superRefine((r, ctx) => {
    const bad = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    const t = (x: string) => Date.parse(x);
    if (r.validity.until && t(r.validity.until) <= t(r.validity.from)) bad("validity", "it ends before it starts");
    if (r.body.kind === "correction") {
      if (!r.scope.person || r.approval.by !== r.scope.person || r.provenance.by !== r.scope.person) bad("approval", "a correction is said, confirmed and owned by one person");
      if (!r.validity.until) bad("validity", "a correction always ends");
      if (r.provenance.source === "learned") bad("provenance", "a correction comes from a person's own words");
    } else {
      if (r.provenance.source !== "learned" || !r.provenance.evidence.length) bad("provenance", "a lesson names what it was learned from");
      if (r.approval.by === r.provenance.by) bad("approval", "whatever proposed a lesson can't approve it");
    }
    if (!r.history.some((h) => h.version === r.version && h.what === "approved")) bad("history", "no line says who approved this version");
  });
export type MemoryRecord = z.infer<typeof MemoryRecord>;

export const Entry = z.strictObject({ id: MemoryId, version: z.number().int().positive() });
export type Entry = z.infer<typeof Entry>;
export const MemorySet = z
  .strictObject({
    schema: z.literal(MEMORY_SCHEMA),
    name: z.enum(MEMORY_SETS),
    org: Org,
    /** 0 is the empty set of a company that has released nothing. */
    version: z.number().int().nonnegative(),
    records: z.array(Entry).max(1000),
    released: z.strictObject({ by: Id, at: At, why: z.string().min(1).max(300), restores: z.number().int().nonnegative().nullable() }).nullable(),
  })
  .superRefine((s, ctx) => {
    if (new Set(s.records.map((r) => r.id)).size !== s.records.length) ctx.addIssue({ code: "custom", path: ["records"], message: "the same record twice" });
    if ((s.version === 0) !== (s.released === null)) ctx.addIssue({ code: "custom", path: ["released"], message: "every release says who made it, and why" });
    if (s.version === 0 && s.records.length) ctx.addIssue({ code: "custom", path: ["records"], message: "nothing has been released" });
  });
export type MemorySet = z.infer<typeof MemorySet>;
export const emptySet = (org: string): MemorySet => ({ schema: MEMORY_SCHEMA, name: "owner-memory", org, version: 0, records: [], released: null });

/** Everything wrong between a set and the records it names, in words. A deleted record is fine: it is simply never recalled. */
export function checkSet(s: MemorySet, records: MemoryRecord[]): string[] {
  return s.records.flatMap((e) => {
    const r = records.find((x) => x.id === e.id);
    if (!r) return [];
    if (r.org !== s.org) return [`${e.id} belongs to another company`];
    return e.version > r.version ? [`${e.id} has no version ${e.version}`] : [];
  });
}

/** Who is asking, from the verified sign-in or the duty's own record; never from the question. */
export type Asker = { orgId: string; personId: string };
export const RecallQuery = z.strictObject({
  kinds: z.array(z.enum(["correction", "lesson"])).min(1),
  /** The bills in question. Left out: everything of this person's, whatever it is about. */
  about: z.array(z.strictObject({ invoice: z.string(), supplier: z.string() })).optional(),
  /** Only ranks, and picks the lessons that share a word with it. It never opens anything. */
  text: z.string().max(2000).optional(),
  /** The most lessons. A correction is never cut: leaving one out would loosen what she ruled out. */
  lessons: z.number().int().min(0).max(10).default(3),
});
export type RecallQuery = z.input<typeof RecallQuery>;
export const BLOCKS = ["other-company", "other-person", "not-active", "not-valid", "out-of-scope", "not-in-the-set"] as const;
export type Block = (typeof BLOCKS)[number];
export type Recalled = { set: Pick<MemorySet, "name" | "version">; records: MemoryRecord[]; blocked: { id: string; why: Block }[] };
