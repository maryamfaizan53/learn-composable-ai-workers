// A pilot at one company (step 21): shadow first, then acting, if the one person named in the outcome contract says go. The moves are
// in the company's own records. authorize() asks for them before each action, and the database marks what is written in shadow, so
// it holds for every worker, on every runtime. A company without a pilot has no row. A pilot that can't be read is in shadow.
import type { Query, TenantDb } from "../records/db/types.ts";
import type { InboxEntry, Records, Task } from "../records/ssor/business.ts";

export type PilotState = "shadow" | "acting" | "ended";
export type PilotMove = { to: PilotState; contract: string; kept: string[]; by: string; reason: string; at: string };
/** What authorize() needs. Null: no pilot here. */
export type PilotFacts = { state: PilotState; kept: readonly string[] } | null;
const iso = (t: unknown) => new Date(t as string).toISOString();

const movesTx = async (q: Query): Promise<PilotMove[]> =>
  (await q(`SELECT * FROM pilot_moves ORDER BY seq`)).rows.map((r: any) => ({ to: r.to_state, contract: r.contract, kept: r.kept, by: r.moved_by, reason: r.reason, at: iso(r.at) }));
export const pilotMoves = (db: TenantDb, org: string): Promise<PilotMove[]> => db.withTenant(org, movesTx);
export async function pilotFacts(db: TenantDb, org: string): Promise<PilotFacts> {
  try {
    const m = (await pilotMoves(db, org)).at(-1);
    return m ? { state: m.to, kept: m.kept } : null;
  } catch { return { state: "shadow", kept: [] }; }
}
const move = (q: Query, m: PilotMove) =>
  q(`INSERT INTO pilot_moves (org_id, id, to_state, contract, kept, moved_by, reason, at) VALUES (current_setting('app.company_id', true), $1, $2, $3, $4, $5, $6, $7)`, [`pilot-${crypto.randomUUID()}`, m.to, m.contract, JSON.stringify(m.kept), m.by, m.reason, m.at]);

type Said = { by: string; reason: string; at: string };
/** Starts a pilot, or brings one back to shadow (the rollback). Before its first duty is confirmed. Anybody at the company may ask for shadow. */
export const toShadow = (db: TenantDb, org: string, x: Said & { contract: string; kept: string[] }): Promise<void> =>
  db.withTenant(org, async (q) => { await move(q, { to: "shadow", ...x }); });

/** The bar as the report worked it out from the records, on this contract. */
export type Bar = { contract: string; met: boolean; why: string[] };
/** The go. Only the person the contract names, only while in shadow, only on the contract the shadow was measured against, only above the bar. */
export const go = (db: TenantDb, org: string, x: Said & { owner: string; bar: Bar }): Promise<{ ok: true } | { ok: false; reason: string }> =>
  db.withTenant(org, async (q) => {
    const now = (await movesTx(q)).at(-1);
    const no = (reason: string) => ({ ok: false as const, reason });
    if (now?.to !== "shadow") return no("there is no shadow here to end");
    if (x.by !== x.owner) return no("only the person named in the outcome contract can say go");
    if (x.bar.contract !== now.contract) return no("the outcome contract changed since the shadow began: that is a new pilot");
    if (!x.bar.met) return no(`the shadow bar isn't met: ${x.bar.why.join("; ")}`);
    await move(q, { to: "acting", contract: now.contract, kept: now.kept, by: x.by, reason: x.reason, at: x.at });
    // What it prepared in shadow is old and nobody saw it. Nothing of it is waiting for a yes now.
    await q(`UPDATE tasks SET status = 'closed' WHERE shadow AND status = 'open'`);
    return { ok: true as const };
  });
/** The pilot is over: the worker does nothing more until there is a new agreement. What stays with people still does. */
export const endPilot = (db: TenantDb, org: string, x: Said): Promise<void> => db.withTenant(org, async (q) => {
  const now = (await movesTx(q)).at(-1);
  if (now) await move(q, { to: "ended", contract: now.contract, kept: now.kept, ...x });
});

/** The records as a person at the company may see them: nothing that was written in shadow. Every page and app for people reads these. */
export function forPeople(r: Records): Records {
  const seen = <T extends Pick<Task | InboxEntry, "shadow">>(x: T) => !x.shadow;
  return {
    ...r,
    openTasks: async (o) => (await r.openTasks(o)).filter(seen),
    inbox: async (o) => (await r.inbox(o)).filter(seen),
    task: async (o, id) => { const t = await r.task(o, id); return t && seen(t) ? t : undefined; },
  };
}
