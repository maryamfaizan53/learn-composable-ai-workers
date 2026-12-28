# Step 03 notes

Hours: **TO WRITE**

## Where the traces go today (Claude's findings, 28 December 2026)

Read from the code at the start of this step. Nothing was changed for it.

- **The deployed worker writes no spans.** Step 2's spans are built in one place, `evals/adapters/pi-durable.ts`, and only while an eval runs. `--traces` writes them to `traces/`, which git ignores.
- **The worker writes log lines instead,** with `console.log`: counts, statuses and error names. Only the `free` mode turns on Cloudflare's own logs (`observability: { enabled: true }` in `cloudflare.config.ts`).
- **The runtime keeps things my spans don't have.** Pi stores each conversation in its Durable Object: the prompts, the answers and the tool results. Those hold customer data, so they stay out of the spans.
- **No span names its task yet.** `bricks.case_id` is empty on all 666 spans of the reference day, so the 07:30, 08:00 and 08:30 wakes can't be linked. `explainCase` needs it.
- **One size, measured on scripted answers:** the whole reference day of one company is 63 runs, 666 spans and about 0.29 MB as JSON.

What could carry a secret or personal data:

| Where | Why |
| --- | --- |
| `bricks.event_id`, `bricks.case_id` | They hold source IDs, such as `sb-doc-mf-2291`. A real mail or bank ID could name a person |
| `bricks.user_id` | The worker's own ID today. In a request from a person it is that person's ID |
| `error.type` | A name only today. It must never become the error's message, which can quote a value |
| `gen_ai.request.model`, `gen_ai.tool.name` | Safe while they are names from our own lists |
| Log line of the browser (`path`) | A portal's path can hold an account or invoice number |
| Log lines in `src/auth/better-auth.ts` | They print the error's message, which can quote a database value |

## Decisions

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| Where the traces are stored | (a) Cloudflare's own system; (b) my own database; (c) an outside observability product | "Cloudflare ka system". Why: **TO WRITE** | **TO WRITE** | Me |
| Share of ordinary runs kept | from 0 to 100 percent; errors, refusals, safety cases and runs that acted are always kept | "ok 100% rakhein" (I asked for a recommendation first). Why: **TO WRITE** | **TO WRITE** | Me |
| How long each data class is kept | one number of days for each kind of run | "2,3 din", then "din brha dain". The number: **TO WRITE** | **TO WRITE** | Me |
| Two SLOs and their thresholds | brief on time, every run has a trace, time from event to decision, cost per company, or another | "subah ka brief waqt par" and "har run ka trace mila". The thresholds: **TO WRITE** | **TO WRITE** | Me |

### Provisional, Claude's, so the build could go on

Not my design call until I say so. Each is one value in `src/observability/policy.ts`.

| What | Value now | Why that value | To decide |
| --- | --- | --- | --- |
| Days kept | 7 for ordinary runs, errors and runs that acted | The most Cloudflare Workers Logs keeps today. There is no setting for less, and none per kind of run | A number. More than 7 needs another store beside this one |
| Brief on time | There by 07:40, every day | 10 minutes after the duty's 07:30 | How late is too late, and how many misses are allowed |
| Every run has a trace | Within 10 minutes, every run | The same limit, so one check does both | The same two questions |
| Who is alerted | The founder's WhatsApp number, and a log line | It is the only operator channel the worker has | Who, and on which channel |

### Claude's challenge to these choices

Questions for me, not answers.

- Anyone with access to the Cloudflare account can see every company's traces in the dashboard, and Cloudflare doesn't tell my worker who looked. My `/admin/traces` writes down who read and why, but the dashboard goes round it. Who has that access, and what do I tell a customer's security reviewer?
- When a customer leaves, their traces stay up to 7 days, because this store can't delete one company's lines. Can my contract say that?
- With 100 percent kept, what happens at ten times the companies? The free plan takes 0.5 GB of log lines a day, and the scripted reference day is about 0.29 MB for one company.
- A trace is written on the same system that runs the worker. If Cloudflare is down, the worker, its traces and the watch are down together. Who notices?

## Reflection

**TO WRITE**
