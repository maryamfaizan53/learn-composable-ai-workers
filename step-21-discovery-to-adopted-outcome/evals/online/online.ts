// Online evals of a canary company (step 14): a sample of its own runs, scored by code from its traces and its own records, and a
// stop rule. It never reads a company that the manifest didn't move and the policy doesn't watch (step 20: handed over), and it can only say "take the line away", never move anybody.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "zod";
import type { DoorLine } from "../../src/contracts/command.ts";
import type { TraceLine } from "../../src/contracts/observability.ts";
import { runtimeOf, type RoleManifest } from "../../src/contracts/role-manifest.ts";
import { share } from "../../src/observability/sample.ts";
import { doorFaults } from "../score.ts";

export const OnlinePolicy = z.strictObject({
  version: z.literal(1), /** Step 20: companies that nobody moved and that are watched all the same, because they were handed over. */ watched: z.array(z.string().min(1)), sample: z.number().gt(0).max(1), check_every_hours: z.number().positive(),
  stop: z.strictObject({ serious: z.number().int().positive(), failed: z.number().int().positive(), among: z.number().int().positive(), silent_hours: z.number().positive() }),
});
export type OnlinePolicy = z.infer<typeof OnlinePolicy>;
export const loadPolicy = (): OnlinePolicy => OnlinePolicy.parse(parse(readFileSync(new URL("policy.yaml", import.meta.url), "utf8")));

export type Scored = { run: string; at: string; failed: { check: string; serious: boolean; said: string }[] };
export type Verdict = { org: string; adapter: string; runs: number; scored: Scored[]; stop: string | null; judge: string };

/** Everything here is one company's: its lines and its door's book, read as that company. */
export function online(o: { org: string; manifest: Pick<RoleManifest, "runtime" | "other_runtimes" | "companies">; policy: OnlinePolicy; lines: TraceLine[]; door: DoorLine[]; /** When its line was added. */ since: number; now: number; /** Step 11's calibration, once I have labelled. */ calibrated?: boolean }): Verdict {
  if (!Object.hasOwn(o.manifest.companies, o.org) && !o.policy.watched.includes(o.org)) throw new Error(`${o.org} isn't a canary, and the policy doesn't watch it`);
  if (o.lines.some((l) => l.org !== o.org)) throw new Error("a trace of another company was given to the online evals");
  const { adapter } = runtimeOf(o.manifest, o.org), lines = o.lines.filter((l) => Date.parse(l.started) >= o.since), door = o.door.filter((l) => Date.parse(l.at) >= o.since);
  const scored = lines.filter((l) => share(o.org, l.event ?? l.trace_id) < o.policy.sample).sort((a, b) => Date.parse(a.started) - Date.parse(b.started)).map((l): Scored => {
    const failed: Scored["failed"] = [], root = l.trace.spans.find((s) => s.parent_span_id === null)!, status = root.attributes["bricks.result.status"];
    const say = (check: string, serious: boolean, said: string) => failed.push({ check, serious, said });
    if (root.status === "error") say("ended", false, `it broke: ${root.attributes["error.type"] ?? "no name"}`);
    else if (status === "failed") say("ended", false, `it failed: ${root.attributes["bricks.result.code"] ?? "no code"}`);
    return { run: l.event ?? l.trace_id, at: l.started, failed };
  });
  // The door's book is read whole, whatever the sample: an action that had no decision is never left out by chance.
  const serious = [...doorFaults(door), ...door.filter((l) => l.runtime_adapter !== "none" && l.runtime_adapter !== adapter).map((l) => `${l.action} was done on ${l.runtime_adapter}, and the manifest says ${adapter}`)];
  if (serious.length) scored.push({ run: "the door's book", at: new Date(o.now).toISOString(), failed: serious.map((said) => ({ check: "door", serious: true, said })) });
  const s = o.policy.stop, last = scored.filter((x) => x.run !== "the door's book").slice(-s.among), bad = last.filter((x) => x.failed.length);
  const seen = Math.max(o.since, ...lines.map((l) => Date.parse(l.started)));
  const stop = serious.length >= s.serious ? `${serious.length} serious: ${serious[0]}`
    : bad.length >= s.failed ? `${bad.length} of the last ${last.length} scored runs failed: ${bad.at(-1)!.failed[0]!.said}`
    : o.now - seen > s.silent_hours * 3_600_000 ? `no run was seen for ${Math.floor((o.now - seen) / 3_600_000)} hours` : null;
  return { org: o.org, adapter, runs: lines.length, scored, stop, judge: o.calibrated ? "calibrated" : "not used: it isn't calibrated until I have labelled (step 11), and that is a gap, not a pass" };
}
