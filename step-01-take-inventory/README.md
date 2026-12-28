# Step 01: Take Inventory: Your Ambient Worker as Bricks

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 01` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

Before you change anything, you find out what your worker is made of. In this step you copy Ledger Desk's ambient worker from Part II into this repo, map every file onto the bricks, and find every place the runtime leaks into the rest: a runtime package imported by a tool, a rule that lives only in a prompt, memory kept in the runtime's own store, a trace format only one vendor reads, a duty or a pending decision kept in the runtime's session, a model called outside the model port, a key or a browser session the runtime can reach. Then you draw the brick boundaries yourself in `ARCHITECTURE.md`, and add an architecture check that will fail any change that crosses them.

> 🧾 **Ledger Desk's ask:** Crescent Sweets asked, "How much of your worker would you have to rewrite to run it on the runtime our IT team prefers, and would it still wake for payroll on the 5th?" Ledger Desk wants a straight answer, file by file, before it replies.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots are one sealed product each: you can't see their parts or move them. This step maps your worker onto bricks, so every part of the bar you meet in Part II becomes a part you own, can test and can move.

> 🎓 **In a class?** This step is part of **class 1 of 17**, with step 00. Open the [class 1 workspace](../docs/classes/class-01.md) for the day's plan and the brief. In class: work items 1 to 4. At home: work items 5 and 6, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the one brick that belongs to a vendor.
- [2.3 Worker, runtime and channel](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/worker-runtime-channel/). The worker is the role; the runtime is the replaceable harness.
- [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/). The map you sort your files onto.
- [4.8 Find each layer in your own app](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/both-ai-vendors/). The same exercise on a real app.
- [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/). The four parts you choose, and the layer you always build.
- [22.2 Where did each line of my loop go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/the-map/). How a library absorbs parts of a loop, which is exactly where runtime code hides.
- [Chapter 38, Ambient AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/overview/), with [38.2 Standing duties as data](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/standing-duties-as-data/) and [38.3 Triggers that fire once](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/triggers-that-fire-once/). Where an ambient worker's duties and wakes live.

**Official docs:**

- [Neon branching](https://neon.com/docs/introduction/branching). The branch this step's worker uses.

## Why this step matters

Every portability project that fails, fails the same way: someone wraps the runtime in an interface and calls it done, and the first real swap finds a tool that imports the SDK, a limit written only in the system prompt, a memory that lives in the vendor's store, and, for an ambient worker, a schedule set inside the harness that nobody moved. An inventory finds those before they cost you a week, or a missed payroll.

## The brick: all of them, on a map

- **What it is.** A table of every part of your worker, the brick it belongs to, and whether it is clean (no runtime code) or leaks (runtime code or a runtime-only format inside a shared part).
- **Why a worker needs it as a brick.** You can't put a seam where you can't see one. The inventory tells you where the contracts in steps 2 to 11 must go.
- **The contract.** `ARCHITECTURE.md`: which brick may call which, and the two rules that only `src/runtime/<adapter>/` imports a runtime package and only `src/models/` calls a model provider, enforced by `scripts/check-architecture.sh`.
- **What stays runtime-specific.** Today, probably more than you think: Part II built the worker on one runtime, so its alarms, its session and its resume logic may sit in shared code. By step 12, only the adapter folder.

## What you will learn

- Sort a real ambient worker's files onto the six layers and the bricks, the ambient ones included
- Recognise the six common leaks: runtime imports, rules in prompts, runtime-owned memory, runtime-only traces, duties or pending decisions held by the runtime, models called outside the port
- Write brick boundaries a script can check
- Make your own design call about where the boundaries go, and defend it against Claude's challenge

## What you will build

`step-01-take-inventory/` holds a copy of your ambient worker (from Part II's `step-19-done`) and its MCP server, deployed as `bricks-step-01-<part>` on a new Neon branch `bricks-step-01`, with the reference day and quiet days still passing. Beside the code:

- `INVENTORY.md`: one row per file or folder, with its brick, clean or leaks, and for each leak what leaks and which step will fix it; a short list of every runtime, harness and model-provider package with the exact version your fork pins; and a **wake table**: every duty and event type, what wakes it today (a Cron Trigger, a Durable Object alarm, a queue, an email route) and where its state waits in between.
- `ARCHITECTURE.md`, written by you: the bricks, which may call which, and the boundary rules in plain words.
- `scripts/check-architecture.sh`, run in CI, that lists every import of a runtime package outside `src/runtime/` and every model call outside `src/models/`. In this step it **reports** them (it can't fail yet: your worker isn't split). From step 12 it fails.

## Key concepts

- **Brick**: a part of the worker with one job and a written contract at its edge.
- **Leak**: runtime-specific code or format inside a brick that should be shared.
- **Boundary rule**: a sentence about which part may call or import which, written so a script can check it.
- **Inventory**: the file-by-file map of a worker onto its bricks.
- **Wake table**: for each duty and event, what wakes the worker and where the state it needs waits while it sleeps.

## Prerequisites

- [Step 00](../step-00-readiness-check/), with every check passed
- [Worker Bricks](../docs/worker-bricks.md), read once

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

This is the one step with a worked example: [Write your own brief](../docs/writing-your-own-brief.md#a-worked-example-step-1) turns instructions 1 and 2 below into prompts, so you can see the move once. From step 2 on, you write them all yourself.

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your worker's code from Part II's `step-19-run-it-anywhere-then-decide/` (your fork beside this one, at `../learn-ambient-ai-workers/`) into this folder, with its MCP server, its sandbox sources Worker and its fixtures, by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource (Workers, queues, Workflows, Durable Object namespaces, Cron Triggers) renamed `bricks-step-01-<part>`, a fresh `.dev.vars` from the example, a Neon branch `bricks-step-01` from your last branch, and `compatibilityDate` set to today in UTC. Have Claude list the plan before it copies anything. The typecheck, the tests, the reference day and the quiet days (with the runner you already have, from recorded answers, against your frozen key) pass before you change anything.

### The goal

A map of your worker you have checked yourself: every file on a brick, every leak named, every wake traced to where its state waits, and boundaries a script can check, so the next eleven steps know where the seams go.

### The architecture

- `INVENTORY.md`: one row per file or folder, with its brick (evals and traces, observability, role contract, tenant envelope, output, tools, skills, KSoR, SSoR and the business record, DSoR door, duties, event intake, identity, inbox and contact, browser, computer, model port, memory, process engine, channels, runtime), "clean" or "leaks", and for each leak the quoted line, its kind (one of the six) and the step that will fix it. Below the table, every runtime, harness and model-provider package with the exact version your fork pins, and the wake table.
- `ARCHITECTURE.md`, written by you: the bricks, which may call which, and the boundary rules in plain words.
- `scripts/check-architecture.sh`, run in CI: it **reports** every runtime or harness import outside `src/runtime/` (`@anthropic-ai/claude-agent-sdk`, the Managed Agents client, `@earendil-works/pi-durable`, `@earendil-works/pi-ai`, `agents`, `@openai/agents`), every model-provider call outside `src/models/`, and every other boundary your rules name. It can't fail yet; from step 12 it fails.

### The rails

- Only `src/runtime/<adapter>/` may import a runtime package, and only `src/models/` may call a model.
- Everything that governs (`authorize`, the DSoR door, KSoR, SSoR and the business record) lives outside the runtime, and so do duties and pending decisions.
- Claude drafts the inventory; you check it. Claude doesn't change any code in this step except the copy and the script.

### Your design call: where the boundaries go

Yours: the folders for the other bricks, whether your MCP server, your worker and your sources sandbox stay separate Workers, where the wake sources (alarms, Cron Triggers, queues) belong, and which leaks you fix in which step. Write `ARCHITECTURE.md` yourself (a diagram in text or Mermaid, the bricks, which may call which, the boundary rules). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-01: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which rule a script could not check as you wrote it, and which row of your wake table would be lost if the runtime were swapped tomorrow. Claude doesn't redraw or edit `ARCHITECTURE.md`; you do.

### The work, in order

1. Draft the inventory with Claude after it has read `docs/worker-bricks.md` and book lessons 4.1 and 32.1. Nothing is fixed yet.
2. Check it yourself: open five rows marked "clean" and two marked "leaks", read the code, and correct any row you disagree with. Note in `NOTES.md` how many rows you changed and why. An inventory you didn't check is Claude's opinion, not yours.
3. Fill in the wake table yourself, by following the reference day's five events (07:30, 08:00, 08:01, 08:15, 08:30) through the code. For each, write what woke the worker and where the pending decision lived until Nadia answered.
4. Make your design call and write `ARCHITECTURE.md`.
5. Have the architecture check written from your boundary rules, added to CI, and run. Its counts of runtime imports and model calls must match the leaks in the inventory; if they don't, find out which is wrong.
6. Answer Ledger Desk in `NOTES.md` in five sentences for a non-technical reader: what you would keep, what you would rewrite, whether payroll day would survive a runtime change today, and roughly how much work it is.

### Evidence to commit

`INVENTORY.md` with the wake table, `ARCHITECTURE.md`, `scripts/check-architecture.sh` in CI, `NOTES.md` (rows corrected, Ledger Desk's answer, Decisions, Reflection) and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The copied worker's typecheck and tests pass on `bricks-step-01`.
- The architecture check runs in CI, and its counts of runtime imports and model calls match the inventory.

**Evals**

- The reference day and the three quiet days, run with the runner you already have, score as they did at Part II's `step-19-done`. Write the scores in `NOTES.md`: step 2 turns them into the baseline every later step is measured against.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Pick one brick from my inventory and ask me what goes in, what comes out and what leaks. Then ask me which boundary rule I am most likely to break when I'm in a hurry. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-01.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Fourteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other seven stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 1` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Trucks for the evening milk

> Tawi Systems in Nyeri sells a worker to dairy cooperatives. It watches their milk tanks, sends out the trucks and pays the farmers. Trucks leave at four each morning. Milk that isn't collected by noon is lost.
>
> The largest cooperative wants another runtime. The change is planned for midnight on 1 June. The new one has a loop and a session, but it can't start anything by the clock. Today is 20 May. An inventory names four leaks:
>
> The start at four is set inside the old runtime. The highest payment to a farmer, 40,000 shillings, stands only in the prompt. Notes about the farmers are in the old runtime's memory. The traces have the old runtime's own form, and a report reads them on the 30th of each month.
>
> **Constraints**
>
> 1. Tawi has time to repair one leak before 1 June. The others follow in June.
> 2. The bank refuses any payment to a farmer above 40,000 shillings.
> 3. Tawi's staff can read the old memory until the end of August.
> 4. The check script lets no change in while any rule is broken, or if it changes a rule and code together. Repairs for customers go in every day.

**1.** Which leak should Tawi repair before the change? *Choose one.*

- **A.** The notes about the farmers
- **B.** The form of the traces
- **C.** The limit for payments to farmers
- **D.** The start at four in the morning

**2.** In June, the developer moves all calls to the runtime's memory into one folder, and also writes a new rule for the script: no other folder may call it. How should the two go in? *Choose one.*

- **A.** First the move, then the rule as a second change
- **B.** Both as one change, so that they fit each other
- **C.** Only the move, as the inventory names the leak
- **D.** First the rule, then the move as a second change

**3.** Following one night through the code, the developer finds a fifth leak. Each evening, the cooperatives write to the worker which drivers are free. These answers wait in the runtime's session until the trucks leave, and then nobody needs them any more. The new runtime can keep them in its session in the same way. What should Tawi do about the change on 1 June? *Choose one.*

- **A.** Move the answers into Tawi's records first
- **B.** Ask the drivers' managers again after midnight
- **C.** Make the change at five on that same morning
- **D.** Copy the session to the new runtime at midnight

#### Case 2: Lunch for forty schools

> Lyngen Meals in Alta sells a worker that orders food for the kitchens of 40 schools. A chain of private schools will buy it only if it can run on the chain's own runtime. That runtime begins each run with an empty session. Orders leave through `sendOrder`, a function in the food supplier's package. Three other folders use the package to read the food list.
>
> Ingrid is Lyngen's only developer. A coding agent has made an inventory of 64 files. Ingrid has opened 12 of them, from every brick, and has corrected three. The agent had been sure that all three were clean. All three were among the 16 files that read or send messages, of which Ingrid has opened five.
>
> In each kitchen's system, the cook enters allergies and the number of pupils, and changes both until six in the morning. The worker can read them at any time, and orders at seven.
>
> **Constraints**
>
> 1. Ingrid can open 11 more files before Friday, when the chain expects an answer.
> 2. No order may contain food that one of the pupils can't eat.
> 3. The check script reads what each file imports, down to the single function. It runs no code.

**4.** Which files should Ingrid open before Friday? *Choose one.*

- **A.** The files of which the agent was the least sure
- **B.** The files that the agent has marked as leaks
- **C.** The same number of files from each of the bricks
- **D.** The rest of the files that read or send messages

**5.** Every order must pass a comparison with the allergies, which stands in the folder `door`. Which rule should Ingrid write in `ARCHITECTURE.md`, so that the check script can guard this? *Choose one.*

- **A.** Only the folder `door` may import the function `sendOrder`
- **B.** Only the folder `door` may import the supplier's package
- **C.** Every order is compared with the allergies before it leaves
- **D.** Only the folder `door` may contain the supplier's web address

**6.** Today the worker reads the number of pupils at 17:00, and keeps it in the session until it orders. Where should the number wait on the chain's runtime? *Choose one.*

- **A.** Nowhere, as the run at seven reads it from the kitchen's system
- **B.** In Lyngen's own business record, which the run at seven reads
- **C.** In a file in the runtime's folder, which only the adapter reads
- **D.** In the text that starts the run at seven, written at 17:00

**7.** The script finds one last import of the old runtime outside its folder. It is in `evals/replay.ts`, a tool that plays back old sessions. These sessions exist only in the old runtime's form. Ingrid uses the tool twice a year, and the chain has no old sessions. What should Ingrid do? *Choose one.*

- **A.** Delete the file, and keep the old sessions
- **B.** Name the file as an exception in the script
- **C.** Move the file into the old runtime's folder
- **D.** Write it again, so that it reads shared traces

#### Single questions

**8.** A startup in Moshi has a worker for coffee growers. It runs on a runtime with the package name `tindi`. Its inventory says that no shared file uses this package. A script searches the text of all files outside `src/runtime/` and reports:

```text
src/tools/weigh.ts:3     import type { TindiCall } from "tindi"
src/records/pay.ts:12    // until March: import { retry } from "tindi"
```

An `import type` disappears when the program is built. What should the team change? *Choose one.*

- **A.** Mark `pay.ts` as a leak, and let the script skip type imports
- **B.** Mark neither, as nothing of `tindi` is left in the built program
- **C.** Mark `weigh.ts` as a leak, and let the script pass over comments
- **D.** Mark both files as leaks, and leave the script as it is

**9.** A startup in Hamar has a worker for ski rental shops. A customer asks when it could go live on another runtime. One developer does all the work. No version goes live before the evals have run on it. The evals read the runtime's own traces today. The inventory says:

```text
Runtime imports in six tools               3 days
Pending questions kept in the session      5 days
  (the new runtime keeps no session)
Highest discount written in the prompt     2 days
  (the shop's till also refuses more)
Traces in the runtime's own form           4 days
Adapter for the new runtime                6 days
```

How many days of work come before the first live day? *Choose one.*

- **A.** 20 days
- **B.** 18 days
- **C.** 14 days
- **D.** 9 days

**10.** A startup in Masaka has a worker that warns fish traders about cold stores that get too warm. Next month it gets a second runtime. The developer looks at the code in the folder of the first one. Which part should move out of it? *Choose one.*

- **A.** It repeats a call that the runtime drops while it wakes up
- **B.** It cuts long tool results, so that the runtime accepts them
- **C.** It holds back alerts at night, so that traders can sleep
- **D.** It turns the runtime's events into the startup's own spans

**11.** A startup in Lamu has a worker that rents out boats. The team is drawing up its inventory. It has agreed to change no code until the map is complete, in two weeks. Today it finds that owners' approvals are kept only in the runtime's session. The runtime deletes a session after 30 days. Two approvals for the high season have waited there for 27 days. What should the team do? *Choose one.*

- **A.** Put the leak on the map now, and repair it when its turn comes
- **B.** Leave the map, and first move everything out of the sessions
- **C.** Ask the two owners to approve once more when the season starts
- **D.** Copy both approvals into the records now, then finish the map

**12.** A startup in Visby has a worker for hotels. It runs on a runtime called Nimbus. A coding agent has marked this file as a leak:

```text
src/channels/sms.ts
  import { sendText } from "halo-sms"
  import { Envelope } from "../contracts/envelope"
used by: src/inbox/notify.ts
agent's note: "depends on a vendor's package"
```

Halo is a company that sends text messages. How should the row be marked? *Choose one.*

- **A.** As clean, because a new runtime leaves this file as it is
- **B.** As a leak, because a shared part depends on a vendor's package
- **C.** As a leak, because the inbox would have to change with the vendor
- **D.** As clean, once the file has moved into the folder of the runtime

**13.** A startup in Kitale has a worker for poultry farms. Its runtime will be replaced tonight, on the 4th, and all that is inside the old one is lost. The team has followed each duty through the code:

```text
Duty             Woken by                    What it needs waits in
Wages, the 5th   an alarm in the runtime     the business record
Feed order       a schedule in the cloud     the business record
Vet visit        a mail to the worker        the runtime's session
Egg prices       a queue in the cloud        nowhere, read fresh
```

Three farmers have been asked for a date for the vet, and will answer tomorrow. Which duties need work before tonight? *Choose one.*

- **A.** The wages and the vet visit
- **B.** The vet visit, but no other duty
- **C.** The feed order and the vet visit
- **D.** The wages, but no other duty

**14.** A startup in Kalmar has a worker that plans repairs of sailing boats. Only the folder `src/models/` may call a model. A script searches all other files for the packages of model providers, and finds none. Still, one tool sends its text straight to a provider's web address, without any package. Six other tools read weather and tide services on the web, and new ones are added often. What should change in the script? *Choose one.*

- **A.** It should also search for the providers' addresses
- **B.** It should compare the number of calls with the bill
- **C.** It should list all web calls for a reviewer to read
- **D.** It should refuse every web call outside `src/models/`

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** The new runtime can't start anything by the clock. After the change no truck would leave, and the milk would be lost. Each of the others has something that covers it until its repair in June. (A) is right when the notes are lost with the old runtime. Tawi's staff can read them until the end of August (constraint 3). (B) is right when something reads the traces every day. The next report after the change is on 30 June. (C) is usually the first to repair, because a prompt can't enforce a limit. Here the bank refuses such a payment anyway (constraint 2). *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [Why this step matters](#why-this-step-matters)

**2. A.** With the rule first, the script would find the old calls, and it lets nothing in while a rule is broken (constraint 4). After the move, the rule finds nothing broken. (B) is quick, but the script lets no change in that holds a rule and code together (constraint 4). Nobody could see if the rule was bent to fit the code. (C) is right for a call that can't come back. Here the next change could call the memory from anywhere again, and nothing would stop it. (D) is a good order while a script only reports. It then lists every place that the move has to cover. Here the old calls would break the rule at once. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [PCSF-P Exam Guide: Panaversity Certified Startup Founders Professional: Domain 1. Bricks, Contracts and the Runtime Seam (14%, 10 questions)](../docs/pcsf-p-exam-guide.md#domain-1-bricks-contracts-and-the-runtime-seam-14-10-questions)

**3. C.** Once the trucks have left, the session holds nothing that anybody needs, so nothing can be lost on the way. The one repair before June goes to the start at four, without which no truck would leave (constraint 1). (A) is the lasting repair, and it belongs in June. The time before the change is enough for one leak only (constraint 1), and the start at four needs it. (B) needs people to answer at night, a few hours before the trucks leave. (D) takes a form that only the old runtime reads into another one. That is new work for a problem that lasts one night. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [Key concepts](#key-concepts)

**4. D.** Three of the five message files were wrong, and none of the others. There are 11 message files left, which is what Ingrid has time for (constraint 1). (A) is a good start when the agent's doubt shows its mistakes. It was sure of all three. (B) checks rows that will be opened anyway when they are repaired. The wrong rows were all marked clean. (C) is a good first sample, when nobody knows where the mistakes are. That sample has been taken, and it points to one kind of file. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [The work, in order](#the-work-in-order)

**5. A.** Orders leave through this one function, and the script sees who imports it (constraint 3). No other file can then order past the comparison, and the other folders can still read the food list. (B) is right when the package is used for orders and nothing else. Here three other folders need it for the food list, and the script would report all of them. (C) is what the code must do, and a test should prove it. A script that runs nothing can't see whether the comparison happens. (D) is right when files send orders straight to a web address, and the script reads addresses too. This one reads imports. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [Key concepts](#key-concepts)

**6. A.** The cook changes the number until six, and the worker can read it at any time. A number from 17:00 may be wrong by the morning, wherever it waits. (B) is the right place for an answer or a decision that exists nowhere else. Here it would be a second copy that gets old during the night. (C) brings the leak back, because the next runtime wouldn't know the file. The number would also be old. (D) gives the run the number of the evening before, and the cook may have changed it. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [Key concepts](#key-concepts)

**7. C.** The tool serves only the old runtime, so it belongs with that runtime's code. The rule then holds for every file, without a day of work. (A) makes the script pass, but Ingrid still uses the tool. (B) is quick too, but the script would then no longer guard this file, and the next exception is easier to make. (D) is right for a tool that has to work with every runtime. These sessions exist only in the old form, and nobody else needs to play them back. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [The rails](#the-rails)

**8. C.** The tool is written in the shape of one runtime's calls, so another runtime can't use it unchanged. The line in `pay.ts` is only a comment. (A) turns the two around. The comment does nothing, and the type ties a shared tool to one runtime. (B) is true about the built program. But the tool still expects `tindi`'s form of a call, and that is a leak too. (D) is right when both lines are real imports. The second one is a note about the past. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [Key concepts](#key-concepts)

**9. B.** 3 + 5 + 4 + 6 = 18. The traces can't wait, because the evals read them. Only the discount can, because the till refuses a higher one. (A) adds up the whole list. The discount can follow later, because the till already holds the limit. (C) leaves out the traces. That is right when nothing on the way to the live day reads them. (D) counts only the imports and the adapter. Pending questions would be lost, and the evals couldn't read the new runtime's traces. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [What you will build](#what-you-will-build)

**10. C.** When a trader may be woken is a rule of the worker. If it stays in this folder, the second runtime will send alerts at night. (A) makes up for a weakness of this one runtime. The rest of the worker shouldn't know about it. (B) belongs there, because the limit on the length is this runtime's own. Another one may accept the whole result. (D) is one of the jobs of this folder, because each runtime reports its work in its own form. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [Worker Bricks: One Ambient AI Worker, Any Runtime: Common mistakes](../docs/worker-bricks.md#common-mistakes)

**11. D.** In three days, the two approvals are gone, and the map takes two weeks. A copy saves them, and the full repair can wait for the map. (A) is the agreed way, and it is right for a leak that does no harm before the map is ready. This one does so in three days. (B) repairs one leak before the others are known. Only two approvals are in danger, and a copy is enough for them. (C) gives up two valid approvals that can still be saved, and it depends on owners who may have changed their minds. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [The rails](#the-rails)

**12. A.** A leak is code of the runtime inside a shared part. Halo isn't the runtime, and the worker reaches it through one file for channels. (B) sounds strict, but every worker uses some vendors. The question is whether the file knows the runtime, and it doesn't. (C) would be a fair worry if the inbox used Halo's own names. It calls only `sms.ts`, which stands between them. (D) would tie the text messages to Nimbus, and the next runtime would have none. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [Key concepts](#key-concepts)

**13. A.** The alarm for the wages is inside the runtime, and so is the state of the three open visits. The other two duties are woken from outside and lose nothing. (B) looks only at where the state waits. The wages are safe in the record, but nothing would wake the worker tomorrow, on the 5th. (C) takes the schedule for a part of the runtime. It is in the cloud, and goes on after the change. (D) is right when no vet visit is open. Three farmers will answer tomorrow, and the worker wouldn't know what about. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [Key concepts](#key-concepts)

**14. A.** The rule is right, and the script misses one way around it. The search for addresses closes it, and the weather and tide tools go on. (B) finds a call only after it was made and paid for. The script should stop the change before that. (C) leaves the decision to a person each time, and the list grows with every new tool. The addresses are known, so a script can decide. (D) is stronger, and right when no other tool needs the web. Here it would stop six tools that do nothing wrong. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks). Read:* [The architecture](#the-architecture)

</details>

## Submission checklist

- [ ] The worker and its MCP server run as `bricks-step-01-<part>` on the Neon branch `bricks-step-01`, with the reference day and quiet days passing as before
- [ ] `INVENTORY.md` covers every file, with every leak quoted and assigned to a step, and the rows you corrected noted in `NOTES.md`
- [ ] The wake table traces each of the reference day's events to what woke the worker and where its state waited
- [ ] `ARCHITECTURE.md` written by you, with boundary rules a script can check
- [ ] `scripts/check-architecture.sh` runs in CI and reports every runtime import outside `src/runtime/` and every model call outside `src/models/`
- [ ] Ledger Desk's answer in `NOTES.md`
- [ ] **Tenant isolation:** the cross-tenant suite you brought passes on `bricks-step-01`, Crescent Sweets' look-alike MF-2291 included
- [ ] **Evals:** the reference day's and quiet days' scores with your existing runner, recorded in `NOTES.md`
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-01-done` and pushed

## References

- [Worker Bricks](../docs/worker-bricks.md)
- Book: [Chapter 4, The Architecture in One Picture](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/), [Chapter 32, Choosing the Foundation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/), [Chapter 40, Composable AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/overview/)
- [Part II's reference day](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/reference-day.md)

---

[← Step 00: Readiness Check](../step-00-readiness-check/) · [Roadmap](../README.md#roadmap) · [Step 2: The Eval Contract →](../step-02-the-eval-contract/)
