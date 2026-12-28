# Step 00 notes: Are You Ready? Readiness Check

> The results below were drafted by Claude on 27 December 2026, from my fork and from commands it ran in a cloud session. Everything marked **TO WRITE** is mine to write in my own words, without help, before I tag this step.

Route: On my own
Hours: 2

## The five checks

| Check | Result | Evidence |
| --- | --- | --- |
| 1. An ambient worker that passes its reference day | **Pass on scripted answers** | My Part II fork has `step-19-done` and `step-19-done-v2`. Scripted replay with no model: all 16 checks of the reference day pass, two notifications on one task, the 08:01 duplicate stopped, the restart at 08:15 reloaded with no model call and no new notification, the 08:30 options recomputed. The quiet days pass in the alerts suite. **No live-model day has finished on step 19's code** , according to my `RUN-IT.md`, which puts the last live pass at step 9 |
| 2. The platform under it | **Pass on local databases** | Cross-tenant suite: 14 of 14. The architecture check, typecheck, gate and portability suite (14 of 14) pass. Not checked: the deployed Workers. Part II deployed only a trial with one made-up bakery and the bills duty |
| 3. Git, GitHub Desktop and my coding agent | **Not finished** | This passes when I make the `step-00: readiness check` commit and the `step-00-done` tag myself. Claude drafted this file on a branch |
| 4. Model accounts with spending limits | **To confirm** | My Part II notes (16 December 2026) say Cloudflare Workers Free and Groq Free, with no card, so nothing can be charged. `.env` and `.dev.vars` are git-ignored here, and no example file holds a key. If I choose a Claude runtime in step 13, I need an Anthropic Console workspace with its own limit |
| 5. What a worker is made of | **Answered** | My four answers below, 28 December 2026, checked by Claude against book lessons 4.1 and 32.1 and my code |

## My worker today

- **Runtime:** Pi Durable, in Cloudflare Durable Objects. The OpenAI Agents SDK is also in the code (an Academy comparison) and isn't deployed.
- **Runtime and model packages, as installed:** `@earendil-works/pi-durable` 1.8.0, `@earendil-works/pi-ai` 1.8.0, `agents` 0.35.1, `@openai/agents` 0.23.2.
- **Models:** gpt-oss-120b through Groq (AI Gateway) and Workers AI.
- **Reference day:** 16 of 16 checks, one scripted run.
- **Quiet days:** the alerts suite passed 16 tests, with 2 skipped.
- **The bootcamp's skills:** work-checker self-test 75 of 75, practice-questions self-test 41 of 41.

To repeat, in Part II's `step-19-run-it-anywhere-then-decide` with Node 24: `npm ci`, then `npm run replay`, `npm run evals:alerts` and `npm run evals:cross-tenant`. None of them calls a model.

## Check 5: my four answers

My words, as I sent them on 28 December 2026.

1. In my own worker, what is the worker, what is the runtime and what is a channel?
   > Mera worker Ledger Desk hai jo small shops ke bills aur deadlines manage karta hai. Pi Durable iska runtime hai aur WhatsApp, ChatGPT aur Claude iske channels hain.
2. Which layer of my worker would change if I moved it to another runtime, and which five would not?
   > Runtime change hoga, lekin baqi 5 layers Channels, Memory, KSoR, SSoR aur DSoR same rahengi.
3. Which part of my worker is foundation, and which is professional layer?
   > Foundation mein harness, runtime, process engine aur model access hain. Professional layer mein memory, business rules, approvals, learning aur cost control hain.
4. When nobody asks my worker anything, what wakes it, and where does it keep what it was waiting for?
   > Worker cron, alarms aur incoming events se wake hota hai. Pending decisions Neon database mein save rehte hain.

**Claude's check (not my words).** All four agree with the lessons. Two details from the code:

- Email and the web inbox are channels too (answer 1).
- One thing doesn't stay the same yet (answers 2 and 4): each WhatsApp conversation is kept in Pi Durable's own tables, so a runtime change would lose it. `step-01-take-inventory/INVENTORY.md` lists it as a leak for step 10.

## Gaps and my plan

- No live reference day on step 19's code yet. **TO WRITE:** when I will run it, and its budget.
- **TO WRITE:** any other gap.

## Reflection

I wrote this once for steps 00 and 01 together, on 28 December 2026. My words, as I sent them.

**What I learned**

> Pehle mujhe worker aur runtime ka difference itna clear nahi tha, lekin ab mujhe samajh aa raha hai ke runtime sirf worker ko chalane ka ek zariya hai. Worker ki asal identity uski duties, permissions, policies aur responsibilities hain.
>
> Mujhe ye bhi samajh aaya ke runtime dependency sirf main code mein nahi hoti, balki scripts, tests aur triggers mein bhi ho sakti hai. Is liye sirf main files dekh kar ye kehna sahi nahi hoga ke worker runtime-independent hai.

**What was hard, and how I got past it**

> Mere liye sabse mushkil ye decide karna tha ke architecture ke kaunse parts ek doosre ko call kar sakte hain aur owner ka approval kis raaste se jana chahiye.
>
> Maine kaafi sochne ke baad decide kiya ke approval bhi Event Intake se jana chahiye, kyun ke main chahti hun ke har action ka proper record ho aur koi bhi security check bypass na ho.

**What I will learn next on my own**

> Main evals aur runtime adapters ko aur achi tarah samajhna chahti hun. Main practically dekhna chahti hun ke ek runtime ko doosre runtime se replace karne ke baad bhi worker apna kaam pehle ki tarah kar sakta hai ya nahi.
