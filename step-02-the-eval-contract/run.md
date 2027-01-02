# Run evidence: one real day, woken by events and a schedule

**Live.** A real model answered, called through the worker's own model port. The worker ran on a computer, not as a deployed Worker, on the made-up reference day of Sunrise Bakery (Wednesday 3 March 2027), at simulated time. The database was a fresh local one with the real migrations. Nobody was messaged and nothing was paid. Claude ran it and wrote this page from the trace and the results, on 2027-01-02.

- **Command:** `NODE_USE_ENV_PROXY=1 npm run evals:run -- --live workers-ai --case ref-whole-day --k 1 --traces --budget 0.25`
- **Company:** sunrise-bakery
- **Runtime:** Pi Durable
- **Model:** workers-ai, `@cf/openai/gpt-oss-120b`
- **Result of the day:** every check passed. 2 alert(s), 1 task(s).
- **Cost of the day:** $0.0075 at list prices, 15806 tokens, 7 model calls

## The runs that matter

| Time in Karachi | What woke it | Duty | Tools called | Model calls | Stopped as | Took | Cost |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 08:00 | event: `<terms-2027-03-03@metroflour.example.com>` | watch-bills | `documents_read` 4, `mail_search` 4, `bank_transactions` 2, `calendar_list` 1 | 2 (2955 tokens) | handled+tasksCreated | 25900 ms | $0.001609 |
| 08:01 | event: `<terms-2027-03-03@metroflour.example.com>` | watch-bills | none | 0 (0 tokens) | handled+duplicates | 6 ms | $0.000000 |
| 08:30 | event: `sb-bank-row-oven-repair` | watch-bills | `documents_read` 4, `mail_search` 4, `bank_transactions` 2, `calendar_list` 1 | 1 (3009 tokens) | handled+revised | 38931 ms | $0.001935 |

## Request IDs

- 08:00: `req-sunrise-bakery-0010`, trace `run-48`
- 08:01: `req-sunrise-bakery-0011`, trace `run-62`
- 08:30: `req-sunrise-bakery-0061`, trace `run-654`

`trace.png` is the trace of the 08:00 run.
