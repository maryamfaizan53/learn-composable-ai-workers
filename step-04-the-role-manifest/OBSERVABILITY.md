# Observability

What every run of the worker leaves behind, who may read it, and what raises an alert. The policy itself is data: `src/observability/policy.ts`, checked against `src/contracts/observability.ts`. Which values are my choice and which are provisional is in `NOTES.md`.

## The path of a trace

1. `tracer.ts` makes one trace for each run: a root span for the wake, a child for each model call and each source read.
2. `redact.ts` masks secrets, card numbers, emails, phone numbers and the company's private words. Prompts, answers and tool results are never put in a span, and a span with an attribute nobody declared is refused.
3. `sample.ts` decides. Errors, refusals, safety cases, evals, alerts and runs that acted are always kept.
4. `export.ts` writes one line. A failure is counted and never reaches the run.
5. `store.ts` is the only file that knows the store, which is Cloudflare Workers Logs.

## Who reads

- **The company's owner:** `GET /traces`, with `?case=` or `?event=` for an explanation. The company comes from the sign-in, never from the address.
- **An operator:** `GET /admin/traces?company=&why=` with the admin token. The read is written in that company's audit log first. If that fails, nothing is read.
- **Staff:** nobody.

Anyone who can open the Cloudflare account can also see the lines in Cloudflare's dashboard. The worker can't stop or record that.

## Service levels and alerts

A check runs every 15 minutes (`watch.ts`). It compares what should have run, from the duties and the event store, with the traces that are there.

| Alert | Means | First thing to do |
| --- | --- | --- |
| `missed-duty` | A duty's time passed and its run isn't there | Look at the last tick in the logs, then the duty's own row. The next tick runs a missed duty |
| `missing-trace` | A run happened and left no trace | Look for `trace-export` lines: they name the error |
| `cannot-check` | The traces couldn't be read | Check the read token and Cloudflare's status |

An alert goes to the founder's WhatsApp number and to the logs.

## Limits of this store

- A line is kept up to 7 days. No shorter time and no time per kind of run can be set.
- One company's lines can't be deleted on request. They go when their 7 days are over.
- A line can be 256 KB. A longer trace isn't written, and it counts as a failed export.

## Before the first deploy

- A secret `OBSERVABILITY_READ_TOKEN`: a Cloudflare API token that may only read Workers Observability. Without it, reading and the watch's trace check say that they aren't configured. Writing needs no key.
- `CLOUDFLARE_ACCOUNT_ID`, which the worker already uses.

## On my own computer

`npm run traces` builds a dashboard from a simulated day with scripted answers. `dashboard.png` is one of those: its times and its $0 cost aren't a model's.
