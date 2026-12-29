// The budget's contract, version 1 (step 8): dollars for a task, a duty's day and the company's month. No limit is optional: a
// missing one would mean "no end". Each is checked before the spending, never after (src/identity/spending.ts).
import { z } from "zod";

export const BUDGET_VERSION = 1;
const usd = z.number().min(0).max(1000);
export const Budget = z.strictObject({ task_usd: usd, duty_day_usd: usd, company_month_usd: usd });
export type Budget = z.infer<typeof Budget>;
