// What the close worker hands over, version 1 (step 16). The envelope around it is run-result.ts's, the same for every worker.
import { z } from "zod";

export const CloseResult = z.strictObject({
  kind: z.literal("close-item"), month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), item: z.string().min(1).max(200),
  task: z.string().min(1).max(200), revision: z.number().int().positive(), handoff: z.string().min(1).max(200),
});
export type CloseResult = z.infer<typeof CloseResult>;
