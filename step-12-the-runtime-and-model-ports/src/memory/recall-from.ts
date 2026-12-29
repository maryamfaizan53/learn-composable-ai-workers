// Step 10: the one way to ask the memory, whichever runtime asks. The asker comes from the verified sign-in or the duty's
// record, the set from the worker's manifest, and what came back is told, so that the run's trace can name it.
import { emptySet, type Asker, type Recalled, type RecallQuery } from "../contracts/memory.ts";
import { JOB } from "../role/job.ts";
import { recall } from "./recall.ts";
import type { ActiveCorrection } from "./schema.ts";
import { asRecord, type CorrectionStore } from "./store.ts";

export async function recallFrom(store: Pick<CorrectionStore, "list" | "live" | "lessons">, question: RecallQuery, who: Asker, now: string, told: (r: Recalled) => void = () => {}): Promise<Recalled> {
  const set = JOB.manifest.memory.set ? await store.live(who.orgId) : emptySet(who.orgId);
  const mine = question.kinds.includes("correction") ? (await store.list({ orgId: who.orgId, userId: who.personId })).filter((c): c is ActiveCorrection => c.status === "active") : [];
  const lessons = question.kinds.includes("lesson") ? await store.lessons(who.orgId) : [];
  const r = recall(question, who, set, [...mine.map((c) => asRecord(who.orgId, c)), ...lessons], now);
  told(r);
  return r;
}
