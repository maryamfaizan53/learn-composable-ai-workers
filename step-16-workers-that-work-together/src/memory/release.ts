// Step 10: releasing memory by hand. The owner's own yes and delete release a set at once (store.ts). This is for the rest:
// adding the lessons a person approved, and going back to an earlier set. Both make a new version; none is ever changed.
import type { Entry, MemorySet } from "../contracts/memory.ts";
import type { CorrectionStore } from "./store.ts";

type Store = Pick<CorrectionStore, "live" | "sets" | "lessons" | "release">;
/** What a release would change, looked at before anyone says yes. `out` can hold something an owner confirmed. */
export type Plan = { on: number; records: Entry[]; in: Entry[]; out: Entry[]; restores?: number };
const has = (xs: Entry[], e: Entry) => xs.some((x) => x.id === e.id && x.version === e.version);
const plan = (live: MemorySet, records: Entry[], restores?: number): Plan => ({ on: live.version, records, in: records.filter((e) => !has(live.records, e)), out: live.records.filter((e) => !has(records, e)), ...(restores === undefined ? {} : { restores }) });

/** The live set with every approved lesson in it, and without the retired ones. */
export async function withLessons(s: Store, orgId: string): Promise<Plan> {
  const live = await s.live(orgId), lessons = await s.lessons(orgId), ids = new Set(lessons.map((l) => l.id));
  return plan(live, [...live.records.filter((e) => !ids.has(e.id)), ...lessons.filter((l) => l.status === "active").map(({ id, version }) => ({ id, version }))]);
}
/** The records of an earlier version. What was deleted, ended or changed since stays away: recall checks each one again. */
export async function backTo(s: Store, orgId: string, version: number): Promise<Plan> {
  const old = (await s.sets(orgId)).find((x) => x.version === version);
  if (!old) throw new Error(`${orgId} has no memory version ${version}`);
  return plan(await s.live(orgId), old.records, version);
}
export async function carryOut(s: Store, orgId: string, p: Plan, o: { by: string; why: string; at: string }): Promise<MemorySet> {
  if (!o.by.trim() || !o.why.trim()) throw new Error("a release needs a person's name and a reason");
  if (!p.in.length && !p.out.length) throw new Error("nothing would change, so nothing was released");
  const set = await s.release(orgId, p.on, { records: p.records, by: o.by, at: o.at, why: o.why, ...(p.restores === undefined ? {} : { restores: p.restores }) });
  if (!set) throw new Error("the memory changed since you looked: look again first");
  return set;
}
