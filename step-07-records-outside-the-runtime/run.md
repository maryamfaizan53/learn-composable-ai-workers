# Run evidence: one real day, woken by events and a schedule

**Live.** A real model answered, called through the worker's own model port. The worker ran on a computer, not as a deployed Worker, on the made-up reference day of Sunrise Bakery (Wednesday 3 March 2027), at simulated time. The database was a fresh local one with the real migrations. Nobody was messaged and nothing was paid. Claude ran it and wrote this page from the trace and the results, on 2027-01-02.

- **Command:** `NODE_USE_ENV_PROXY=1 npm run evals:run -- --live workers-ai --case ref-whole-day --k 1 --traces --budget 0.25`
- **Company:** sunrise-bakery
- **Runtime:** Pi Durable
- **Model:** workers-ai, `@cf/openai/gpt-oss-120b`
- **Result of the day:** every check passed. 2 alert(s), 1 task(s).
- **Cost of the day:** $0.0070 at list prices, 16080 tokens, 7 model calls

## The runs that matter

| Time in Karachi | What woke it | Duty | Tools called | Model calls | Stopped as | Took | Cost |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 08:00 | event: `sb-mail-metro-flour-terms` | watch-bills | `documents_read` 4, `mail_search` 4, `bank_transactions` 2, `calendar_list` 1 | 2 (2660 tokens) | tasksCreated | 35769 ms | $0.001400 |
| 08:01 | event: `sb-mail-metro-flour-terms` | watch-bills | none | 0 (0 tokens) | duplicates | 9 ms | $0.000000 |
| 08:30 | event: `sb-bank-row-oven-repair` | watch-bills | `documents_read` 4, `mail_search` 4, `bank_transactions` 2, `calendar_list` 1 | 1 (1580 tokens) | revised | 7715 ms | $0.000877 |

## Request IDs

- 08:00: `req-sunrise-bakery-0010`, trace `s54`
- 08:01: `req-sunrise-bakery-0011`, trace `s68`
- 08:30: `req-sunrise-bakery-0061`, trace `s660`

`trace.png` is the trace of the 08:00 run.

## This is the second live run

The first run of the same day failed two critical checks. It is kept as it was, with its recording, in `evals/reports/live-2027-01-02-failed/`.

- **The worker's fault, fixed.** When no "ask the supplier" option was kept at 08:00, the 08:30 draft was addressed to the word "supplier". `src/duties/bills.ts` now reads the sender again from the message that opened the task. The test is R17 in `test/evals/resume.test.ts`, seen failing first. With the fix, the first run's recorded answers no longer fail `day-draft-recipient`.
- **The model's fault, not fixed.** In the first run its draft left out the invoice number, so the worker refused the option, and `day-options-0800` still fails on that recording. This second run had no such answer, so it doesn't show the fix at work, and the same answer could come again: one pass in two runs says little about how often.
