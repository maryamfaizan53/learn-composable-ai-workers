// Step 9: the corrections record. Only src/memory/ writes `corrections` (migration 031). The company and the person come
// from the verified sign-in; both are set per transaction, and row-level security checks both, so one person's
// corrections are never read as another's, in the same company or in another.
// Step 10 of Part III: every yes, end and delete releases a new version of the company's memory set in the same transaction,
// in her name. Nothing is recalled that isn't in the live set (recall.ts).
import type { Query, TenantDb } from "../records/db/types.ts";
import { emptySet, MEMORY_SCHEMA, MemoryRecord, MemorySet, type Entry } from "../contracts/memory.ts";
import type { ActiveCorrection, Correction, Replay, Scope } from "./schema.ts";

export type Person = { orgId: string; userId: string };
export interface CorrectionStore {
  add(p: Person, c: Correction): Promise<boolean>;
  get(p: Person, id: string): Promise<Correction | undefined>;
  list(p: Person): Promise<Correction[]>;
  /** Pending to active, once. False if it isn't pending. */
  activate(p: Person, id: string, a: { scope: Scope; confirmedAt: string; expiresAt: string; replay: Replay }): Promise<boolean>;
  /** An active one that has ended goes back to pending, so its owner can be asked again. False if it still holds. */
  reopen(p: Person, id: string, now: string): Promise<boolean>;
  /** Deletes the row. */
  remove(p: Person, id: string, at?: string): Promise<boolean>;
  /** The live set of a company: its highest version, or the empty one. */
  live(orgId: string): Promise<MemorySet>;
  sets(orgId: string): Promise<MemorySet[]>;
  /** A release by a person's own hand (release.ts). `on` is the version they looked at: if it moved, nothing is released. */
  release(orgId: string, on: number, r: Release): Promise<MemorySet | undefined>;
  /** What the worker learned about how this company works, and a person approved. */
  lessons(orgId: string): Promise<MemoryRecord[]>;
}
export type Release = { records: Entry[]; by: string; at: string; why: string; restores?: number };

/** One of her confirmed corrections as a memory record. It throws on one that doesn't hold, so a rule of hers is never skipped in silence. */
export const asRecord = (orgId: string, c: ActiveCorrection): MemoryRecord =>
  MemoryRecord.parse({
    schema: MEMORY_SCHEMA, id: c.id, version: c.version, org: orgId, body: { kind: "correction", rule: c.rule }, scope: { person: c.provenance.userId, about: c.scope },
    provenance: { source: c.provenance.via === "chat" ? "owner-chat" : "owner-inbox", by: c.provenance.userId, words: c.provenance.words, reference: c.provenance.messageId, at: c.provenance.saidAt, evidence: [] },
    approval: { by: c.provenance.userId, at: c.confirmedAt }, validity: { from: c.confirmedAt, until: c.expiresAt }, status: "active", history: c.history,
  });

const next = (s: MemorySet, r: Release): MemorySet => MemorySet.parse({ ...s, version: s.version + 1, records: r.records, released: { by: r.by, at: r.at, why: r.why, restores: r.restores ?? null } });
const without = (s: MemorySet, id: string) => s.records.filter((e) => e.id !== id);
const nextVersion = (c: Pick<Correction, "version" | "history">) => (c.history.length ? c.version + 1 : c.version);

export function createMemoryCorrectionStore(): CorrectionStore {
  const rows = new Map<string, Correction>();
  const released = new Map<string, MemorySet[]>();
  const sets = (orgId: string) => released.get(orgId) ?? [];
  const live = (orgId: string) => sets(orgId).at(-1) ?? emptySet(orgId);
  const push = (orgId: string, r: Release) => { const s = next(live(orgId), r); released.set(orgId, [...sets(orgId), s]); return s; };
  const k = (p: Person, id = "") => JSON.stringify([p.orgId, p.userId]) + id;
  return {
    async add(p, c) {
      if (rows.has(k(p, c.id))) return false;
      rows.set(k(p, c.id), structuredClone(c));
      return true;
    },
    async get(p, id) {
      return structuredClone(rows.get(k(p, id)));
    },
    async list(p) {
      return structuredClone([...rows].filter(([key]) => key.startsWith(k(p))).map(([, c]) => c));
    },
    async activate(p, id, a) {
      const c = rows.get(k(p, id));
      if (!c || c.status !== "pending") return false;
      const version = nextVersion(c);
      Object.assign(c, structuredClone(a), { status: "active", version, history: [...c.history, { version, what: "approved", by: p.userId, at: a.confirmedAt }] });
      push(p.orgId, { records: [...without(live(p.orgId), id), { id, version }], by: p.userId, at: a.confirmedAt, why: `she confirmed ${id}` });
      return true;
    },
    async reopen(p, id, now) {
      const c = rows.get(k(p, id));
      if (!c || c.status !== "active" || Date.parse(c.expiresAt!) > Date.parse(now)) return false;
      Object.assign(c, { status: "pending", scope: null, confirmedAt: null, expiresAt: null, replay: null, history: [...c.history, { version: c.version, what: "ended", by: p.userId, at: now }] });
      push(p.orgId, { records: without(live(p.orgId), id), by: p.userId, at: now, why: `${id} ended, and she is asked again` });
      return true;
    },
    async remove(p, id, at = new Date().toISOString()) {
      if (!rows.delete(k(p, id))) return false;
      if (live(p.orgId).records.some((e) => e.id === id)) push(p.orgId, { records: without(live(p.orgId), id), by: p.userId, at, why: `she deleted ${id}` });
      return true;
    },
    live: async (orgId) => structuredClone(live(orgId)),
    sets: async (orgId) => structuredClone(sets(orgId)),
    release: async (orgId, on, r) => (live(orgId).version === on ? push(orgId, r) : undefined),
    lessons: async () => [],
  };
}

const iso = (x: unknown) => (x ? new Date(x as string).toISOString() : null);
const row = (r: any): Correction => ({
  id: r.id, rule: r.rule, status: r.status, scope: r.scope, about: { invoice: r.invoice, supplier: r.supplier },
  provenance: { userId: r.user_id, words: r.words, via: r.said_via, messageId: r.message_id, saidAt: iso(r.said_at)!, taskId: r.task_id },
  confirmedAt: iso(r.confirmed_at), expiresAt: iso(r.expires_at), replay: r.replay, version: r.version, history: r.history,
});

const setOf = (r: any): MemorySet => MemorySet.parse({ schema: MEMORY_SCHEMA, name: r.name, org: r.org_id, version: r.version, records: r.records, released: { by: r.released_by, at: iso(r.released_at), why: r.why, restores: r.restores } });
const SETS = `SELECT * FROM memory_sets WHERE org_id = $1 ORDER BY version DESC`;
const liveIn = async (q: Query, orgId: string) => { const r = (await q(`${SETS} LIMIT 1`, [orgId])).rows[0]; return r ? setOf(r) : emptySet(orgId); };
/** One release at a time for a company; the lock ends with the transaction. */
async function releaseIn(q: Query, orgId: string, make: (s: MemorySet) => Release | undefined): Promise<MemorySet | undefined> {
  await q(`SELECT pg_advisory_xact_lock(hashtext('memory:' || $1))`, [orgId]);
  const old = await liveIn(q, orgId), r = make(old);
  if (!r) return undefined;
  const s = next(old, r);
  await q(`INSERT INTO memory_sets (org_id, version, records, released_by, released_at, why, restores) VALUES ($1, $2, $3, $4, $5, $6, $7)`, [orgId, s.version, JSON.stringify(s.records), r.by, r.at, r.why, r.restores ?? null]);
  return s;
}

export function createNeonCorrectionStore(db: TenantDb): CorrectionStore {
  const as = <T>(p: Person, work: (q: Query) => Promise<T>) =>
    db.withTenant(p.orgId, async (q) => {
      await q(`SELECT set_config('app.user_id', $1, true)`, [p.userId]);
      return work(q);
    });
  return {
    add: (p, c) =>
      as(p, async (q) => (await q(
        `INSERT INTO corrections (org_id, user_id, id, rule, words, said_via, message_id, said_at, task_id, invoice, supplier)
         VALUES (current_setting('app.company_id', true), current_setting('app.user_id', true), $1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT DO NOTHING RETURNING id`,
        [c.id, JSON.stringify(c.rule), c.provenance.words, c.provenance.via, c.provenance.messageId, c.provenance.saidAt, c.provenance.taskId, c.about.invoice, c.about.supplier])).rows.length === 1),
    get: (p, id) => as(p, async (q) => { const r = (await q(`SELECT * FROM corrections WHERE id = $1`, [id])).rows[0]; return r && row(r); }),
    list: (p) => as(p, async (q) => (await q(`SELECT * FROM corrections ORDER BY said_at, id`)).rows.map(row)),
    activate: (p, id, a) =>
      as(p, async (q) => {
        const c = (await q(`SELECT version, history FROM corrections WHERE id = $1 AND status = 'pending' FOR UPDATE`, [id])).rows[0] as Pick<Correction, "version" | "history"> | undefined;
        if (!c) return false;
        const version = nextVersion(c), at = new Date(a.confirmedAt).toISOString();
        await q(`UPDATE corrections SET status = 'active', scope = $2, confirmed_at = $3, expires_at = $4, replay = $5, version = $6, history = $7 WHERE id = $1`,
          [id, JSON.stringify(a.scope), a.confirmedAt, a.expiresAt, JSON.stringify(a.replay), version, JSON.stringify([...c.history, { version, what: "approved", by: p.userId, at }])]);
        await releaseIn(q, p.orgId, (s) => ({ records: [...without(s, id), { id, version }], by: p.userId, at, why: `she confirmed ${id}` }));
        return true;
      }),
    reopen: (p, id, now) =>
      as(p, async (q) => {
        const at = new Date(now).toISOString();
        const gone = (await q(`UPDATE corrections SET status = 'pending', scope = NULL, confirmed_at = NULL, expires_at = NULL, replay = NULL, history = history || jsonb_build_array(jsonb_build_object('version', version, 'what', 'ended', 'by', user_id, 'at', $3::text))
          WHERE id = $1 AND status = 'active' AND expires_at <= $2 RETURNING id`, [id, now, at])).rows.length === 1;
        if (gone) await releaseIn(q, p.orgId, (s) => ({ records: without(s, id), by: p.userId, at, why: `${id} ended, and she is asked again` }));
        return gone;
      }),
    remove: (p, id, at = new Date().toISOString()) =>
      as(p, async (q) => {
        const gone = (await q(`DELETE FROM corrections WHERE id = $1 RETURNING id`, [id])).rows.length === 1;
        if (gone) await releaseIn(q, p.orgId, (s) => (s.records.some((e) => e.id === id) ? { records: without(s, id), by: p.userId, at, why: `she deleted ${id}` } : undefined));
        return gone;
      }),
    live: (orgId) => db.withTenant(orgId, (q) => liveIn(q, orgId)),
    sets: (orgId) => db.withTenant(orgId, async (q) => (await q(SETS, [orgId])).rows.map(setOf).reverse()),
    release: (orgId, on, r) => db.withTenant(orgId, (q) => releaseIn(q, orgId, (s) => (s.version === on ? r : undefined))),
    lessons: (orgId) =>
      db.withTenant(orgId, async (q) => {
        const rows = (await q(`SELECT m.*, c.proposed_by, c.created_at AS said_at FROM memory m JOIN lesson_candidates c ON c.company_id = m.company_id AND c.id = m.candidate_id WHERE m.company_id = $1 ORDER BY m.id, m.version`, [orgId])).rows as any[];
        const history = (id: string) => rows.filter((r) => r.id === id).map((r) => ({ version: r.version, what: "approved", by: r.approved_by, at: iso(r.approved_at) }));
        // The newest version of each. One that breaks the contract isn't used: a lesson is only a hint, so nothing gets looser.
        return rows.filter((r) => !rows.some((x) => x.id === r.id && x.version > r.version)).flatMap((r) => {
          const p = MemoryRecord.safeParse({ schema: MEMORY_SCHEMA, id: r.id, version: r.version, org: r.company_id, body: { kind: "lesson", text: r.text }, scope: { person: null, about: { type: "always" } },
            provenance: { source: "learned", by: r.proposed_by, words: r.text, reference: r.candidate_id, at: iso(r.said_at), evidence: r.evidence }, approval: { by: r.approved_by, at: iso(r.approved_at) }, validity: { from: iso(r.approved_at), until: null }, status: r.status, history: history(r.id) });
          return p.success ? [p.data] : [];
        });
      }),
  };
}
