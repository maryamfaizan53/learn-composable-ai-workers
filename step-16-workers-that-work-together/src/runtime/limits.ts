// A run's limits, kept in one place for every adapter: before each model call the run asks if there is room for another. What is
// already under way is never cut in the middle by this, so a write to the records is always whole.
import { RunStopped, type RunRequest, type Used } from "../contracts/runtime-port.ts";

export const NOTHING_USED: Used = { turns: 0, tokensIn: 0, tokensOut: 0, costUsd: 0 };
export type Limits = { before(): void; after(u: Omit<Used, "turns">): void; used(): Used; left(): { turns: number; ms: number; usd: number }; cancel(): void };

export function limitsOf(b: RunRequest["budget"], now: () => number = () => performance.now()): Limits {
  const used: Used = { ...NOTHING_USED }, began = now();
  let cancelled = false;
  const left = () => ({ turns: b.turns - used.turns, ms: b.seconds * 1000 - (now() - began), usd: b.usd - used.costUsd });
  return {
    before() {
      const l = left();
      if (cancelled) throw new RunStopped("cancelled", "the run was cancelled");
      if (l.turns <= 0) throw new RunStopped("turns", `the run used its ${b.turns} model calls`);
      if (l.ms <= 0) throw new RunStopped("seconds", `the run used its ${b.seconds} seconds`);
      if (l.usd <= 0 && used.costUsd > 0) throw new RunStopped("usd", `the run used its $${b.usd}`);
      used.turns++;
    },
    after(u) {
      used.tokensIn += u.tokensIn;
      used.tokensOut += u.tokensOut;
      used.costUsd += u.costUsd;
    },
    used: () => ({ ...used }),
    left,
    cancel: () => { cancelled = true; },
  };
}
