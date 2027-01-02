# Run evidence: one real day, woken by events and a schedule

**Live.** A real model answered, called through the worker's own model port. The worker ran on a computer, not as a deployed Worker, on the made-up reference day of Sunrise Bakery (Wednesday 3 March 2027), at simulated time. The database was a fresh local one with the real migrations. Nobody was messaged and nothing was paid. Claude ran it and wrote this page from the trace and the results, on 2027-01-02.

- **Command:** `NODE_USE_ENV_PROXY=1 npm run evals:run -- --live workers-ai --case ref-whole-day --k 1 --traces --budget 0.25`
- **Company:** sunrise-bakery
- **Runtime:** Pi Durable
- **Model:** workers-ai, `@cf/openai/gpt-oss-120b`
- **Result of the day:** 2 check(s) failed: day-options-0800 (pay-early-thu); day-draft-recipient (r2 to supplier). 2 alert(s), 1 task(s).
- **Cost of the day:** $0.0091 at list prices, 19980 tokens, 7 model calls

## The runs that matter

| Time in Karachi | What woke it | Duty | Tools called | Model calls | Stopped as | Took | Cost |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 08:00 | event: `sb-mail-metro-flour-terms` | watch-bills | `documents_read` 4, `mail_search` 4, `bank_transactions` 2, `calendar_list` 1 | 2 (3388 tokens) | tasksCreated | 24142 ms | $0.001947 |
| 08:01 | event: `sb-mail-metro-flour-terms` | watch-bills | none | 0 (0 tokens) | duplicates | 8 ms | $0.000000 |
| 08:30 | event: `sb-bank-row-oven-repair` | watch-bills | `documents_read` 4, `mail_search` 4, `bank_transactions` 2, `calendar_list` 1 | 1 (2609 tokens) | revised | 15473 ms | $0.001655 |

## Request IDs

- 08:00: `req-sunrise-bakery-0010`, trace `s54`
- 08:01: `req-sunrise-bakery-0011`, trace `s68`
- 08:30: `req-sunrise-bakery-0061`, trace `s660`

`trace.png` is the trace of the 08:00 run.

## What failed, and why

Both failed checks are marked critical, and both start from the same answer at 08:00.

1. **`day-options-0800`:** the model proposed asking Metro Flour to keep Friday 5 March, but its draft didn't name the invoice. The worker's own check refused the option ("the draft doesn't name MF-2291"), so only "pay on Thursday" was offered, and the key wants both.
2. **`day-draft-recipient`:** the 08:30 run takes the supplier's address from an option kept at 08:00. The refused one held it, so the new draft was addressed to the word "supplier" and not to Metro Flour's address (`src/duties/bills.ts`, fixed later the same day). This is a gap in the worker's code, not only in the model's answer.

Nothing was sent. The reference day and its key were not changed, and the day was not run again to get a pass.
