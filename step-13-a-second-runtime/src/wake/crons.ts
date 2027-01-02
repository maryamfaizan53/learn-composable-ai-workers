// A Cron for each company (my choice 8.3, step 8). Cloudflare tells the worker only which expression fired, so each company has a
// minute of its own within the quarter hour, and that minute names it. The list is the worker's own (TENANT_CLOCKS), never a request's.
import { z } from "zod";
import { TenantClock } from "./schedule.ts";

/** Minute 1 of each quarter belongs to the watch. */
export const WATCH = "1-59/15 * * * *";
const QUARTER_HOURLY = /^(\*|[0-9]|1[0-4])(-59)?\/15 \* \* \* \*$/;

export const CompanyClock = TenantClock.extend({ cron: z.string().regex(QUARTER_HOURLY).refine((c) => c !== WATCH, "that minute belongs to the watch") });
export type CompanyClock = z.infer<typeof CompanyClock>;
/** Two companies on one Cron, or one company on two, is a mistake in the list, and then nobody is served. */
export const CompanyClocks = CompanyClock.array().superRefine((cs, x) => {
  for (const k of ["tenant", "cron"] as const) if (new Set(cs.map((c) => c[k])).size !== cs.length) x.addIssue({ code: "custom", message: `two lines have the same ${k}` });
});

export function companyClocks(json: string | undefined): CompanyClock[] {
  try {
    return CompanyClocks.parse(JSON.parse(json ?? "[]"));
  } catch {
    return [];
  }
}
/** The company this Cron belongs to. None: it isn't a company's. */
export const companyOfCron = (json: string | undefined, cron: string): string | undefined => companyClocks(json).find((c) => c.cron === cron)?.tenant;
