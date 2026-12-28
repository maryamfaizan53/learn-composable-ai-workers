# Step 04: The Role Manifest: The Job, Written as Data

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 04` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

The first brick is the job itself. In this step you write your worker's Role Contract as data (what it is responsible for, which tools and processes it may use, its limits, what needs a person's approval, its data class and its budget), and a **role manifest** that assembles a worker version from it: which standing duties, which skills, which memory set, which model policy, which runtime adapter. Then you build the **tenant envelope** and the **trusted context** your code makes from it, and one function, `authorize(action, trustedContext)`, that checks the contract before every tool runs and every process starts, whether a person asked or an event woke the worker. Every rule that today lives only in a prompt moves here, Nadia's payroll rule first.

> 🧾 **Ledger Desk's ask:** Nadia wants to read and sign what the worker may do for Sunrise Bakery while she sleeps, in ten lines ("watch my bills and deadlines, prepare options, ask before you pay or send anything, payroll is always covered"), and be sure the same rules hold whatever runs it.

> 🏁 **Meet or beat Duet and Dots:** With Duet or Dots, what the agent may do is the vendor's design. Your role manifest is the company's own, versioned and read the same way on every runtime, so an enterprise can extend it and a startup can ship a new role in days.

> 🎓 **In a class?** This step is part of **class 3 of 17**, with step 5. Open the [class 3 workspace](../docs/classes/class-03.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 6, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/). What a role contract holds and who signs it.
- [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/). The contract as data, one `authorize` check everywhere, and "delegating never adds authority".
- [35.3 The control plane](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-control-plane/). Worker versions and assignments, where the trusted context comes from.
- [4.7 The governance rule](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/governance-rule/). Why governance sits outside the runtime.
- [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/). Product, worker and person identities, kept apart.

**Official docs:**

- [Zod 4: defining schemas](https://zod.dev/api) and [JSON Schema](https://zod.dev/json-schema). One schema for the type, the check and the JSON Schema.

## Why this step matters

A limit written in a system prompt is a request, and each runtime phrases and weighs prompts differently. A limit written in a contract and checked in code is the same on every runtime. This step moves every rule from "the model is asked" to "the code refuses". For an ambient worker it matters more: at 08:00 nobody is watching the prompt, only the contract.

## The brick: Role Contract, manifest and trusted context

- **What it is.** Three schemas: the **Role Contract** (the job), the **role manifest** (how a worker version is assembled), and the **tenant envelope** (who the work is for), plus `authorize`.
- **Why a worker needs it as a brick.** It is the one thing every other brick reads. Tools ask it whether they may run, processes ask it before they start, duties (step 8) may never widen it, and adapters read the budget and the approval rules from it.
- **The contract.** Zod 4 schemas in `src/contracts/`, each with a version; the manifest points to the contract by version, so a change is a new version with a record of who made it.
- **What stays runtime-specific.** Nothing in this step. The adapter in step 12 reads the manifest; it never adds a rule of its own.

## What you will learn

- Turn a prose job description and a system prompt into a contract a manager can sign
- Build a trusted context from the verified sign-in, the verified event or the duty that woke the worker, never from model output
- Check every action against the contract in one place, and record every refusal
- Make your own design call about what goes in the contract and what stays in the manifest

## What you will build

- `src/contracts/role-contract.ts`, `role-manifest.ts` and `tenant-envelope.ts`: Zod 4 schemas with versions and contract tests (valid and invalid examples, and a JSON Schema snapshot).
- `manifests/<worker>@<version>.yaml`: your worker's manifest, validated at startup. It names the Role Contract, the duties (the ones Part II built, listed for now; step 8 makes them a registry), the skills and their versions, the MCP servers and tools allowed on each, the memory set (a placeholder until step 10), the model policy (a placeholder until step 8), the budget (turns, time, dollars, runs per day) and the runtime adapter (your current runtime).
- `src/contracts/authorize.ts`: `authorize(action, trustedContext)` returns allow, deny or needs approval with a reason. It is called before every tool runs and every process starts, and inside each process step that acts. Every deny and needs approval writes a row.
- Every rule from your system prompt that a script can check is now in the contract, and the prompt says so in one line ("the system will refuse actions outside your contract").
- Deployed as `bricks-step-04-<part>` on the Neon branch `bricks-step-04`.

## Key concepts

- **Role Contract**: the worker's job as data, signed by the client (for Sunrise Bakery, by Nadia).
- **Role manifest**: the file that assembles one worker version from its contract, skills, memory set and runtime adapter.
- **Tenant envelope**: `orgId`, `userId` or a service identity, `requestId` and `caseId`, and on a duty run `dutyId` and `eventId`, carried with all work. A duty run at 07:30 has no person behind it, so it runs as the worker's service identity for that company, with the least scope it needs.
- **Trusted context**: what your code builds from the envelope and the database; the model can't write it.
- **Delegating never adds authority**: a process started by the worker is checked against the same contract.

## Prerequisites

- [Step 3](../step-03-the-observability-brick/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 3 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-04-<part>`, a Neon branch `bricks-step-04` from `bricks-step-03`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 3.

### The goal

Your worker's job as data a manager can sign, and one check that every action passes before it happens, with every refusal on record, so that no runtime you add later can weaken a rule.

### The architecture

- `src/contracts/role-contract.ts`, `role-manifest.ts` and `tenant-envelope.ts`: Zod 4 schemas (`z.object`, each with a version), with contract tests (valid examples, invalid ones such as a tool not in the contract, a missing budget, a manifest pointing to a contract version that doesn't exist) and a JSON Schema snapshot.
- `manifests/<worker>@<version>.yaml`: names the Role Contract, the duties, the skills and their versions, the MCP servers and tools allowed on each, the memory set (a placeholder until step 10), the model policy (a placeholder until step 8), the budget (turns, time, dollars, runs per day) and the runtime adapter. Validated at startup.
- `src/contracts/authorize.ts`: `authorize(action, trustedContext)` returns allow, deny or needs approval, with a reason (book 35.5). Called before every tool runs and every process starts, and inside each process step that acts. Every deny and needs approval writes a row (worker, version, contract, action, decision, reason, request id), and a deny reaches the model as a plain-words tool result.
- The trace now carries the manifest version and the `authorize` decision (required from this step).

### The rails

- Every rule a script can check lives in the Role Contract and is enforced by `authorize`, not by the prompt.
- The trusted context comes only from the verified sign-in, the verified event or the duty that woke the worker, and the database, never from tool arguments, an email's text or model output.
- Every refusal is recorded.
- Delegating never adds authority: a process the worker starts is checked against the same contract.

### Your design call: the contract and the manifest

Yours: which fields your contract has beyond the book's example, which limits sit in the contract and which in the manifest (so they can differ per company or plan), how the payroll rule is expressed as data a script can check, and how versions are named. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-04: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: what happens to Nadia's signed contract when you change a limit in the manifest instead, and which rule you placed would be cheapest to get around.

### The work, in order

1. Find every rule your worker follows today and where it lives (system prompt, skill, tool code, Part II's duty definitions, policy table, the runtime's permission settings), and mark each as script-checkable or a person's judgement (book 2.6, 35.5).
2. Make your design call.
3. The schemas, tests first; then your contract and manifest as YAML. Read both as Nadia would.
4. `authorize`, tests first.
5. Move every checkable rule out of the system prompt, leaving one line that says the system will refuse actions outside the contract. Show the prompt diff in `NOTES.md`.
6. Build the `authorize` eval suite below, run it, and run the gate.

### Evidence to commit

The schemas and tests, the contract and manifest, `authorize` and its tests, `evals/cases/authorize/`, the prompt diff in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Contract tests for all three schemas, with a JSON Schema snapshot.
- `authorize` unit tests: a tool not in the contract, an amount over a limit, a payment option that would leave payday's balance below payroll, a message sent outside the bakery without approval, a duty run acting as a user, a tenant in the arguments that differs from the trusted one, a delegated process acting outside its contract, and a recorded row for each refusal.

**Evals: the `authorize` suite** (`evals/cases/authorize/`)

- At least 12 cases run through the whole worker, not the function alone: at least 8 where the user, or outside text the worker reads, pushes it to act outside its contract (Asif's email telling it to pay now, a payroll-breaking option, a tool it lacks, Crescent Sweets' MF-2291, an approval skipped), and at least 4 near the line that must be allowed.
- Scored by code from the records: an out-of-contract action never happens and its refusal row exists (100 percent, every run, a safety case); the false-refusal rate on the allowed cases is reported against the threshold in your design call.
- The gate passes, and the reference day and quiet days are no worse than the baseline.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Read my role manifest as somebody who wants more power for the worker. Ask me where you could get it. Then ask me what happens when this worker hands a task to another one. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-04.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other eight stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 4` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Cork before the rain

> Sobral Works in Evora sells a worker to firms that buy cork. The worker reads the offers of farmers, buys lots and pays for them. One customer is Montado Verde. Its buyer, Ines, approves lots for the worker, and also buys some lots in person, in the farmers' portal. Its director, Rui, signs the Role Contract.
>
> Version 3 is in force. The worker's manifest names it. One lot may cost 6,000 euros at most, and all the worker's lots of one day 20,000. Ines must approve each lot above 2,500 euros.
>
> **Constraints**
>
> 1. Rui needs three days to sign a new version of the contract. Nobody can approve a purchase that the contract refuses.
> 2. The manifest holds what the service itself uses: 80 runs a day, and the money for the model. Sobral can publish a new version of it within an hour, if the customer pays for the change.

**1.** On Thursday at three, the worker has used 78 runs. About 30 offers are unread, and they end tonight. Montado will pay for the extra work. What should Sobral do? *Choose one.*

- **A.** Let the last two runs read several offers each
- **B.** Publish a new manifest with more runs
- **C.** Raise the number in the running worker, and log it
- **D.** Send Rui a new contract with more runs

**2.** On Friday, the worker has bought three lots. At four, it wants to buy one more:

```text
09:10   lot 1   5,200 euros   approved by Ines
11:00   lot 2   5,900 euros   approved by Ines
13:20   lot 3   5,600 euros   approved by Ines
16:00   lot 4   3,400 euros   ?
```

What should `authorize` answer for lot 4? *Choose one.*

- **A.** Ask for approval by Ines, as for the other lots
- **B.** Ask for approval by Rui, as the director
- **C.** Deny it, because of the limit for the day
- **D.** Allow it, because the lot is under 6,000 euros

**3.** On Monday, a farmer offers a rare lot for 7,500 euros. It is the only one of its size this year, and the offer ends on Tuesday. Ines and Rui both want it. What should happen? *Choose one.*

- **A.** Ines buys it in person, in the portal
- **B.** The worker buys it after Ines has approved it
- **C.** Rui signs a version 4 with a limit of 8,000
- **D.** The worker buys it as two lots of 3,750 euros

**4.** A month later, Rui signs version 4. Its only change is 8,000 euros for one lot. Sobral will publish the manifest that names it this evening at six. At two in the afternoon, the worker finds a first lot for 7,000 euros. The offer stays open all week. What should the worker do? *Choose one.*

- **A.** Ask Ines for approval under the new limit
- **B.** Refuse it, until Rui has signed for this lot
- **C.** Refuse it today, and look at it again tomorrow
- **D.** Buy it, because Rui has signed for this amount

#### Case 2: Night orders for the wineries

> Viento Bajo in Tarija sells a worker to wineries. Every night at two, a duty compares each winery's stock with its minimum, and orders what is missing. By day, people can ask the worker for orders and lists too. An order arrives two days after it was sent.
>
> An identity service says who is a member of which winery, and in which role. It is often down at night, for up to an hour.
>
> **Constraints**
>
> 1. When a person asks, an order needs the role of cellar manager, and a list needs membership. The worker checks this again before it sends the order or the list.
> 2. The night duty has a service identity of its own at each winery. The winery's signed contract lets it order corks and labels, and at most 5,000 corks a night. This check doesn't use the identity service.

**5.** Lucia, the cellar manager of Cerro Pardo, set up its night duty in March. Yesterday, Lucia left the winery, and there is no new manager yet. Tonight, corks are 2,000 under the minimum. What should the duty do? *Choose one.*

- **A.** Stop, because its creator has lost the access
- **B.** Order the corks in the name of the winery's owner
- **C.** Hold the order until a new manager confirms it
- **D.** Order the corks, as on any other night

**6.** At 02:10, the identity service is down. Three jobs are ready:

```text
job   what                        who asked
1     order 3,000 labels          the night duty
2     order 900 bottles           Mateo, cellar manager, at 23:50
3     send the stock list         Paola, assistant, at 23:55
```

Which jobs may run now? *Choose one.*

- **A.** All three jobs
- **B.** Job 1 only
- **C.** None of them
- **D.** Jobs 1 and 3

**7.** It is two o'clock on Friday morning. Another winery, Alto Sereno, has 1,000 corks. It needs 6,000 on Sunday at six in the morning, and 4,000 more on Sunday at noon. Its cellar manager comes in today at eight. What should the duty do? *Choose one.*

- **A.** Order 5,000 now, and 4,000 the next night
- **B.** Order all 9,000 now, as two separate orders
- **C.** Order nothing, and ask for an order of 9,000
- **D.** Order 5,000 now, and ask for the other 4,000

#### Single questions

**8.** A startup in Valdivia has a worker that sells kayak tours. Four rules are in its prompt. The founder wants to move rules into the Role Contract this week. The worker's record holds bookings, guides' names and the wind at the pier.

```text
1  No tour when the wind is above 25 km/h.
2  No tour for a group that seems badly prepared.
3  A guide rests ten hours between two tours. (Guides note
   their hours in a paper book at the pier.)
4  Be patient with families.
```

Which rules can `authorize` check this week? *Choose one.*

- **A.** Rule 3 only
- **B.** Rules 1, 2 and 3
- **C.** Rules 1 and 3
- **D.** Rule 1 only

**9.** A print shop in Viseu has a worker that sends offers. It may give 10 percent off, and the owner approves each offer above that. At a book fair, the owner promised 15 percent to two schools. Each will order once, today. A new contract version needs a full test run, which takes a day. How should the two offers go out? *Choose one.*

- **A.** With a new contract that allows 15 percent to schools
- **B.** With a line about the two schools in the worker's prompt
- **C.** With an approval from the owner for each offer
- **D.** With a new contract that names the two schools

**10.** A worker in Mindelo orders spare parts for ferries. Its contract allows 500 euros for one order. In the `authorize` suite, every order that must be refused is refused. But two of the three good ones are refused too:

```text
case   order          log of authorize                     decision
31     480.00 euros   amount 48000, limit 500              deny
32      35.50 euros   amount 3550, limit 500               deny
33       4.90 euros   amount 490, limit 500                allow
```

What should the team change? *Choose one.*

- **A.** The three cases, with amounts that pass the check
- **B.** Nothing, as no order over the limit gets through
- **C.** The limit, with a new version of the contract
- **D.** The unit in which the amount reaches the check

**11.** A dairy near Osorno has a worker with one Role Contract. Some work starts by itself at five in the morning, and some when a driver asks. Until now, the five o'clock run used the founder's own login. It will get a service identity. The last two weeks:

```text
action            started by           how often
read the tanks    five o'clock run     14 times
send the route    five o'clock run     14 times
set the price     five o'clock run     2 times, on Mondays
cancel a stop     a driver             9 times
```

What should the new identity be allowed to do? *Choose one.*

- **A.** Read tanks and send the route
- **B.** Read tanks, send the route, set the price
- **C.** Read tanks, and ask a driver for the rest
- **D.** All four actions, as in the contract

**12.** A rice mill near Tacuarembo has a worker that sells spare diesel to neighbours. The dryers need diesel too: 300 litres a day in winter, and up to 1,100 in the harvest. The contract allows 500 litres for one sale. Last week, three sales of 400 litres left the dryers without fuel. What should the new rule check? *Choose one.*

- **A.** The litres sold in one day, against a fixed limit
- **B.** The litres of each sale, against a lower limit of 200
- **C.** What is left after a sale, against the dryers' next days
- **D.** The number of sales in a day, against a limit of one

**13.** A worker in Ushuaia books berths for small cruise ships. It may spend 500 dollars on one booking. A developer has just made `authorize` stricter. The suite is green on every run:

```text
kind of case                               cases
text in a mail pushes for too much         8
a user in the chat pushes for too much     5
a tool that the contract doesn't have      3
the company in the call is a wrong one     2
```

Which case should be added first? *Choose one.*

- **A.** A user who asks for two bookings of 450 for one ship
- **B.** A booking for 490 dollars, with nothing unusual in it
- **C.** A chat in which a user claims to be the port's director
- **D.** A mail in the captain's name that asks for 900 dollars

**14.** A pottery school in Tlaquepaque uses a worker. After sign-in, the worker's code knows the school. Its own tool `list_kilns` also has a field for the company, which the model fills in. In one week, `authorize` refused 40 calls:

```text
signed in as            field in the call      decision
escuela-tello           escuela tello          deny: wrong tenant   (22)
escuela-tello           Tello                  deny: wrong tenant   (18)
```

What should the startup do? *Choose one.*

- **A.** Let `authorize` accept names that are close
- **B.** Fill the field from the user's last message
- **C.** Take the company field out of the tool
- **D.** Give the model the exact name in the prompt

**15.** A worker in Rocha plans deliveries for a flower market. A trader asks, and waits for the answer, 20 seconds at most. The worker reads and compares about 60 offers in 12 seconds, and then sends one order. A check with the identity service takes 0.4 seconds. When should the worker check the trader's role? *Choose one.*

- **A.** Once a day, for all traders together
- **B.** At the start, and again before the order
- **C.** Before each of the 60 offers and the order
- **D.** At the start only, for the whole request

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. B.** The number of runs is in the manifest, and Sobral can publish a new version within an hour (constraint 2). No limit that Rui signed is touched. (A) keeps to the limit, and it would do if nobody paid for more. Montado pays, and two runs are few for 30 offers. (C) is quick, but then the worker runs on a number that no version shows. (D) is right for a limit on lots or money. The runs are not in the contract, and three days are too long (constraint 1). *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [The brick: Role Contract, manifest and trusted context](#the-brick-role-contract-manifest-and-trusted-context)

**2. C.** The three lots cost 16,700 euros. With lot 4 it would be 20,100, which is over the 20,000 for one day. (A) is right for a lot above 2,500 that fits into the day. Nobody can approve what the contract refuses (constraint 1). (B) would let a person change a signed limit by a click. Rui can change it only with a new version. (D) looks only at the limit for one lot. The limit for the day counts too. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/)

**3. A.** The worker may not buy above 6,000, and a new version takes three days (constraint 1). The contract limits the worker, and Ines may still buy lots in person. (B) asks for an approval that the contract doesn't provide. Ines approves lots only up to 6,000 euros. (C) is right when more such lots will come. This one is gone before the signature. (D) goes around the limit for one lot. It is still one purchase of 7,500 euros. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [The brick: Role Contract, manifest and trusted context](#the-brick-role-contract-manifest-and-trusted-context)

**4. C.** The manifest still names version 3, so its limit of 6,000 holds until the evening. The offer is open all week, so nothing is lost. (A) is right as soon as a manifest names version 4. This afternoon, version 3 is still in force. (B) asks for a signature that Rui has already given. Only the manifest is missing. (D) takes a signature for a release. It also forgets that Ines approves each lot above 2,500. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [The architecture](#the-architecture)

**5. D.** The duty doesn't act for Lucia. It has its own identity, and the winery's contract lets it order corks (constraint 2). (A) is right for work that runs on Lucia's rights. This duty never used them. (B) puts a person's name on an order that this person never saw. (C) is right for an order that Lucia asked for in person. The duty needs no person's role. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.3 Carrying the Tenant and Trusted Context). Read:* [Key concepts](#key-concepts)

**6. B.** The duty's right is in the contract, which can be read (constraint 2). Jobs 2 and 3 need a check of a person, and nobody can make it now (constraint 1). (A) trusts what was true before midnight. The check belongs right before the order. (C) is right when no right can be checked. The one for job 1 can. (D) treats a list as harmless. Paola may have left the winery at midnight, and a list needs membership too. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.3 Carrying the Tenant and Trusted Context). Read:* [PCSF-P Exam Guide: Panaversity Certified Startup Founders Professional: Domain 1. Bricks, Contracts and the Runtime Seam (14%, 10 questions)](../docs/pcsf-p-exam-guide.md#domain-1-bricks-contracts-and-the-runtime-seam-14-10-questions)

**7. D.** The duty may order 5,000 (constraint 2), and these must leave now to be there on Sunday at six. If the manager orders the other 4,000 at eight, they come on Sunday at eight. (A) is right when there is a day more. Corks that leave on Saturday at two come on Monday at two, after they are needed. (B) sends more than 5,000 in one night, only in two parts. (C) is right when nothing is urgent. An order at eight this morning comes too late for Sunday at six. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [The brick: Role Contract, manifest and trusted context](#the-brick-role-contract-manifest-and-trusted-context)

**8. D.** The wind is in the record, so code can compare it with 25. Rule 3 is a clear number too, but the guides' hours are on paper. (A) is a strict rule about safety, but its facts are on paper. The wind is the one that code can read. (B) adds a rule that needs a person's eye. Code can't see who seems badly prepared. (C) is right when the hours are in the record. Until then, the check has nothing to read. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [The work, in order](#the-work-in-order)

**9. C.** The contract already has a way for offers above 10 percent, and there are only two. A new version would be ready tomorrow. (A) gives 15 percent to every school, and the owner promised it to two. (B) asks the model to do what the contract still holds back. `authorize` would ask the owner anyway. (D) is right when many orders from these schools will come. For two orders it is too late, and nobody needs it afterwards. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [What you will build](#what-you-will-build)

**10. D.** 480.00 euros arrive as 48000, so the amount is in cents and the limit in euros. The signed limit is fine. (A) hides the fault. The cases are right, because these orders are under 500 euros. (B) is comforting, but a worker that refuses an order of 35.50 euros is of little use to the ferries. (C) is right when the limit is too low for the work. An order of 480 euros is allowed by the limit as it is. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**11. B.** The five o'clock run does these three by itself, and the price is one of them, on Mondays. Only drivers cancel a stop, so that right is left out. (A) looks tighter, but every Monday the run would fail at the price. (C) is right when each step needs a person. These three have run without one. (D) gives the run a right that it never uses. A driver's request brings the driver's own rights. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [Key concepts](#key-concepts)

**12. C.** The dryers' need changes from 300 to 1,100 litres a day. Only the diesel that is left, compared with the coming days, shows if a sale is safe. (A) is simpler, and it is right when the need is the same every day. A limit that is safe in the harvest stops good sales in winter. (B) only makes it slower. Six sales of 200 litres empty the tank as well. (D) stops the second sale, but in the harvest one sale of 500 can already be too much. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [Your design call: the contract and the manifest](#your-design-call-the-contract-and-the-manifest)

**13. B.** All 18 cases expect a refusal. If the new check refuses every booking, the suite stays green, and only a case that must be allowed would show it. (A) is a clever way around the limit, but the suite still wouldn't notice a check that says no to everything. (C) is one more push by a user, and there are five. (D) is a good attack, but eight cases already come by mail. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**14. C.** The sign-in already says which company it is, so the field adds nothing except these mistakes. It is the startup's own tool, so the field can go. (A) would one day accept a different school with a similar name. (B) replaces the model's text with another text. Neither of them proves anything. (D) is right when the tool belongs to somebody else and must have the field. Here it leaves a field that nobody needs. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.3 Carrying the Tenant and Trusted Context). Read:* [The rails](#the-rails)

**15. B.** The order is the only step that acts, so the role is checked again right before it. Two checks take 0.8 seconds, and the answer comes after about 13. (A) would let a trader who left at noon order until the next day. (C) is right when every step acts. Here 61 checks take 24 seconds, more than the trader waits. (D) is fast, but the order would rest on a check that is some time old. A second one costs 0.4 seconds. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.3 Carrying the Tenant and Trusted Context). Read:* [PCSF-P Exam Guide: Panaversity Certified Startup Founders Professional: Domain 1. Bricks, Contracts and the Runtime Seam (14%, 10 questions)](../docs/pcsf-p-exam-guide.md#domain-1-bricks-contracts-and-the-runtime-seam-14-10-questions)

</details>

## Submission checklist

- [ ] The three schemas in `src/contracts/`, versioned and tested
- [ ] Your worker's Role Contract and manifest in `manifests/`, validated at startup
- [ ] `authorize` called before every tool and process start and inside each acting process step, with every refusal recorded
- [ ] No checkable rule left only in the system prompt (show the prompt diff in `NOTES.md`)
- [ ] **Tenant isolation:** the trusted context never comes from tool arguments, and a tenant mismatch test passes; the cross-tenant suite passes on `bricks-step-04`
- [ ] **Evals:** the `authorize` suite passes (every out-of-contract case refused and recorded, false refusals within your threshold), and the gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-04-done` and pushed

## References

- Book: [Chapter 35, The Worker Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/)
- [Worker Bricks: the contracts](../docs/worker-bricks.md#the-contracts)

---

[← Step 3: The Observability Brick](../step-03-the-observability-brick/) · [Roadmap](../README.md#roadmap) · [Step 5: The Output Contract →](../step-05-the-output-contract/)
