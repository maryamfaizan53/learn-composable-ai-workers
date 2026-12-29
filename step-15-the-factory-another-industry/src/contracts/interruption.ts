// The interruption policy's contract, version 1 (step 8): when one person's phone may ring. Code applies it to a typed result
// (src/inbox/interrupt/decide.ts); a model's "urgent" is one of the inputs and decides nothing.
import { z } from "zod";

export const INTERRUPTION_VERSION = 1;
export const HM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const InterruptionPolicy = z.strictObject({
  version: z.literal(INTERRUPTION_VERSION),
  quiet_hours: z.strictObject({ from: HM, to: HM }),
  /** Interruptions in one day, for this person. Past it, everything waits for the digest. */
  max_a_day: z.number().int().min(0).max(20),
  /** What may break quiet hours: a decision whose time runs out before they end. Nothing else. */
  breaks_quiet_hours: z.enum(["deadline-inside", "never"]),
});
export type InterruptionPolicy = z.infer<typeof InterruptionPolicy>;
export type Interruption = { decision: "interrupt" | "digest" | "quiet"; reason: string; deliverAt: string; /** The day's most was reached: she is told so once. */ capped?: true };
