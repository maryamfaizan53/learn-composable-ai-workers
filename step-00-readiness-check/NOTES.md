# Step 00 notes: Are You Ready? Readiness Check

> The results below were drafted by Claude on 27 December 2026, from my fork and from commands it ran in a cloud session. Everything marked **TO WRITE** is mine to write in my own words, without help, before I tag this step.

Route: On my own
Hours: **TO WRITE**

## The five checks

| Check | Result | Evidence |
| --- | --- | --- |
| 1. An ambient worker that passes its reference day | **Pass on scripted answers** | My Part II fork has `step-19-done` and `step-19-done-v2`. Scripted replay with no model: all 16 checks of the reference day pass, two notifications on one task, the 08:01 duplicate stopped, the restart at 08:15 reloaded with no model call and no new notification, the 08:30 options recomputed. The quiet days pass in the alerts suite. **No live-model day has finished on step 19's code** , according to my `RUN-IT.md`, which puts the last live pass at step 9 |
| 2. The platform under it | **Pass on local databases** | Cross-tenant suite: 14 of 14. The architecture check, typecheck, gate and portability suite (14 of 14) pass. Not checked: the deployed Workers. Part II deployed only a trial with one made-up bakery and the bills duty |
| 3. Git, GitHub Desktop and my coding agent | **Not finished** | This passes when I make the `step-00: readiness check` commit and the `step-00-done` tag myself. Claude drafted this file on a branch |
| 4. Model accounts with spending limits | **To confirm** | My Part II notes (16 December 2026) say Cloudflare Workers Free and Groq Free, with no card, so nothing can be charged. `.env` and `.dev.vars` are git-ignored here, and no example file holds a key. If I choose a Claude runtime in step 13, I need an Anthropic Console workspace with its own limit |
| 5. What a worker is made of | **TO WRITE** | My four answers below |

## My worker today

- **Runtime:** Pi Durable, in Cloudflare Durable Objects. The OpenAI Agents SDK is also in the code (an Academy comparison) and isn't deployed.
- **Runtime and model packages, as installed:** `@earendil-works/pi-durable` 1.8.0, `@earendil-works/pi-ai` 1.8.0, `agents` 0.35.1, `@openai/agents` 0.23.2.
- **Models:** gpt-oss-120b through Groq (AI Gateway) and Workers AI.
- **Reference day:** 16 of 16 checks, one scripted run.
- **Quiet days:** the alerts suite passed 16 tests, with 2 skipped.
- **The bootcamp's skills:** work-checker self-test 75 of 75, practice-questions self-test 41 of 41.

To repeat, in Part II's `step-19-run-it-anywhere-then-decide` with Node 24: `npm ci`, then `npm run replay`, `npm run evals:alerts` and `npm run evals:cross-tenant`. None of them calls a model.

## Check 5: my four answers

1. In my own worker, what is the worker, what is the runtime and what is a channel? **TO WRITE**
2. Which layer of my worker would change if I moved it to another runtime, and which five would not? **TO WRITE**
3. Which part of my worker is foundation, and which is professional layer? **TO WRITE**
4. When nobody asks my worker anything, what wakes it, and where does it keep what it was waiting for? **TO WRITE**

## Gaps and my plan

- No live reference day on step 19's code yet. **TO WRITE:** when I will run it, and its budget.
- **TO WRITE:** any other gap.

## Reflection

- What I learned: **TO WRITE**
- What was hard, and how I got past it: **TO WRITE**
- What I will learn next on my own: **TO WRITE**
