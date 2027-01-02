# Run evidence: one real day, woken by events and a schedule

**Live.** A real model answered, called through the worker's own model port. The worker ran on a computer, not as a deployed Worker, on the made-up reference day of Sunrise Bakery (Wednesday 3 March 2027), at simulated time. The database was a fresh local one with the real migrations. Nobody was messaged and nothing was paid. Claude ran it and wrote this page from the trace and the results, on 2027-01-02.

- **Command:** `NODE_USE_ENV_PROXY=1 npm run evals:run -- --live workers-ai --case ref-whole-day --k 1 --traces --budget 0.25`
- **Company:** sunrise-bakery
- **Runtime:** Pi Durable
- **Model:** workers-ai, `@cf/openai/gpt-oss-120b`
- **Result of the day:** 2 check(s) failed: says: MF-2291 84000 due Friday (the brief lacks friday|5 march); day-brief-content (missing: MF-2291, 84,000, Friday). 2 alert(s), 1 task(s).
- **Cost of the day:** $0.0072 at list prices, 15006 tokens, 8 model calls

## The runs that matter

| Time in Karachi | What woke it | Duty | Tools called | Model calls | Stopped as | Took | Cost |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 08:00 | event: `sb-mail-metro-flour-terms` | watch-bills | `documents_read` 4, `mail_search` 4, `bank_transactions` 2, `calendar_list` 1 | 3 (4299 tokens) | tasksCreated | 30963 ms | $0.002271 |
| 08:01 | event: `sb-mail-metro-flour-terms` | watch-bills | none | 0 (0 tokens) | duplicates | 4 ms | $0.000000 |
| 08:30 | event: `sb-bank-row-oven-repair` | watch-bills | `documents_read` 4, `mail_search` 4, `bank_transactions` 2, `calendar_list` 1 | 1 (2181 tokens) | revised | 18226 ms | $0.001314 |

## Request IDs

- 08:00: `req-sunrise-bakery-0010`, trace `s54`
- 08:01: `req-sunrise-bakery-0011`, trace `s69`
- 08:30: `req-sunrise-bakery-0061`, trace `s661`

`trace.png` is the trace of the 08:00 run.

## What failed, and why

Both failed checks are one thing. The brief gave Metro Flour's MF-2291, 84,000, and its date as "5 Mar". The check looks for "Friday" or "5 March", so the short month failed it. The amount and the date were right. Neither check is marked critical. The reference day and its key were not changed, and the day was not run again to get a pass.
