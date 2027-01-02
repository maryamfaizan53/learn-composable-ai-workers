# Run it anywhere

The same code, three ways. Only accounts, keys and settings differ.

| Mode | Whose Cloudflare and Neon | Whose model keys | Whose limits |
| --- | --- | --- | --- |
| **1. Hosted** | Ledger Desk's | Ledger Desk's, or a shop's own | Ledger Desk's, and the shop's allowance |
| **2. Own key** | Ledger Desk's | the shop's | the shop's bill at the provider, and the worker's own limits |
| **3. Independent** | the shop's | the shop's | the shop's |

**What is proven, and how.** On 24 December 2026 all three passed the reference day three times out of three on local databases with scripted answers (`npm run evals:portability`). The safety suites, the cross-tenant one included, pass in each mode too: set `RUN_MODE` to `own-key` or `independent` before `npm run evals`. **Only mode 1 has been deployed, as a trial:** one made-up bakery, one duty and one morning, on 26 December 2026. The table at the end is for the live runs.

Every run that calls a model has a budget: `--budget` on the scripts, the worker's own limits, and a spending limit at each provider.

## No account at all: reproduce my result

This is what I ask a classmate to do, from the fork alone. It needs Git, Node 24 and about half an hour. It uses no key and spends nothing.

Before you start, on Windows:

- Open PowerShell as yourself, not as administrator, in a folder of your own such as `Documents`.
- `node --version` must say v24. With another version, install Node 24 from [nodejs.org](https://nodejs.org/en/download) and open a new window.
- If PowerShell says that running scripts is disabled when you type `npm`, write `npm.cmd` instead of `npm` in every command below. It changes no setting on your computer.

```
git clone https://github.com/maryamfaizan53/learn-ambient-ai-workers
cd learn-ambient-ai-workers/step-19-run-it-anywhere-then-decide
npm ci
npm run typecheck
npm run replay
npm run evals:portability
```

- `npm run replay` runs the whole reference day with a stand-in for the model and scores it against the frozen key. The log, the score and the bill are in `evals/reports/`.
- `npm run evals:portability` is the export, the restore and the three modes.
- `npm test` runs everything, in about 40 minutes. Three tests in `test/plugin/plugin.test.ts` are skipped, not passed: they check a `plugin/` folder that this repo doesn't have.

With a key of their own, the live day is `npm run replay -- --provider workers-ai --k 3 --budget 0.20`. It needs `CLOUDFLARE_ACCOUNT_ID` and the Workers AI values in `.env`, and a model with a passing record for all three duties. gpt-oss-120b has passed all three on both providers, in steps 3 and 7, and since 26 December 2026 those records are in this folder too. **No live day has finished with this step's code yet.** One was started on Groq on 26 December 2026 and stopped after one answer, because the day's 100 free requests were used up. That answer is kept. The live day last passed in step 9.

**The classmate writes** in [benchmarks/reproduction.md](benchmarks/reproduction.md): what they ran, what they got, and where they got stuck. A place where they needed me is a fault in this page.

## Mode 1: hosted

1. In your terminal, `npm run migrate` on the branch in `.env`.
2. Make the queue and the bucket named in `cloudflare.config.ts`. The computer needs Workers Paid and Docker. Without them, remove the parts the comments in that file name.
3. Put the secrets in from your own terminal: the list is in [docs/deploy.md](docs/deploy.md), and `EVENTS_SIGNING_KEY` and `KEY_<COMPANY>__<SERVICE>` for each shop. `SOURCES_TOKENS`, `ACTIONS_TOKENS`, `PORTAL_ACCOUNTS` (now on the portal's own Worker, `--mode portal`, with `PORTAL_CONTROL_TOKENS`) and the same `EVENTS_SIGNING_KEY` go to the sources Worker.
4. Deploy `sources/` first, then the worker. Set `SOURCES_URL`. Both may be on one account: `global_fetch_strictly_public` in `cloudflare.config.ts` lets one Worker reach the other. Step 8's demo failed without it on 26 December 2026.
5. The owner signs up. Then `npm run identity:seed -- --domain <domain> --yes` and `npm run providers -- --seed --yes`.
6. Give each duty a route to a model that passed: `npm run providers -- --company <id> --route watch-bills --to workers-ai:@cf/openai/gpt-oss-120b --yes`.

**Stop it.** `npm run worker:switch -- --all --off --yes` switches every shop's worker off and says how long it took. For one shop, write `--company <id>` in place of `--all`. What arrives waits, and nothing is sent, not even what was already approved. Switching on again is one shop at a time.

### On free accounts: a trial of mode 1

One made-up bakery and the bills duty, on Cloudflare, Neon and Groq accounts that cost nothing. Its config is the `free` mode of `cloudflare.config.ts`. It has its own database, queue, secrets and sources Worker.

| Part | In the trial? | Why |
| --- | --- | --- |
| Queue, the 15-minute wake, database, model | yes | all on free plans |
| The close worker (step 16), a Worker of its own with a queue each way | yes | it asks no model and has no Cron |
| The stand-in partner (step 17), both ways over A2A | yes | a stand-in of ours: simulation |
| The stand-in payment provider and the checkout (step 19), test mode | its doors, its events and the refusal | the pay switch stays off: only the owner's signed yes turns it on, and nobody can sign in here |
| The worker's computer (step 14) | no | Cloudflare Containers need the paid plan |
| The worker's own email (step 10) | no | it needs a domain of my own |
| The browser (step 13) | no | the bills duty doesn't use it |
| Paying or sending | no | there is no actions key, and the pay switch is off |

The bakery's mail is dated 3 March 2027, so the trial's worker has a clock that starts on that day and then runs at normal speed (`src/wake/made-up-day.ts`). Only this config can move the clock.

```
npm run free:database
npx wrangler queues create bricks-step-19-events
npx wrangler queues create bricks-step-19-events-dlq
npx wrangler queues create bricks-step-19-close-handoffs
npx wrangler queues create bricks-step-19-close-handoffs-dlq
npx wrangler queues create bricks-step-19-worker-handoffs
npx wrangler queues create bricks-step-19-worker-handoffs-dlq
npx wrangler queues create bricks-step-19-partner-events
npx wrangler queues create bricks-step-19-partner-events-dlq
npx cf deploy --mode sources
npm run free:partner
npx cf deploy --mode free
npm run free:close
npx cf deploy --mode provider
npm run free:secrets
npm run free:check
```

In this step it reads this folder's `.env` (`DATABASE_URL`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_WORKERS_AI_TOKEN`), works only in the database `bricks_step_19`, and refuses Part II's Neon branch. On another Cloudflare account, set `WORKERS_SUBDOMAIN` in the terminal first. The runs recorded below are Part II's, on its own database. `free:partner` writes the stand-in's public key into `partners/sunrise-bakery.yaml` and `src/partners/files.generated.ts`, and that change belongs in the commit. One tick is started by hand with `npx wrangler workflows trigger bricks-step-19-free-tick`, so this works without a Cron. `FREE_CRON=off` leaves out its Cron, when the account's five are in use. `free:check` sends one morning through the deployed worker: a bill, the same mail again, a change at the bank and the close worker's answer to it, a question from and to the stand-in partner, a payment that is refused and one that nobody here made, and then the stop, with its time. Every run, also a failed one, is kept in `evals/reports/free-worker.json`. It leaves the worker switched off.

**Its first run failed, on 26 December 2026.** The Worker, its database, the queue and the closed doors worked. The bill reached the worker, and then every call to a model stopped before it left, so no bill was made and no model was asked. The fault was in our code. A deploy joins all files into one, and in that file a class of the model library was used before it was made. The tests run file by file, so none of them saw it. The import was changed in `src/models/port.ts`, and `test/triggers/free-worker.test.ts` now also runs the whole morning on the joined file. It fails without the repair. Steps 3 to 18 have the old import and were never deployed with a model.

**The second run passed every check, the same evening.** One run, on free accounts:

| What happened | Measured |
| --- | --- |
| A supplier's mail became a bill in the owner's inbox | 53 seconds, and code kept 2 options |
| The same mail came again | No second task, and no model was asked |
| A debit for an oven repair changed the same task | 85 seconds, revision 2 |
| Groq's free daily limit ran out during that change | Workers AI answered in its place, twice |
| Both made-up shops were switched off | 6.3 seconds later the worker held new mail and asked no model |
| Cost of the model, at list prices | $0.0031 for 4 answers |

It was not scored against the answer key, and it is not the reference day. No email, payment, browser or computer took part, and no schedule ran a duty. The free plan's CPU limit didn't stop it. The requests, the options and their figures are in `evals/reports/free-worker.json`.

## Mode 2: the shop's own key

From a hosted worker, for one shop:

1. The shop's key is stored in the gateway under the name the command prints. Nobody sends a key by email or chat.
2. `npm run providers -- --company sunrise-bakery --rotate workers-ai --owner customer --yes`, and the same for `groq-gateway`.
3. Read it back with `npm run providers -- --company sunrise-bakery`. From now on every request for that shop names its own key. The other shops aren't touched.

If the shop ends its key, the worker stops that shop's work, keeps what arrives, and asks. It never falls back to Ledger Desk's key.

## Mode 3: an independent deployment

A second Cloudflare account and a second Neon project, each with its own spending limit. The fork, this page and those accounts are all it needs.

**Leave the first account**

1. `npm run worker:switch -- --company sunrise-bakery --off --yes`. Two workers must never act for one shop.
2. `npm run export:company -- --company sunrise-bakery`. If something is still being sent, it says so and stops. The file is the shop's and is ignored by git.
3. `npm run export-books` for the books. They are a separate file.

**Arrive in the second**

4. Keep a second `.env` with the **second** project's `DATABASE_URL` and a **new** `EVENTS_SIGNING_KEY`. Check the address before each command.
5. Steps 1 to 5 of mode 1 in the second account, but don't seed the providers yet. Then `npm run worker:switch -- --company sunrise-bakery --off --yes`.
6. `npm run restore:company -- --file exports/<file>.json --people u-nadia=<her new ID>,u-imran=<his new ID>`. This only shows what would be written. The same line with `--yes` writes it, all or nothing.
7. `npm run providers -- --seed --mode independent --yes`, then a route for each duty.
8. The owner reads the duties back. Then `npm run worker:switch -- --company sunrise-bakery --on --yes`.

**What doesn't come along, on purpose**

- Keys and tokens, and their names. Anything in the text that looks like a key is taken out and counted.
- Approvals and standing permissions. They are kept as history and every action asks again.
- Routes, allowances and bills: those are between a shop and whoever hosts it.
- Mail and portal sign-ins: each is connected again.

The file isn't signed. Its check finds damage, not a person who changes it on purpose. Whoever restores it should have it from the shop.

## The runs

| Mode | Date | Where | Model | Day passed (of 3) | Cost | By |
| --- | --- | --- | --- | --- | --- | --- |
| 1. Hosted, live | | | | | | |
| 1. Hosted, one morning only (the trial above) | 2026-12-26 | Cloudflare and Neon, free plans | gpt-oss-120b on Groq, then on Workers AI | not the whole day: 1 of 2 trials passed | $0.0031 | me |
| 2. Own key, live | | | | | | |
| 3. Independent, live | | | | | | |
| Reproduction by a classmate | | their computer | stand-in | | $0 | |

## The second runtime: Claude Managed Agents (step 13)

Nothing here has been done yet. It needs an Anthropic account, a key and a budget I approve.

1. Read the two files in `src/runtime/claude-managed-agents/platform/`: the agent (no tools of its own) and its machine (no network).
2. Apply them with Anthropic's own command, `ant apply`, from that folder. Commit the lock file it writes. It pins the agent's version.
3. Put the key in the company's own vault as `KEY_<COMPANY>__ANTHROPIC`, typed in my own terminal, never in a file.
4. In that company's file in `model-policies/`, say which classes of data Claude may see. No company allows any today, so the port refuses this runtime until I do.
5. Run the golden day live once, within the budget.

The worker deletes each session when its run ends. If it can't, the log has a line `managed-session` with `left` and the session's ID. Delete that session in the Claude Console: it holds the text the model was shown.

## A company on the second runtime (step 14)

Nobody is moved today. The order matters, and each step has a way back.

1. Do everything in "The second runtime" above, and run the live suite on both runtimes (`evals/live-schedule.md`).
2. Give the deployed worker two variables: `MANAGED_AGENT` (the agent's ID and version, such as `agent_x@3`) and `MANAGED_ENVIRONMENT`. Without them the second runtime says that it has no agent, and nothing is sent.
3. Tell the company, and change its file in `model-policies/` with its owner's yes.
4. Add one line under `companies:` in the newest manifest: `  crescent-sweets: claude-managed-agents`. Run `npm run role:build`. It refuses the line if the company's policy keeps any class of data that the work needs from Anthropic.
5. Deploy. Its next run is on the new runtime. A run that slept on the old one is cancelled there, and its task goes on from the record.
6. Every day: `npm run online -- --since <when it was moved>`. It scores the company's own runs. It ends with an error when the stop rule fires.

**The way back is the same line, taken out**, then `npm run role:build` and a deploy. `npm run online -- --since <when> --roll-back` takes it out for me when the rule fires. A person still reads the change and deploys it.
