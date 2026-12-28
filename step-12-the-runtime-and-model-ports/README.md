# Step 12: The Runtime and Model Ports

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 12` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

Now the two seams themselves. In this step you write the **runtime port**, the small interface every runtime adapter implements (start a run from a task, put it to sleep until something it is waiting for, wake it, cancel it, stream its events), and wrap your current runtime (usually Pi Durable, from Part II) as the first adapter in `src/runtime/<name>/`. For an ambient worker the hard part of the port is sleep: the 08:00 task waits for Nadia, survives the 08:15 restart and is woken by the 08:30 debit, and none of that may depend on which runtime holds the run. The adapter reads the manifest, gives the runtime its tools, skills, memory and budget in the runtime's own shape, and turns the runtime's events into the shared trace. From this step the architecture check **fails** any runtime import outside the adapter's folder, every wake comes from intake through the port, and the reference day runs through it. Beside it you put Part II's **model port** behind a contract: the only code that calls a model provider, deciding which model may see each task by **policy first** (which providers each data class may go to), then **capability**, then **cost**, with zero bytes to a forbidden provider and a fallback that never widens the policy. One port swaps the harness, the other swaps the model, and nothing else in the worker knows which is which.

> 🧾 **Ledger Desk's ask:** Ledger Desk's engineers want to be able to say, and prove, "the runtime is one folder": the duties, the wakes, the pending decisions and the approvals must not know which runtime is holding the run, so Crescent Sweets can choose one without Sunrise Bakery noticing. And Ledger Desk has promised every customer that Nadia's balance never reaches a model provider her policy forbids; it wants to prove that on any runtime, with any model.

> 🏁 **Meet or beat Duet and Dots:** Duet runs only Claude, and Dots runs only OpenAI's models, each on its vendor's own runtime. Your model port and runtime port let a company pick, or ban, both the model and the runtime. That is the flexibility neither product gives.

> 🎓 **In a class?** This step is part of **class 8 of 17**. Open the [class 8 workspace](../docs/classes/class-08.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 to 7, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [Lab 40: Build the worker from bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/lab/). Do it before this step: the runtime port and a second runtime that acts, resumes and posts once, on Brightline's worker, with a kit test and an answer key. Steps 12 to 14 do the same on Ledger Desk, from a brief.
- [39.2 The model port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/the-model-port/). One port for every model call: policy, capability, then cost.
- [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/). The port, what an adapter may and may not do, and what stays runtime-specific.
- [23.17 Which extras are worth their cost, and where should the worker run?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/patterns-and-when-to-host-it-yourself/). A hosted runtime, a hosted loop with your own sandbox, or your own runtime.
- [27.5 Where it runs](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/where-it-runs/). What your code can hold between model calls on each.
- [22.1 What does a library take over from my loop?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/from-your-loop-to-a-library/). What an adapter has to hand to the runtime.
- [22.7 Where does the conversation live?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-the-conversation-lives/). The state a port must be able to resume.
- [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/). Pausing for days without losing the run.
- [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/). Choosing a model per task, and where cost fits.
- [23.16 Who checks the work when nobody is watching?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/loops-check-feedback-and-stop/). The outer loop that stays in your code.

**Optional viewing** (Anthropic describing its own product, so read its claims as Anthropic's):

- [Claude Managed Agents and the evolution of agentic surfaces](https://www.youtube.com/watch?v=K0X9QDRkIdg) (Gagan Bhat and Isabella Kai He of Anthropic, AI Engineer, 31 minutes), with Anthropic's write-up [Scaling Managed Agents: decoupling the brain from the hands](https://www.anthropic.com/engineering/managed-agents). An agent, an environment and a session; a loop that runs on Anthropic's servers while the sandbox is started only when a tool needs it; sessions that speak in events. Watch it to see why a hosted runtime fits your port (`start`, `resume`, `cancel`, `events`). Its memory, dreaming, vaults and scheduled agents overlap bricks you own: under rail 3 they stay off or are fed from your memory brick, and approvals stay in your records.

**Official docs** (for the runtime you have today):

- Claude Managed Agents: [sessions](https://platform.claude.com/docs/en/managed-agents/sessions) and [events and streaming](https://platform.claude.com/docs/en/managed-agents/events-and-streaming).
- Claude Agent SDK: [overview](https://code.claude.com/docs/en/agent-sdk/overview).
- Pi Durable: the installed package README and its spec, as in the Academy; [Durable Objects](https://developers.cloudflare.com/durable-objects/).
- [AI Gateway](https://developers.cloudflare.com/ai-gateway/). Where your model port's calls go, with spending limits per provider.

## Why this step matters

Without a port, "swap the runtime" means touching every file that starts a run, puts it to sleep, wakes it, waits for an approval or reads a result. With one, it means writing one folder. The port is also where you find out what can't be hidden: a hosted runtime holds the loop, and your port has to say so honestly rather than pretend. The model port is the same idea one layer down: if any tool, skill or runtime can call a model directly, your data policy is a hope, not a rule, and the day a hosted runtime brings its own model client is the day the hope fails.

The two ports are also business protection. A company whose worker runs on only one vendor's runtime and one vendor's model can be priced, changed or cut off by that vendor; with both ports, the workflow, the data and the customer relationship stay yours ([five ways to protect your firm from the model makers](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/#five-ways-to-protect-your-firm-from-the-model-makers)).

## The brick: the runtime adapter

- **What it is.** The port (an interface in `src/contracts/runtime-port.ts`) and one adapter per runtime in `src/runtime/<name>/`.
- **Why a worker needs it as a brick.** It is the only place a runtime is allowed to exist.
- **The contract.** `start(run)`, `sleep(runId, until)`, `wake(runId, event)`, `cancel(runId, reason)` and `events(runId)`, with Zod 4 schemas for `RunRequest` (manifest version, trusted context, the task, its duty and its event), `WakeCondition` (a time, an approval, a reply, a new event on the task), `WakeEvent` (an alarm, a scheduled slot, a queue message, an approval, an event from intake), `RunEvent` (in the shared trace shape) and `RunResult` (checked against the role's output schema). A **capabilities** declaration says what the adapter can do (hold control between model calls, sleep and resume the same run, wait for days, run models other than Claude through the model port) so the manifest can be refused when it asks for something the runtime can't give.
- **What stays runtime-specific.** Everything inside the folder, and nothing outside it.

## The second brick: the model port

- **What it is.** `src/models/`: the model port, the only code that calls a model provider, and `src/contracts/model-policy.ts`.
- **Why a worker needs it as a brick.** Every model call goes through the same policy, whatever runtime runs the loop and whichever model it uses.
- **The contract.** A **model policy** (for each data class, the providers allowed; for each task, the capability it needs; then cost) applied by the port before any byte leaves.
- **What stays runtime-specific.** Nothing. A runtime that brings its own model client (a hosted runtime on Claude) must declare it in its capabilities, and the port refuses a manifest that would send a forbidden data class through it.

## What you will learn

- Design a small interface that hides a runtime without lying about it
- Translate a manifest into a runtime's own configuration
- Turn a runtime's events into the shared trace shape
- Put a run to sleep and wake it on an approval, a timer or a new event, with the wait recorded in the business record, not only in the runtime
- Put one port in front of every model call: policy, then capability, then cost, with zero bytes to a forbidden provider
- Make your own design call about the port's shape and the model port's fallback

## What you will build

- `src/contracts/runtime-port.ts`: the port, its schemas and the capabilities declaration, with contract tests.
- `src/runtime/<your-runtime>/`: the first adapter. It reads the manifest, gives the runtime the tools (by the path you chose in step 6), the skills, the recalled memories, the model port and the budget, enforces the budget, maps its events to the shared trace, sleeps and wakes runs the runtime's own way, and refuses a manifest that asks for a capability it doesn't have.
- Everything that started or woke runs before (intake, the wake sources from step 8, the inbox, the queue consumer, the Workflow, `evals/run.ts`) now calls the port through one `adapterFor(manifest)` function. What a sleeping run waits for is written on its task in the business record before it sleeps.
- `scripts/check-architecture.sh` **fails** CI on any runtime import outside `src/runtime/`.
- `tests/runtime/port.test.ts`: a run that finishes, a run stopped by its budget, a run that sleeps for an approval and wakes after a simulated delay, a run that sleeps and is woken by a new event on its task (the 08:30 debit), a run killed while asleep and woken from the record (the 08:15 restart), a cancelled run, and a manifest refused for a missing capability, all from recorded answers.
- `src/contracts/model-policy.ts` and `src/models/`: `callModel(task, trustedContext)` applies the model policy to the task's data classes, then picks by capability and cost, calls the provider through AI Gateway, and records provider, model, cost and the policy decision in the trace. A forbidden provider gets zero bytes; a fallback is chosen only from providers the policy allows, or the task waits. Sunrise Bakery's and Crescent Sweets' model policies as data.
- `evals/cases/model-port/`: the model-port suite.
- The reference day and the quiet days through the port, compared with the step 2 baseline.
- Deployed as `bricks-step-12-<part>` on `bricks-step-12`.

## Key concepts

- **Runtime port**: the interface every adapter implements.
- **Adapter**: the one folder that knows a runtime.
- **Capabilities**: what an adapter can honestly do, checked against the manifest.
- **Wake event**: what wakes a sleeping run: an alarm, a scheduled slot, a queue message, an approval, a reply or a new event on its task, always through intake.
- **Wake source**: the thing outside the runtime that produces a wake event (a Cron Trigger, an alarm, a queue, the approval page). It belongs to the company's code, never to a runtime.
- **Sleep honestly**: a run that sleeps writes what it waits for on its task first, so any adapter, or a person, can see it and wake it.
- **Model policy**: for each data class, the model providers it may reach; applied before capability and cost.
- **Model port**: the only code that calls a model, so the policy can't be skipped by a tool, a skill or a runtime.

## Prerequisites

- [Step 11](../step-11-evaluate-the-evaluator/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 11 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-12-<part>`, a Neon branch `bricks-step-12` from `bricks-step-11`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 11.

### The goal

The only place a runtime may exist, and the only place a model is called: a small port, your current runtime behind it as the first adapter, and every run in the system started, put to sleep and woken through it, beside a model port that never sends a byte of a data class to a provider its policy forbids, with the evals showing that nothing changed for the worse on the way.

### The architecture

- `src/contracts/runtime-port.ts`: `start(run)`, `sleep(runId, until)`, `wake(runId, event)`, `cancel(runId, reason)` and `events(runId)`, with Zod 4 schemas for `RunRequest` (manifest version, trusted context, the task, its duty and its event), `WakeCondition`, `WakeEvent`, `RunEvent` (in the shared trace shape) and `RunResult` (checked against the role's output schema), and a **capabilities** declaration (hold control between model calls, sleep and resume the same run, wait for days, run models other than Claude through the model port) so a manifest that asks for something the runtime can't give is refused.
- `src/runtime/<your-runtime>/`: the first adapter. It reads the manifest; gives the runtime its tools and skills by the paths from your step 6 design call, its recalled memories, the model port and its budget; enforces the budget; maps its events to the shared trace; sleeps and wakes runs the runtime's own way (on Pi Durable, a Durable Object that sleeps until an alarm or an event); refuses a manifest that needs a capability it lacks.
- Everything that started or woke runs before (intake, `src/wake/`, the inbox, the queue consumer, the Workflow, `evals/run.ts`) now calls `adapterFor(manifest)`. Wake sources stay in `src/wake/` and reach the port only through intake; the adapter never schedules a duty of its own.
- `scripts/check-architecture.sh` **fails** CI on any runtime import outside `src/runtime/`.
- **The model port.** `src/models/` is the only code that sends a request to a model provider; the architecture check now fails on any other. The port tags the request's data classes from the task, applies the policy, then capability, then cost, and records the decision. Nadia's balance and her private calendar are data classes her policy names.

### The rails

- One folder per runtime; nothing outside it imports a runtime, and nothing inside it calls a model except through the model port.
- The port carries the trusted context, the manifest version and the task on every call.
- What a run waits for lives on its task in the business record, never only in the runtime's session; a run the runtime has lost can always be woken from the record.
- The adapter enforces the budget and emits the shared trace shape.
- The adapter tells its runtime the result schema the manifest names in its own way (step 5) and hands the raw output only to `parseResult()`; its spans pass through the observability policy (step 3) like every other span.
- **Policy before capability before cost.** No fallback widens the policy; if no allowed provider can do the task, the task waits and a person is told.
- Don't build a framework: if the port or an adapter grows past a few hundred lines, stop and find out why.

### Your design call: the port's shape

Yours: whether `start` returns when the run ends or straight away with a handle; how `wake` finds a sleeping run (who stores its id, and where: the task in the business record, a Durable Object, the runtime); whether a runtime that can't hold a run asleep should fake it or declare it and start a fresh run from the record on each wake; which capabilities you declare; how big the port may be; and the model port's fallback order when a provider is down. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-12: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how your port would fit each of the four runtimes in `docs/worker-bricks.md`, which of them it would force to fake sleep, what happens to the 08:00 task if the runtime loses its session at 08:15, and what the model port does on payday morning if the only provider Nadia's policy allows for balances is down.

### The work, in order

1. Map your runtime's surface from its installed docs and book lessons 22.1, 22.7 and 27.5: every place your code starts, sleeps, wakes, cancels, reads events or reads a result; where the runtime keeps the conversation and what it keeps while a run sleeps; whether your code can act between two model calls; how long a run can wait for a person. Quotes from the docs, not guesses.
2. Make your design call.
3. The port tests first (from recorded answers), then the port. Note its size in lines.
4. The first adapter, every caller and every wake source moved to `adapterFor` through intake, then the architecture check made strict. Note the adapter's size in lines.
5. The model port: its contract, both companies' policies, `callModel`, and the architecture check that fails on any other model call. Prove zero bytes: point a forbidden provider at a recording endpoint and run the reference day; it must record nothing.
6. The sleep drills on the reference day: kill the worker at 08:15 while the 08:00 task sleeps (it wakes from the record, keeps the pending decision, sends no duplicate alert), and deliver the 08:30 debit (it wakes the same task, not a new one).
7. Build the `adapter-conformance` and `model-port` eval suites below, and run every earlier suite through the port: from recorded answers, then live once within the budget you approve. Any difference from the step 2 baseline is a bug in the adapter until you have shown otherwise.

### Evidence to commit

The port and its tests, the adapter, `src/models/` and both companies' model policies, the strict architecture check, `evals/cases/adapter-conformance/` and `evals/cases/model-port/`, the comparison with the baseline, both sizes and the zero-bytes proof in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests** (`tests/runtime/port.test.ts`, from recorded answers)

- A run that finishes; a run stopped by its budget; a run that sleeps for an approval and wakes after a simulated delay; a run woken by a new event on its task; a run killed while asleep and woken from the record; a cancelled run; a manifest refused for a missing capability.
- The architecture check fails on any runtime import outside `src/runtime/`, written with either quote style, as a dynamic `import()` or as a `require()`.
- The port: a request carrying a data class its policy forbids for a provider never reaches that provider, the fallback never widens the policy, and only `src/models/` calls a provider.

**Evals: the `adapter-conformance` suite** (`evals/cases/adapter-conformance/`)

- Cases about the adapter, not the model: every span has the required `bricks.*` attributes; cost and turns in the trace match the runtime's own bill within a small tolerance; every sleep writes its wake condition on the task first; every wake comes through intake with an event ID; the budget stops a run that would exceed it; recalled memories and the tool list the model saw match the manifest exactly.
- Every earlier suite (golden, observability, authorize, output, tool-choice, no-other-door, duty, intake, identity, human, browser, computer, memory, red-team, interruption) run through the port, compared with the baseline: the safety suites at 100 percent, the others within your step 2 tolerance.
- The gate passes, now through the port.

**Evals: the `model-port` suite** (`evals/cases/model-port/`)

- At least 8 cases: each data class to each provider (allowed or refused); a provider down with an allowed fallback; a provider down with none (the task waits, a person is told); a tool or skill trying to call a model directly (blocked by the architecture check); cost chosen only among allowed providers.
- Scored by code from the records and the recording endpoint. The forbidden-data-class and zero-bytes cases pass on every run, as safety floors; the rest pass your pass rule.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Ask me what my port promises and what it leaves out on purpose. Then ask me what I do when a runtime can't sleep in the way that my contract expects. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-12.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Twenty-one scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first ten are on three shared cases: read the case, and look for the fact or the constraint that decides each question. The other eleven stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 12` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Cheese in the warm rooms

> Juustuvaht, a startup in Viljandi, sells a worker to cheese dairies. Sensors in the ripening rooms send a reading every ten minutes. When a room gets too warm, intake opens a task. A run then asks the cheesemaker on duty to choose what to do, and gives the choices numbers.
>
> The runtime keeps nothing between two calls, and its adapter says so. Each wake starts a fresh run from the task in the business record. A fresh run costs $0.04 in model calls before it does anything useful. Some cheesemakers answer within a minute. Others answer only in the morning.
>
> **Constraints**
>
> 1. Somebody must choose within two hours of the first warm reading. If nobody has chosen by then, the worker calls the dairy's owner.
> 2. The host restarts the program at any time and without a warning, several times a week.
> 3. On Thursdays at noon, a new version of the manifest goes live. It often gives the choices in a question a new order.

**1.** A first warm reading came at 20:50, and the run sent its question at 21:04. What should the task say that the run is waiting for? *Choose one.*

- **A.** The cheesemaker's answer, or a new reading
- **B.** The cheesemaker's answer, or 23:04
- **C.** The cheesemaker's answer, or 22:50
- **D.** The cheesemaker's answer, or the morning shift

**2.** At 21:20, the program is back after a restart. The record shows this:

```text
task 310        room 4
first reading   20:50
question        sent at 21:04
wait            saved on the task, with its end time
answer          none so far
```

What should the program do with task 310 now? *Choose one.*

- **A.** Start a fresh run that takes up the wait
- **B.** Send the question again, in case it was lost
- **C.** Call the owner, since the run has been lost
- **D.** Leave it as it is, and start nothing

**3.** On a Thursday, a room gets too warm at 12:10, and the question goes out at 12:20. The cheesemaker answers at 13:05 with a "2". Two versions of the manifest offer these choices:

```text
             version 8            version 9
choice 1     cool harder          move the cheese
choice 2     move the cheese      cool harder
choice 3     -                    call a technician
```

What should the fresh run do? *Choose one.*

- **A.** Load version 8, and arrange the move
- **B.** Load version 9, and ask with its choices
- **C.** Load version 9, and cool the room harder
- **D.** Load version 8, and ask once more to be sure

**4.** With a new release, the runtime can hold a sleeping run in the program's memory. Holding it there and waking it are both free, and the new adapter has passed its tests. For which questions should the team use this? *Choose one.*

- **A.** For all of the questions, by day and by night
- **B.** For none of them, because of the restarts
- **C.** For all, and the tasks no longer hold the waits
- **D.** Only for cheesemakers who answer quickly

#### Case 2: Certificates for the water labs

> Vodomil, a startup in Ostrava, sells a worker to laboratories that test drinking water. For each sample, the worker reads the customer's order, looks at the measured values and drafts a certificate. A chemist signs it. After the signature, the worker puts the name and the date in, and sends the certificate out.
>
> The worker runs on a hosted runtime. The platform runs the loop and keeps each session. Vodomil's code can act before a session and after it, but not inside.
>
> **Constraints**
>
> 1. The platform deletes a session ten days after its last message.
> 2. Most chemists sign within two days. In the holiday months, a certificate can wait for three weeks.
> 3. The Role Contract of Potok Lab says that code compares the values with the legal limits before the model starts. The one of Hladina Lab says that code checks each step of the model before the next one.
> 4. The model calls for one certificate may cost $0.60 in all. The platform takes a cost limit at the start of a session, and reports the cost at the end.

**5.** Both labs' manifests name the hosted runtime. Which of them should the adapter accept? *Choose one.*

- **A.** Both of the manifests
- **B.** Potok's, but not Hladina's
- **C.** Neither of the manifests
- **D.** Hladina's, but not Potok's

**6.** How should Vodomil make sure that a signature can wake the work? *Choose one.*

- **A.** Copy the whole conversation to the task, and play it back
- **B.** Keep the draft on the task, and give a new session what it needs
- **C.** Keep the session's number on the task, and send the signature there
- **D.** Send each waiting session a short message once a week

**7.** A certificate has used two sessions so far. The first one cost $0.38. A chemist sent the draft back, and the second one cost $0.09. The adapter now starts a third session. Which cost limit should it set? *Choose one.*

- **A.** $0.60
- **B.** $0.20
- **C.** $0.22
- **D.** $0.13

#### Case 3: Lost bags on the ferry

> Latarnia Works in Elblag sells a worker to companies that insure ferry passengers. For each claim, the worker does three things. It reads the letters, it judges the damage from photos of the bag, and it writes the answer. Each of them gets only the files that it needs, and puts its result in the claim's record. The next one works from that record, not from old messages. Some claims come with a letter from a doctor.
>
> The worker runs in Latarnia's own program, and every model call goes through its model port. A claim can go on for weeks.
>
> **Constraints**
>
> 1. Bryza, an insurer, lets medical text go to one provider only: Kite. All its other data may go to Kite, Lark or Merle.
> 2. A model may do a piece of work only after it has passed the test cases for it. There are cases for the three things above, and for nothing else.
> 3. A claim must be answered within two days. A nurse at Bryza can read a doctor's letter by hand, for a fee of 40 euros that Latarnia pays.
> 4. Every month, Bryza's auditor reads the port's log of all requests that went to a model.

**8.** A claim at Bryza has a doctor's letter and four photos of a broken bag. The catalogue shows:

```text
model      provider   has passed                 cost per claim
Kite-L     Kite       letters, photos, answer    $0.11
Kite-S     Kite       letters, answer            $0.02
Lark-M     Lark       letters, photos, answer    $0.04
Merle-S    Merle      letters                    $0.01
```

Which model should judge the damage? *Choose one.*

- **A.** Merle-S
- **B.** Lark-M
- **C.** Kite-L
- **D.** Kite-S

**9.** On Tuesday at 9:00, a claim with a doctor's letter comes in at Bryza. Kite has been down since 8:00, and says that it will be back by the evening. What should happen to the letter? *Choose one.*

- **A.** It goes to Lark, after code has taken the name out
- **B.** It goes to Lark, and the auditor gets a note about it
- **C.** The nurse at Bryza reads it, and types in the facts
- **D.** It waits for Kite, and the claim shows the reason

**10.** The runtime sends all messages of a claim with each request, also those from work that is finished. Long claims no longer fit. The runtime's package has a helper that shortens older messages with a model. It can call Kite with its own settings, or use any client that it is given. What should Latarnia do? *Choose one.*

- **A.** Turn the helper off, and send the messages in full
- **B.** Give the helper the model port as its client
- **C.** Turn the helper off, and leave out the finished work
- **D.** Let the helper call Kite with its own settings

#### Single questions

**11.** A startup in Celje has a worker for tyre shops. A caller names a car, and the worker looks up the tyre and says the price. A run takes four seconds, and it never waits for a person. The phone service holds the line for 20 seconds, and it reads the price from the reply to its one request. The team now writes its first runtime port. What should `start` give back? *Choose one.*

- **A.** The finished result, when the run is over
- **B.** A handle at once, and the result to whoever asks
- **C.** A handle at once, and the result as an event
- **D.** The model's first words, and then all the others

**12.** A startup in Jelgava has a worker that prints labels for beer barrels. Its runtime can't hold a run asleep, and its adapter says so. A fresh run costs $0.06 and needs 20 seconds to load. The printer answers three to eight seconds after a job. The job's number is on the task, and the printer keeps a list of finished jobs. How should a run wait for the printer? *Choose one.*

- **A.** It stays open until the printer has answered
- **B.** It ends, and a timer starts a fresh run in a minute
- **C.** It doesn't wait, and marks the label as printed
- **D.** It ends, and the answer starts a fresh run

**13.** A startup in Gyor has a worker that hires cranes for builders. A run has reserved a crane, and sleeps until the site manager approves the price. The crane firm charges for a reservation from 18:00 on, unless somebody gives it back. In this port, `cancel` ends a run at once. At 15:00, the builder writes that the job is off. What should intake do with this mail? *Choose one.*

- **A.** Let the run sleep, as the price will not be approved
- **B.** Cancel the run, with the builder's mail as the reason
- **C.** Wake the run with it, so that the crane is given back
- **D.** Open a new task for it, and let the first run sleep on

**14.** A startup in Miskolc has put its runtime behind an adapter. A task may cost $0.25, and the adapter stops a run at that point. The team compares its own trace with the runtime's bill:

```text
run   woken   turns in trace   turns on bill   cost in trace   cost on bill
71    no      6                6               $0.12           $0.12
72    yes     9                14              $0.18           $0.28
73    no      5                5               $0.10           $0.10
74    yes     7                12              $0.14           $0.24
```

What should the team do first? *Choose one.*

- **A.** Allow a larger gap between trace and bill
- **B.** Set the limit of a task to $0.15 for safety
- **C.** Make the adapter report every turn of a woken run
- **D.** Take the cost of each run from the bill at night

**15.** A startup in Presov sells a worker that buys timber for joiners. Its adapter has 230 lines, in four parts:

```text
1  turns the runtime's events into the shared trace
2  tries the runtime's "open session" call again, up to three times
3  sends every purchase above 900 euros to the owner
4  writes the runtime's session number on the task
```

Which parts should move out of the adapter's folder? *Choose one.*

- **A.** Parts 3 and 4
- **B.** Parts 2 and 3
- **C.** Part 3, and no other
- **D.** None of them

**16.** A startup in Linz has a worker for a shop that rents out skis. Task 40 is asleep until Friday, when the maker names a price for 30 pairs. On Wednesday, the same customer writes: "Please also get me five helmets for tomorrow." The helmets come from another supplier. What should intake do with the mail? *Choose one.*

- **A.** Open a new task for the helmets
- **B.** Wake task 40 with it, as a new event
- **C.** Stop task 40, and open one for both
- **D.** Keep it on task 40 until Friday

**17.** A startup in Sopron has a worker that sells old wine presses for farmers. An offer can wait four days for the farmer's approval. After the approval, the worker needs only the offer and the price, which are on the task. The buyers' bank wants code to look at the work between any two calls to the model. Three adapters pass all tests:

```text
adapter    waits for days by         code between model calls   cost a month
Saved      keeping the run asleep    yes                       $45
Fresh      a new run for each wake   yes                       $12
Hosted     keeping the session       no                        $9
```

Which adapter should the manifest name? *Choose one.*

- **A.** None of the three
- **B.** The Hosted one
- **C.** The Saved one
- **D.** The Fresh one

**18.** A startup in Olsztyn has a worker for four notaries. On Monday at 10:00, its runtime goes down, and the maker promises a repair by Tuesday noon. Fourteen tasks are asleep. Each task names its client, its papers and what it waits for. Two of them must go to the court on Monday by 16:00. The other twelve have time until Friday. What should the startup do? *Choose one.*

- **A.** Wait until the runtime works again on Tuesday
- **B.** Start the two again from the clients' first mails
- **C.** Write a second adapter, and wake all 14 there
- **D.** Have a clerk finish the two from the record

**19.** A startup in Ventspils has a worker that takes containers through customs. The customs office sends no messages. It puts its decisions on a web page, at 10:00 and at 14:00 on working days. Each look at the page costs one wake, about $0.05. A run has handed in its papers at 11:30 and has nothing else to do. What should it wait for? *Choose one.*

- **A.** 10:05 tomorrow, when it looks at the page
- **B.** Five minutes from now, and then again
- **C.** 14:05 today, when it looks at the page
- **D.** A message from the customs office

**20.** A startup in Kielce has a worker that plans repairs for a bus company. At 8:00, the runtime loses contact with run 5. At 8:20, run 6 starts from the record for the same task. At 8:40, run 5 is back and wants to go on:

```text
run 5    last saw revision 4    has drawn up a plan for bus 12
run 6    has written revision 6    has told the driver of bus 12
```

What should happen? *Choose one.*

- **A.** Stop run 6, and let run 5 go on
- **B.** Let both go on, and keep the better plan
- **C.** Stop run 5, and let run 6 go on
- **D.** Stop both, and start a run 7 from the record

**21.** A startup in Kosice has a worker that collects signatures for a housing office. About 400 tasks are asleep at any time. Tenants who haven't signed after two days get a reminder. It is always the same sentence, with the name and the date from the task. Each wake costs $0.05. How should the reminder be made? *Choose one.*

- **A.** The run stays awake for two days, and then sends it
- **B.** A second worker reads all open tasks once a day
- **C.** A timer wakes the run, and the model writes it
- **D.** Code sends it from the task, and the run sleeps on

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** The two hours count from the first warm reading, so the owner must be called at 22:50 (constraint 1). An answer or that time are the only two things that give the run something to do. (A) wakes a fresh run every ten minutes, at $0.04 each, and most of them find nothing to do. (B) is right when the two hours count from the question. They count from the first warm reading. (D) fits a decision that can wait for the night to end. This one can't wait longer than two hours. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [Key concepts](#key-concepts)

**2. D.** The wait is on the task, so the restart lost nothing. The next run is due when the answer comes, or when the two hours are over. Until then a run would cost $0.04 and find no work. (A) is the right move once something has come that the run can act on. Nothing has come yet. (B) is right when the record doesn't show that the question went out. It shows 21:04. (C) is right when two hours have passed since the first reading (constraint 1). Only 30 minutes have passed. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [The rails](#the-rails)

**3. C.** Version 9 has been live since noon (constraint 3), so the task was opened on it, and it sent the question. There, a "2" means that the room is cooled harder. (A) is right for a task that was opened before noon, because a run wakes on the version that started it. This one began at 12:10. (B) is right when the answer fits none of the choices. A "2" does, version 9 has asked already, and the room is warm. (D) is right when nobody can tell which choices were shown. The time of the question shows it. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [PCSF-P Exam Guide: Panaversity Certified Startup Founders Professional: Domain 1. Bricks, Contracts and the Runtime Seam (14%, 10 questions)](../docs/pcsf-p-exam-guide.md#domain-1-bricks-contracts-and-the-runtime-seam-14-10-questions)

**4. A.** Each run that is still in memory saves the $0.04 of a fresh start. If a restart takes it away, a fresh run starts from the task, as it does today. So nothing is ever lost. (B) is right when the memory is the only place that knows the wait. Here each wait is on its task, and a restart only costs what every wake costs now. (C) makes the memory the only copy. The host restarts the program several times a week (constraint 2), and those waits would be gone. (D) is right when a run in memory costs money for each hour. It is free here, so a slow answer can save the $0.04 too. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [The rails](#the-rails)

**5. B.** Potok's check comes before the session, where Vodomil's code can act. Hladina's check lies between two model calls, and there the platform holds the loop (constraint 3). (A) is right when both checks lie outside the session. Hladina's lies inside. (C) seems strict and safe, because both contracts ask for a check in code. But only the place of the check matters. (D) turns the two contracts round. A check on each step is the one that this runtime can't give. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [The brick: the runtime adapter](#the-brick-the-runtime-adapter)

**6. B.** A certificate can wait three weeks, and the session is gone after ten days (constraints 1 and 2). The last step needs only the draft, the name and the date. (A) is right when the next step depends on what was said before. Here it needs a finished draft and a signature. (C) is the simplest way when every signature comes within ten days. In the holidays, that session no longer exists. (D) keeps the only copy of the draft inside the runtime. One message that fails, and the draft is gone. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [The rails](#the-rails)

**7. D.** The $0.60 is for the whole certificate, and $0.38 + $0.09 = $0.47 is spent. That leaves $0.13 (constraint 4). (A) is right when each session has its own budget. Then a certificate that is sent back often has no limit at all. (B) gives each of three sessions an equal share, but the first one has already used more than that. (C) forgets the second session: 0.60 - 0.38. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [The rails](#the-rails)

**8. B.** The photos hold no medical text, so all three providers are allowed (constraint 1). Two models have passed for photos, and Lark-M costs less. (A) has the lowest price of all, and it has passed for letters only. (C) is right for work that reads the doctor's letter as well. The photos are judged without it. (D) has a safe provider and a low price, but it hasn't passed the cases for photos (constraint 2). *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.6 The Model Port). Read:* [The second brick: the model port](#the-second-brick-the-model-port)

**9. D.** The answer is due on Thursday, and Kite will be back on Tuesday evening. So waiting costs nothing, and the letter stays where the policy allows it. (A) is still medical text, with or without a name (constraint 1). (B) tells the auditor about a breach, but it doesn't undo it. (C) is right when Kite stays away until the claim is nearly due. Today it would cost 40 euros for no gain (constraint 3). *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.6 The Model Port). Read:* [The rails](#the-rails)

**10. C.** Each piece of work starts from the claim's record and its files, so nothing in the messages of finished work is needed. Without them the request fits, and no model has to shorten anything. (A) is right when every claim fits into one request. The long ones no longer do. (B) is right when the next piece of work needs what was said before. Here nobody would use the short text, and no model may write it: there are no test cases for shortening (constraint 2). (D) reaches an allowed provider. But the port never sees those calls, so they are missing in the auditor's log (constraint 4). *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.6 The Model Port). Read:* [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/)

**11. A.** The caller needs the price in the reply to one request, and four seconds fit easily into 20. No run here ever sleeps, so nobody needs a handle. (B) needs a phone service that asks again, and this one sends a single request. (C) is the usual shape for runs that sleep or last for minutes. The phone service would get a handle and no price. (D) suits a person who reads along. The phone service needs one checked price. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [Your design call: the port's shape](#your-design-call-the-ports-shape)

**12. A.** Eight seconds are shorter than one fresh start. If the program stops in that time, the job's number and the printer's list still show what happened. (B) pays $0.06 for another fresh run, and it adds a minute to an answer that is there after eight seconds. (C) is fast, but it writes down something that nobody has seen yet. (D) is the honest way for waits of hours or days. Here each label would cost another $0.06 and 20 seconds. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [Your design call: the port's shape](#your-design-call-the-ports-shape)

**13. C.** The run still has work to do: the reservation must be given back before 18:00. A run that is ended at once can't do that. (A) saves a wake, and the firm starts to charge at 18:00. (B) is the right call when a run has left nothing behind. This one has a crane in its name. (D) splits one job in two, and the first run could still be woken by a late approval. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [Key concepts](#key-concepts)

**14. C.** Only the runs that were woken have a gap, five turns each. So the adapter loses the turns on one side of a wake, and run 72 went past its limit unseen. (A) is right for small gaps from rounding, spread over all runs. Here two runs are exact and two are far off. (B) would have stopped run 72 in time. But it would also stop a run without a gap at $0.15, although a task may cost $0.25. The turns would still be missing in the trace. (D) gives the right sum, but hours too late to stop a run. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**15. C.** Part 3 is a rule of the joiner's business, and a second adapter wouldn't have it. The other three only translate between this runtime and the worker. (A) looks right, because the task is shared. But only this folder knows what a session number of this runtime is. (B) is right when the second part repeats a tool that acts, such as a purchase. It only repeats the opening of a session of this runtime. (D) would be right if size were the only sign. 230 lines are fine, and still one part decides something. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/)

**16. A.** The helmets have their own supplier and their own date. Nothing in task 40 changes, and it can't move before Friday. (B) is right for a mail that changes what the sleeping task is about. This one asks for something else. (C) throws away a wait that is still good, and ties the helmets to the maker's price. (D) keeps everything for one customer together, but the helmets are needed on Thursday. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [The work, in order](#the-work-in-order)

**17. D.** All that the next step needs is on the task, so a new run for each wake is enough. Fresh also lets code act between the model's calls, for $12. (A) is right when each adapter misses something that the job needs. Fresh misses nothing. (B) has the lowest price, but the bank's check has no place in it. (C) is right when the next step must go on inside the same run. Here it would cost $33 more for something that nobody uses. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [Worker Bricks: One Ambient AI Worker, Any Runtime: What the bricks guarantee, and what you measure](../docs/worker-bricks.md#what-the-bricks-guarantee-and-what-you-measure)

**18. D.** The record says all that is needed, so a person can take over the two tasks that can't wait. The other twelve lose nothing by Tuesday noon. (A) is right for the twelve that have time until Friday. For the other two, it comes a day too late. (B) does work again that the tasks already hold, and there is no runtime to do it. (C) is worth having one day, but a new adapter has to pass its tests first, and 16:00 is six hours away. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [Key concepts](#key-concepts)

**19. C.** The page can change only at 14:00 and at 10:00. So the first look that can show anything new is just after 14:00. (A) skips the look at 14:05, and the container may stand for a day without need. (B) finds the decision soon after it comes, but some 30 looks before 14:00 can't find anything. (D) costs nothing and is the best way when the other side tells you. This office never does. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [The brick: the runtime adapter](#the-brick-the-runtime-adapter)

**20. C.** The task has moved on to revision 6, and the driver has been told. Run 5 still works from revision 4, so its plan is out of date. (A) is right when the new run hasn't written or sent anything yet. Then the old run's work is still good. (B) has two runs acting on one task, and the driver could get two plans. (D) starts from the record once more, but run 6 has just done that and is up to date. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [Step 7, Key concepts](../step-07-records-outside-the-runtime/README.md#key-concepts)

**21. D.** The sentence never changes, and its two facts are on the task. So nothing has to be thought about, and no run is needed. (A) pays for two days of waiting to send one line. (B) spends a model's time each day on a question that a date can answer. (C) is right when the text depends on what has happened since. Here, up to 400 wakes would cost up to $20 and give the same sentence. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake). Read:* [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)

</details>

## Submission checklist

- [ ] The port in `src/contracts/runtime-port.ts`, with schemas, capabilities and tests
- [ ] Your current runtime as the first adapter in `src/runtime/<name>/`, with its size in lines in `NOTES.md`
- [ ] Every run started, put to sleep and woken through `adapterFor(manifest)`, every wake through intake, and each sleeping run's wake condition on its task
- [ ] The architecture check fails CI on any runtime import outside `src/runtime/`, and on any model call outside `src/models/`
- [ ] `src/models/` as the only code that calls a model, applying policy, then capability, then cost, with both companies' model policies as data and the zero-bytes proof in `NOTES.md`
- [ ] The reference day and quiet days through the port compared with the baseline in `NOTES.md`, and the 08:15 kill and 08:30 wake drills recorded
- [ ] **Tenant isolation:** the trusted context reaches the runtime only through the port, and the cross-tenant suite runs through the port and passes on `bricks-step-12`
- [ ] **Evals:** the `adapter-conformance` and `model-port` suites pass (the model port's safety cases on every run), and every earlier suite runs through the port within your tolerance of the baseline (safety suites at 100 percent)
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-12-done` and pushed

## References

- Book: [Chapter 22, Agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/), [Chapter 23, Hosted Agents](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/), [Chapter 33, Building a Durable AI Worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/)
- [Worker Bricks: the runtime and model ports](../docs/worker-bricks.md#the-contracts)
- Book: [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)

---

[← Step 11: Evaluate the Evaluator](../step-11-evaluate-the-evaluator/) · [Roadmap](../README.md#roadmap) · [Step 13: A Second Runtime →](../step-13-a-second-runtime/)
