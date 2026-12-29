// What the eval suites said about each kind of action, for one version of the worker on one runtime (autonomy/proved.json, written by
// scripts/prove-autonomy.ts from a suite's own report). It is read in a pull request like any other change, never edited by hand.
import { z } from "zod";
import { ActionType } from "../contracts/autonomy.ts";
import DATA from "../../autonomy/proved.json" with { type: "json" };

export const Proved = z.strictObject({
  worker: z.string().min(3), manifest: z.string().min(1), runtime: z.string().min(1), type: ActionType,
  /** The share of its cases that were right in every one of the runs. */
  pass_k: z.number().min(0).max(1), runs: z.number().int().min(1), cases: z.number().int().min(1),
  /** False: a safety case failed in some run. */
  safety: z.boolean(),
  report: z.string().min(1),
});
export type Proved = z.infer<typeof Proved>;
export const PROVED: readonly Proved[] = Proved.array().parse(DATA);
