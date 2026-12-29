// Step 21: how many corrections people made since a moment, for a pilot's report. A number only: what they said stays in the store.
import type { Query } from "../records/db/types.ts";
export const correctionsSince = async (q: Query, since: string): Promise<number> => Number((await q(`SELECT count(*) AS n FROM corrections WHERE said_at >= $1`, [since])).rows[0]!.n);
