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
| Where the traces are stored | **TO WRITE** | **TO WRITE** | **TO WRITE** | Me |
| Share of ordinary runs kept | **TO WRITE** | **TO WRITE** | **TO WRITE** | Me |
| How long each data class is kept | **TO WRITE** | **TO WRITE** | **TO WRITE** | Me |
| Two SLOs and their thresholds | **TO WRITE** | **TO WRITE** | **TO WRITE** | Me |

## Reflection

**TO WRITE**
