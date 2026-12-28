# Step 1 inventory: Ledger Desk's worker as bricks

> Drafted by Claude, 27 December 2026, from the code. I reviewed seven rows on 28 December 2026 with AI help, a static review: five clean and two leaks (`NOTES.md`, *Inventory rows: my review*). I changed one, `src/models/`. The other rows are not reviewed. A folder row covers every file in it except those with their own row above.

## Least sure, check these first

1. `src/models/` as clean: the port's public type is Pi's own `Models`.
2. `src/worker/index.ts` as one row: it is over 900 lines and holds channels, Workflows, crons and the Pi host together.
3. `src/triggers/approval-wait.ts`: a real leak in the code, but the deployed worker doesn't use it.
4. `src/dsor/` and `src/policy/` as two doors: the bootcamp wants one door (step 7).
5. `src/browser/` as clean, with `agents/browser` inside it.

## The table

| File or folder | Brick | Status | What leaks (quoted) or what it is | Fixed in step |
| --- | --- | --- | --- | --- |
| `src/duties/level0.ts` | duties / runtime | leaks | `import { AssistantEntry, createRegistry, defineExtension, defineTool, Harness } from "@earendil-works/pi-durable";` (runtime import). The morning brief's whole loop, its four source tools and its turn, time and cost limits are written straight onto Pi | 12 (loop), 6 (tools), 4 (budget) |
| `src/pi/worker.ts` | runtime | leaks | `import { AssistantEntry, createRegistry, defineExtension, defineTool, Harness } from "@earendil-works/pi-durable";` (runtime import). Academy demo worker; used only by `scripts/live.ts` and `scripts/golden.ts` | 12 |
| `src/pi/udhaar-worker.ts` | runtime / channels / tools | leaks | `import { AssistantEntry, createRegistry, defineExtension, defineTool, Harness } from "@earendil-works/pi-durable";` (runtime import). It also holds the plain haan or nahi handling, which is channel logic any runtime would need | 12 (loop), 6 (tools) |
| `src/worker/index.ts` | process engine / channels / runtime | leaks | `import type { Wake } from "@earendil-works/pi-durable";` and `import { openDurableObjectSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/cloudflare";` (runtime import). Also memory in the runtime's own store: `storage: await openDurableObjectSqliteStorage(this.ctx.storage)` keeps each WhatsApp conversation in Pi's own tables, and `onWake: (wake: Wake) => ...` arms the alarm from Pi's wake | 12 (host), 10 (conversation) |
| `src/triggers/approval-wait.ts` | event intake / runtime | leaks | `import { createRegistry, defineExtension, defineSignal, defineTask, Harness, type Wake } from "@earendil-works/pi-durable";` (runtime import). Also a pending decision in the runtime's session: `status: "sleeping", signals: [Approval.key(approvalKey(task.input))]`. The deployed worker doesn't import it today: only tests and two scripts do. The real decision waits in Neon | 8 (decision), 12 (import) |
| `src/computer/surface.ts` | computer / tools | leaks | `import { defineExtension, defineTool } from "@earendil-works/pi-durable";` (runtime import). Five tool definitions in Pi's format | 6 (tools), 9 (contract) |
| `src/models/openai-agents.ts` | model port / runtime | leaks | `import { OpenAIChatCompletionsModel } from "@openai/agents";` and `export { Agent, Runner, setTracingDisabled, tool, type Model } from "@openai/agents";` (runtime import). A harness inside the model port | 12, 13 |
| `src/openai/worker.ts` | runtime | leaks | No direct import, so the script can't see it: it builds an agent through the re-export, `const agent = new Agent({ name: "ledger-desk", instructions: INSTRUCTIONS, model: opts.model, tools: [countTool] });` (runtime import, through `src/models/`) | 12, 13 |
| `scripts/computer.ts` | evals and traces | leaks | `import { MemoryStorage } from "@earendil-works/pi-durable";` (runtime import) | 12 |
| `scripts/switch-live.ts` | evals and traces | leaks | `import { MemoryStorage } from "@earendil-works/pi-durable";` (runtime import) | 12 |
| `scripts/live.ts` | evals and traces | leaks | `import { MemoryStorage } from "@earendil-works/pi-durable";` (runtime import) | 12 |
| `scripts/replay.ts` | evals and traces | leaks | `import { MemoryStorage } from "@earendil-works/pi-durable";` (runtime import) | 2 |
| `scripts/jobs.ts` | evals and traces | leaks | `import { MemoryStorage } from "@earendil-works/pi-durable";` (runtime import) | 12 |
| `scripts/reference-day-level0.ts` | evals and traces | leaks | `import { MemoryStorage } from "@earendil-works/pi-durable";` (runtime import) | 2 |
| `scripts/golden.ts` | evals and traces | leaks | `import { MemoryStorage } from "@earendil-works/pi-durable";` (runtime import) | 2 |
| `scripts/pi-rehearsal.ts` | evals and traces / runtime | leaks | `import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";` (runtime import) | 12 |
| `scripts/idle-week.ts` | evals and traces / runtime | leaks | `import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";` (runtime import) | 12 |
| `src/models/` | model port | clean with qualification (my change) | The only code that calls a provider. It imports `pi-ai`, which the rail allows here. Its public type is still Pi's: `index.ts` lines 5, 18 and 27 import, export and return `Models` | 12 (public type) |
| `src/duties/` | duties | clean | Duties are versioned rows in Neon | - |
| `src/triggers/` | event intake | clean | Signed envelope, dedupe before any model call, schedules in Neon | - |
| `src/interrupt/` | inbox and contact | clean | Interruption classes and rules; model proposes, code checks | - |
| `src/inbox/` | inbox and contact / channels | clean | A view over the record; WhatsApp alert text | - |
| `src/approvals/` | inbox and contact | clean | Signed approval links | - |
| `src/identity/` | identity | clean | Principal, keys, email in and out, activity, spending | - |
| `src/browser/` | browser | clean | `agents/browser` in `session.ts` and `runner.ts` is Cloudflare's browser library, not the agent loop. `runner.ts` is a Durable Object with its own alarm | - |
| `src/computer/` | computer | clean | `runner.ts` is a Durable Object with its own alarm | - |
| `src/policy/` | role contract / DSoR door | clean | `authorize.ts` is the only gate before a consequential action | - |
| `src/dsor/` | DSoR door | clean | The door to the udhaar books and its adapters. A second door beside `src/policy/` | - |
| `src/records/` | SSoR and the business record | clean | Tasks, revisions, drafts, inbox entries | - |
| `src/ssor/` | SSoR and the business record | clean | Case file | - |
| `src/memory/` | memory | clean | Confirmed corrections, in Neon | - |
| `src/learning/` | memory | clean | Lessons and releases, in Neon; prices of models are written in `run.ts` | - |
| `src/auth/` | tenant envelope / role contract | clean | Sign-in, companies, the roles table | - |
| `src/tenant/` | tenant envelope | clean | Company from the sign-in | - |
| `src/quarantine/` | event intake | clean | Hostile text is put aside before the worker sees it | - |
| `src/stops/` | role contract | clean | Stop records; the stop switch of step 20 starts here | - |
| `src/switch/` | model port | clean | Provider policy, key references and routes per company | - |
| `src/money/` | tools | clean | Pure date and money checks | - |
| `src/money.ts` | tools | clean | Exact decimals | - |
| `src/tools/` | tools | clean | One definition, used by Pi and MCP | - |
| `src/udhaar/` | tools | clean | - | - |
| `src/count-entries-today.ts` | tools | clean | - | - |
| `src/skills/` | skills | clean | Served over MCP | - |
| `src/search/` | KSoR | clean | Approved document passages | - |
| `src/sources/` | tools | clean | MCP client of the sources Worker | - |
| `src/mcp/` | channels / tools | clean | The MCP server | - |
| `src/screens/` | channels | clean | MCP App screens; `*.generated.ts` are built files | - |
| `src/dashboard/` | channels | clean | - | - |
| `src/channels/` | channels | clean | WhatsApp | - |
| `src/webhook/` | channels | clean | - | - |
| `src/api/` | channels | clean | - | - |
| `src/process/` | process engine | clean | Workflow bodies | - |
| `src/coordinator/` | process engine | clean | Daily token cap, locks and a stop, in a Durable Object | - |
| `src/events/` | event intake | clean | The older accept-once consumer. Two dedupe mechanisms exist: this one and `src/triggers/dedupe.ts` | - |
| `src/db/` | SSoR and the business record | clean | Neon access under row-level security | - |
| `src/usage/` | observability | clean | Usage rows | - |
| `src/ops/` | observability | clean | Service levels, status, reports | - |
| `src/audit/` | observability | clean | - | - |
| `src/privacy/` | tools | clean | Masks names before a model | - |
| `src/feedback/` | SSoR and the business record | clean | - | - |
| `src/evals/` | evals and traces | clean | - | - |
| `src/benchmarks/` | evals and traces | clean | - | - |
| `src/league/` | evals and traces | clean | - | - |
| `src/contracts/` | evals and traces | clean | Zod shapes for fixtures, benchmarks and maturity | - |
| `src/portability/` | SSoR and the business record | clean | Export and restore | - |
| `src/deletion/` | SSoR and the business record | clean | - | - |
| `src/retention/` | SSoR and the business record | clean | - | - |
| `src/export/` | SSoR and the business record | clean | - | - |
| `src/import/` | SSoR and the business record | clean | - | - |
| `src/allowance/` | identity | clean | The month's allowance | - |
| `src/billing/` | DSoR door | clean | Ledger Desk's own plan | - |
| `src/outreach/` | channels | clean | Ledger Desk's own outreach, not the worker's job | - |
| `sources/` | tools | clean | The sandbox sources Worker; `agents/mcp/server` is the MCP transport | - |
| `computer/` | computer | clean | The image and the approved script | - |
| `migrations/` | SSoR and the business record | clean | - | - |
| `fixtures/` | evals and traces | clean | The reference day, quiet days, Crescent Sweets and the frozen keys | - |
| `evals/` | evals and traces | clean | Cases, routes, qualification records, recorded answers | - |
| `benchmarks/` | evals and traces | clean | - | - |
| `reports/` | evals and traces | clean | - | - |
| `test/` | evals and traces | clean | Many tests import Pi's faux provider and in-memory storage. The architecture check doesn't scan tests | - |
| `src/worker/` | channels | clean | `body-limit.ts`: the largest request the Worker accepts | - |
| `scripts/` | evals and traces / process engine | clean | Founder-run tools; the nine with a runtime import have their own rows | - |
| `docs/` | (documents) | clean | Part II's architecture notes are kept as `part-ii-architecture.md` | - |
| `cloudflare.config.ts`, `wrangler.config.ts` | process engine | clean | Crons, queues, Durable Objects, Workflows | - |
| `package.json` | (tooling) | clean | - | - |
| `package-lock.json` | (tooling) | clean | - | - |
| `tsconfig.json` | (tooling) | clean | - | - |
| `tsconfig.screens.json` | (tooling) | clean | - | - |
| `tsconfig.tests.json` | (tooling) | clean | - | - |
| `vitest.config.ts` | (tooling) | clean | - | - |
| `vitest.workers.config.ts` | (tooling) | clean | - | - |
| `.npmrc` | (tooling) | clean | - | - |
| `.gitignore` | (tooling) | clean | - | - |
| `.env.example` | (tooling) | clean | - | - |
| `CLAUDE.md` | (documents) | clean | Carried from Part II, unchanged | - |
| `spec.md` | (documents) | clean | Carried from Part II, unchanged | - |
| `DOES-IT-PAY.md` | (documents) | clean | Carried from Part II, unchanged | - |
| `PILOT.md` | (documents) | clean | Carried from Part II, unchanged | - |
| `PRICE.md` | (documents) | clean | Carried from Part II, unchanged | - |
| `RELEASE-REVIEW.md` | (documents) | clean | Carried from Part II, unchanged | - |
| `RUN-IT.md` | (documents) | clean | Carried from Part II, unchanged | - |
| `README.md` | (documents) | clean | - | - |
| `INVENTORY.md` | (documents) | clean | - | - |
| `PROMPTS.md` | (documents) | clean | - | - |

**Totals.** The architecture check counts 18 runtime import lines in 16 files, and 0 model calls outside `src/models/`. Those 16 files plus `src/openai/worker.ts` (which reaches the harness through a re-export) are the 17 leak rows. 10 Pi helper imports (`chord`, `pi-schema`) sit beside them in the same files.

**The six kinds of leak.** Runtime import: yes. Memory in the runtime's own store: yes, the WhatsApp conversation. A pending decision in the runtime's session: in the code, not deployed. A model called outside the port: none found. A trace only one runtime produces: none found, because there are no traces yet; token counts for WhatsApp come from Pi's `harness.usage()` (step 3). A rule only in a prompt: I found none that decides an action, but I read the prompts, not every path. Two to check: "Never guess a name or an amount" in `src/pi/udhaar-worker.ts` (the owner's yes is the control), and "never guess an amount, date, payee or term" in `src/duties/level0.ts` (the evals are the control).

## Runtime, harness and model packages

| Package | In `package.json` | Installed by the lockfile |
| --- | --- | --- |
| `@earendil-works/pi-durable` | `1.8` | 1.8.0 |
| `@earendil-works/pi-ai` | `1.8` | 1.8.0 |
| `@earendil-works/pi-schema` | `1.8.0` | 1.8.0 |
| `@earendil-works/chord` | not listed | 1.8.0 |
| `agents` | `^0.35.1` | 0.35.1 |
| `@openai/agents` | `^0.23.2` | 0.23.2 |
| `openai` | not listed | 7.59.0 |

`chord` and `openai` are imported by our code but not listed, so another package's update could move or remove them.

## Wake table

The five events of the reference day (work item 3):

| Time | Event | What woke the worker | Where its state waited |
| --- | --- | --- | --- |
| 07:30 | Morning brief | Cron | Neon duty records |
| 08:00 | Metro Flour's demand | Email event | Pending task in Neon |
| 08:01 | The same email again | Duplicate email | Existing task, no duplication |
| 08:15 | Restart | Restart | Task recovered from Neon |
| 08:30 | Oven repair | Bank event | Updated task and pending decision |

The rows are my own words. **Claude's check against the code:** all five are right, with two details to know. The email and bank events both reach the worker as signed messages on the events queue (`src/triggers/intake.ts`); `event_keys` in Neon is what stops the 08:01 copy. The 08:15 restart isn't a wake: the next event reloads the open task from Neon (`resume` in `src/duties/bills.ts`), with no model call.

Every other wake, drafted from `cloudflare.config.ts` and the code, for you to check:

| Wake | What wakes it | Where its state waits |
| --- | --- | --- |
| Scheduled duties, waiting work, approved actions not finished | Cron `*/15 * * * *`, `src/triggers/tick.ts` | Neon: `duty_runs`, `schedule_wakes`, `waiting_work`, `approvals` |
| Source events | The events queue, `src/triggers/intake.ts` | The queue, then Neon: `event_keys`, `tasks`, `task_revisions` |
| Email to the worker's own address | Email route, then the same queue. No address is set up yet | Neon: `received_emails` |
| WhatsApp conversation | Webhook, and a Durable Object alarm armed by Pi | **Pi's tables in the Durable Object** |
| Browser take-over wait, idle computer | An alarm on each one's Durable Object | The Durable Object, with the record in Neon |
| Month-end close, morning reminder, weekly learning, nightly and Monday reports | Crons `0,30 18,19 * * *` and `0 3 * * *`, then Workflows | Workflow instances and Neon |

