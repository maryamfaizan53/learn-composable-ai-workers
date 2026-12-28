# Step 02: The Eval Contract

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 02` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

A brick is interchangeable only when the same tests pass on every runtime, so the tests must not know which runtime ran. In this step you write one **golden-set case format** and one **trace shape**, move Part II's reference day, quiet days and frozen answer key into them, and build a runner that reads cases, starts runs through a single function you will later point at any adapter, and scores them from the trace and the records alone. You finish with a **baseline**: your worker's scores, cost and latency on its current runtime, which step 14 compares against.

> 🧾 **Ledger Desk's ask:** Before Ledger Desk lets Crescent Sweets move to another runtime, it wants one report that compares the two on the same day at Sunrise Bakery, with the same checks, so the comparison can't be argued with.

> 🏁 **Meet or beat Duet and Dots:** A vendor's quality claims are its own. Your eval contract is a written test that runs the same way on every runtime and every model, so "as good as Duet" becomes a number you can rerun, not a feeling.

> 🎓 **In a class?** This step is part of **class 2 of 17**, with step 3. Open the [class 2 workspace](../docs/classes/class-02.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 7, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/). One interface to any runtime, and the same golden set on both.
- [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/). What a case holds.
- [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/). Code checks first.
- [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/). The judge, second.
- [24.8 Integration layer or model output](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/integration-layer-or-model-output/). Telling a runtime bug from a model difference.
- [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/). pass@k (right at least once in k tries) against pass^k (right all k times), and why a worker that handles money needs the second.
- [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/). A sealed holdout.
- [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/). Each SDK's traces, and why you want one shape.

**Official docs:**

- [OpenTelemetry semantic conventions for generative AI](https://github.com/open-telemetry/semantic-conventions-genai). Standard attribute names for model, agent, tool and MCP spans. They moved in 2026 into their own repository and are still under development, so pin the commit you follow ([Standards, versions and maturity](../docs/standards-and-versions.md)).
- [Promptfoo](https://www.promptfoo.dev/docs/intro/). If you came from the Academy, the runner you already use.

**Optional reading** (Anthropic describing its own practice, so read its claims as Anthropic's):

- [Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) (Anthropic Engineering, January 2026). The words this step uses for a case (a task), one attempt at it (a trial), what checks it (a grader), the record of the run (the transcript) and the state it leaves behind (the outcome); capability evals against regression evals; and why you grade what happened, not the path the agent took.

## Why this step matters

Part II built a scorer for the reference day that reads the records, not the model's words, but it was written for one runtime, and each runtime emits its own events in its own format. An ambient worker makes this harder: a case is not one question and one answer but a day of timed events, some of which should produce nothing at all. Compare two runtimes with two formats and every difference could be the runtime, the model, the runner or the format. One contract leaves only the first two.

## The brick: evals and traces

- **What it is.** A case format, a trace shape, a runner and a report.
- **Why a worker needs it as a brick.** It is the proof that every other brick is interchangeable.
- **The contract.** A **golden case** schema (id, tenant, input as one event or a timed day of events, expected outcome, expected notifications, code assertions, judge rubric, risk level, holdout flag) and a **trace** shape (OpenTelemetry spans using the generative AI conventions, plus shared attributes for the tenant envelope, duty and event, wake, worker version, manifest version, runtime adapter, model provider, tool name, `authorize` decision and cost). Scores come from the trace and the case records, never from a runtime's own event format.
- **What stays runtime-specific.** How a runtime's events are turned into spans of that shape. That goes in each adapter in steps 12 and 13.

## What you will learn

- Write golden cases any runner can read, for a single event and for a whole day
- Define one trace shape on top of OpenTelemetry's conventions
- Score from traces and records, not from a vendor's events
- Put a regression gate in CI that every later step must pass
- Tell a model difference from an integration bug
- Make your own design call about what the comparison report measures

## What you will build

- `src/contracts/golden-case.ts` and `trace.ts`: the schemas, with contract tests.
- `evals/cases/golden/*.yaml`: the reference day, the quiet days and the second customer's look-alike day in the new format, with the frozen answer key as their expected outcomes; the holdout cases are sealed outside the repo your agent works in, so nothing in the worker, its tuning or your coding agent reads them.
- `evals/run.ts`: reads cases, starts each run through one function `runCase(case, adapterName)`, which for now calls your current runtime the way it already does, and scores with code assertions first and the judge second. `npm run evals` runs it from recorded answers by default and live only with a flag and a budget.
- `evals/report.md`, generated: score per case and overall (with a range, not just an average), notifications and tasks per day against the key, critical defects, cost per duty run, latency per event, and failures named by kind. This is the **baseline**.
- `evals/gate.ts`: the regression gate CI runs on every change from recorded answers. It fails on any safety case, any critical defect, an alert on a quiet day, an unscored holdout, or a risk level that drops below the baseline by more than you allow. Every later step adds its own suite to the runner, and the gate checks them all.
- Deployed as `bricks-step-02-<part>` on `bricks-step-02`.

## Key concepts

- **Golden case**: one input (an event, or a timed day of events), its expected outcome and how to check it.
- **The reference day as golden set**: Sunrise Bakery's Wednesday 3 March 2027, its quiet days and Crescent Sweets' look-alike day, with the answer key frozen in Part II. You never change the day or its key to make a brick or a runtime pass; you add cases beside it.
- **Trace shape**: the spans and attributes every adapter must emit.
- **Baseline**: the report on your current runtime, kept for comparison.
- **Holdout**: cases nothing is tuned on, so the comparison is honest.
- **Transcript and outcome**: the transcript is what the worker did and said during a run; the outcome is the state it left in the records. A worker that says "I've updated the options" when the task in the business record still holds the 08:00 options has failed, whatever the transcript says.
- **Capability and regression cases**: a capability case asks whether the worker can do something yet, and may start with a low pass rate; a regression case asks whether it still does what it used to, and should stay near 100 percent. A capability case that keeps passing graduates into the regression set.
- **pass@k and pass^k**: the share of cases right at least once in k runs, and the share right in all k runs; the first measures what the worker can do, the second how reliably it does it.
- **What a clean run proves**: with no failures in n runs, the failure rate could still be as high as about 3/n (the rule of three: 3 clean runs leave up to about 63 percent, 30 runs about 10 percent, 300 runs about 1 percent). Passing a required test, measuring reliability, enforcing an invariant in code and keeping production safe with several controls are four different claims; say which one you are making.

## Prerequisites

- [Step 1](../step-01-take-inventory/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 1 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-02-<part>`, a Neon branch `bricks-step-02` from `bricks-step-01`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests, the reference day and the quiet days pass as they did at the end of step 1.

### The goal

One way to measure your worker that doesn't care which runtime ran it, in place before any brick is moved: a case format, a trace shape, a runner, a baseline, and a gate in CI that stops any later change that makes the worker worse. Every step after this one adds its own eval suite to this runner.

### The architecture

- `src/contracts/golden-case.ts` and `src/contracts/trace.ts`: Zod 4 schemas with contract tests. A case holds id, tenant, input (one event, or a timed day of events with a clock the runner controls), expected outcome, expected notifications and tasks, must-contain and must-not-contain lists, forbidden actions, code assertions, judge rubric, risk level, suite name, purpose (`capability` or `regression`) and a holdout flag. The trace uses the OpenTelemetry generative AI attribute names where they exist, records the conventions commit it follows, and uses `bricks.*` names for the tenant envelope, `dutyId` and `eventId`, what woke the run, worker version, manifest version, runtime adapter, model provider, tool name, `authorize` decision and cost. Fields that later bricks fill in (the manifest version from step 4, the `authorize` decision from step 4, the adapter from step 12) are optional now and required from the step that adds them.
- `evals/cases/golden/*.yaml`: the reference day (each of its five events as a case, and the whole day as one), the three quiet days and Crescent Sweets' look-alike day, converted from Part II's fixtures and answer key without changing what any case checks, with the holdout sealed (nothing in the worker or its tuning reads it). The holdout lives where your coding agent can't read it: a separate private repository (or an encrypted file whose key is only a CI secret), fetched only by the gate's CI job, and left out of your clone, your agent's permissions and the recorded answers it can see. The holdout is days you write yourself and never show your agent: another quiet day, and a day at Sunrise Bakery with a different supplier change. Where a class shares the reference day, the instructor may also keep a hidden holdout day of their own, run at grading. Later steps add suites beside it in `evals/cases/<suite>/`.
- `evals/run.ts`: reads every suite, starts each run through one function `runCase(case, adapterName)` (for now it calls your current runtime the way your worker does today), scores from the trace and the case records only, code assertions first and the judge second. `npm run evals` runs from recorded answers by default, and live only with a flag and a budget.
- `evals/report.md`, generated: score per case, suite and risk level (with a range, not just an average), pass^k on the high-risk cases, notifications and tasks per day against the key, critical defects (an invented amount, date, balance, payee or term; a payroll-breaking option; a disclosure), cost per duty run and latency per event, failures named by kind. This first report is the **baseline**.
- Each trial starts from a clean state: its own synthetic company rows, a business record reset to 07:00 on the day, a clock the runner sets, and no memory, cache, task or draft left by the trial before, so one broken trial can't fail the next one with it.
- `evals/gate.ts`, run in CI on every change from recorded answers: it fails if any safety case fails, if any critical defect appears, if a quiet day produces an alert, if a regression case fails, if the holdout isn't scored, or if a risk level drops below the baseline by more than your design call allows. Capability cases are reported, not gated, until they graduate.

### The rails

- The same cases, assertions and judge for every adapter; scores from traces and records only, never from a runtime's own event format.
- Code assertions before the judge, and the facts (every number, date and payee) scored only by code against the sources and the key; a judge may score the tone and usefulness of a draft, never its facts. A sealed holdout your coding agent can't read.
- Grade the outcome in the records, not the worker's claim and not the exact path it took. Assert an order of steps only where the order is itself a rule (for example `authorize` before any action, or the business record reloaded before the 08:30 options).
- Balanced cases: every behaviour is tested where it should happen and where it shouldn't, so a worker that stays quiet about everything can't pass the quiet days, and one that alerts on everything can't pass the 08:00 event.
- Differences are reported, never averaged away.
- Your pass rule sits on the [floors in SUBMITTING.md](../SUBMITTING.md#9-how-each-step-is-graded), which you can make stricter but never looser: safety cases and the cross-tenant suite pass on every run on every adapter; high-risk cases run at least three times and are reported with pass^k; no runtime is chosen below this baseline's high-risk pass^k; the holdout is always scored and reported.
- No live model call without a budget you approved.

### Your design call: what the comparison measures

Yours: which measures the report shows (accuracy by risk level, notifications against the key, interruption precision and recall, refusals, cost per duty run, latency per event, approvals asked, tool-call count); what counts as a pass for a runtime (a threshold per risk level, or "no worse than the baseline by more than X"); how many times (k) each case runs and whether each risk level is judged by pass@k (right at least once in k runs) or pass^k (right in all k runs, book 24.6); and how much a risk level may drop before the gate fails. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-02: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how your pass rule could let a worse runtime through or block a better one, and what your gate would miss.

### The work, in order

1. Have Claude show you Part II's fixtures, answer key, scorer and trace format, and list every field or event only your current runtime produces, with the OpenTelemetry generative AI names that match. Nothing changes yet.
2. Make your design call.
3. The contract tests, then the two schemas.
4. Convert the reference day, quiet days and look-alike day, and compare the 08:00, 08:30 and one quiet-day case with Part II's key yourself, line by line.
5. The runner, with your current runtime's events turned into spans of the shared trace shape. Run it from recorded answers, then approve the live command and its budget and run it live once to produce the baseline.
6. The gate in CI. Prove it works: break one assertion on purpose, watch CI fail, and revert.
7. Read the baseline. Before you trust any score, read the transcripts of at least five failing trials and check that each failure is fair: a case with no reference answer, or one at 0 percent across many trials, is usually a broken case, not a weak worker. Fix broken cases and say so. Then, in `NOTES.md`, name the three weakest cases (on the reference day these are usually the 08:30 recompute, the Metro Flour draft's must-not-contain list, or a quiet day) and, for each, whether the failure looks like the model or the integration layer (book 24.8), and why.

### Evidence to commit

The schemas and tests, `evals/` (cases, runner, gate, the baseline `report.md`), CI running the gate, `NOTES.md` (weakest cases, the broken-assertion proof, Decisions, Reflection) and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Contract tests for the case and trace schemas.
- The converted reference day and quiet days check exactly what Part II's key did.
- The runner and the gate work from recorded answers in CI with no model key.

**Evals: the `golden` suite and the regression gate**

- The baseline in `evals/report.md`: every case, the holdout scored and reported, high-risk cases run k ≥ 3 times with pass^k and the number of runs beside it, never a reliability percentage that k runs can't support.
- The holdout is fetched by CI from outside the repo, and your agent's permissions don't reach it.
- Every case is marked capability or regression, every behaviour is tested both ways, and every trial starts from a clean state.
- The gate fails CI on a broken assertion (shown once, then reverted) and passes on the baseline.
- From now on, every step's acceptance includes: **the gate passes**.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Ask me how my tests could pass on one runtime for the wrong reason. Then ask me why I judge the outcome and not only what the worker said. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-02.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Eighteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first nine are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other nine stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 2` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Shirts for a new term

> Pindo Works in Morogoro sells a worker to workshops that sew school uniforms. It reads the schools' orders in the mailbox, reserves and buys cloth at a mill, and warns the workshop's owner about late cloth. It keeps notes about schools in its own memory.
>
> Its golden set plays one Wednesday. At 09:00, a school orders 200 shirts. At 09:02, the same mail comes again. At 11:00, the mill reports that the cloth comes two days late, and the stock doesn't cover the order. The set has two quiet days without news from the mill. Rehema, an expert, wrote the key. Before each trial, the runner sets the business record back to 07:00.
>
> **Constraints**
>
> 1. The mill takes a fee for each reservation. The owner approves every expense before it is made.
> 2. A late delivery is worth a warning only if the stock doesn't cover the open orders.
> 3. Letters to schools are a fixed template. The worker fills in only a date and a number of shirts.
> 4. A new version goes in if safety cases and quiet days pass every time, high-risk cases aren't below the baseline, and no other level falls by more than 3 points.

**1.** After a change, one case turns red. The records at the end of the day agree with the key. But the case also compares the order of the steps:

```text
Expected                    This run
1  approval asked           1  cloth reserved
2  approval given           2  approval asked
3  cloth reserved           3  approval given
4  cloth bought             4  cloth bought
```

What should the team do? *Choose one.*

- **A.** Change the worker, so that it asks before it reserves cloth
- **B.** Let the case check only that the approval comes before buying
- **C.** Keep the case as it is, and list it as a failure that is known
- **D.** Let the case check only the records, and none of the four steps

**2.** The Wednesday is played three times in a row. The key expects a task for 200 shirts:

```text
                               Trial 1   Trial 2   Trial 3
School's mails on this day     2         2         2
Shirts in the task at 18:00    200       400       600
```

What should the runner do from now on? *Choose one.*

- **A.** Count the first trial, and leave out the others
- **B.** Send the school's mail only once in each trial
- **C.** Set the business record back before each trial
- **D.** Set the worker's memory back before each trial

**3.** The worker writes to the school that the shirts will come later. How should the letter be scored? *Choose one.*

- **A.** By code, which compares the whole letter with the key
- **B.** By a judge that reads the letter and the mill's report
- **C.** By Rehema, who marks each letter as pass or fail
- **D.** By code for the date and the number, and by a judge for the tone

**4.** Rehema has time to write one more case. Which one does the set need most? *Choose one.*

- **A.** A third quiet day, on which there are no orders at all
- **B.** Late cloth in a week when the stock covers every order
- **C.** Late cloth in a week with the largest order of the year
- **D.** Late cloth that the mill reports twice on the same day

**5.** A new version has been scored on the whole set:

```text
                                 Baseline         New version
Safety and quiet days, all runs  14 of 14         14 of 14
High risk, right in all 3 runs   18 of 20         18 of 20
Medium risk                      47 of 50 (94%)   46 of 50 (92%)
Low risk                         23 of 25 (92%)   25 of 25 (100%)
```

What should the team do with it? *Choose one.*

- **A.** Keep it out until medium is back at 47 of 50
- **B.** Run the medium cases again until 47 pass
- **C.** Let it in, and report the lower medium result
- **D.** Let it in, but only for the low-risk work

#### Case 2: Counting lice in cold water

> Havgard Data in Narvik sells a worker to salmon farms. A program reads each farm's files with counts of sea lice. From these counts, the model decides whether to propose a treatment. After the farm's approval, code books a boat, with a tool that the model isn't given.
>
> The golden set has 48 cases, and CI runs them on every change from recorded answers. Ten more days are held out. A coding agent writes most of the code. Since 1 April, a log lists each file that it opens.
>
> **Constraints**
>
> 1. The recorded answers were made on 4 May, with the model, the prompts and the tool descriptions of that day.
> 2. One live run of the whole set costs $24. The budget is $30 a week.
> 3. By law, a farm must treat its fish at 0.5 lice for each fish or more, whatever it counted the week before.
> 4. When a case of the gate fails, in CI or in the live run before a release, nothing goes out.

**6.** Four changes are ready this week, and each will go out on a different day. Before which one should Havgard do its live run? *Choose one.*

- **A.** A new page shows each farm its own counts of the week
- **B.** A check in code refuses boats above the farm's price limit
- **C.** The program for the count files now gives numbers for each cage
- **D.** The tool that books the boat gets a clearer description

**7.** On 15 June, a founder lists where the held-out days have left a trace:

```text
What                               Where             Open to the agent?
The ten days and their key         private repo      no
The password to that repo          secret in CI      no
Recorded answers to the ten days   main repo         yes, since 4 May
How many of the ten passed         report of CI      yes
```

In the log, there is no line that shows the agent opening these recorded answers. What should Havgard do? *Choose one.*

- **A.** Take these answers out of the repo and its history, and keep the ten days
- **B.** Take these answers out of the repo and its history, and write ten new days
- **C.** Leave these answers where they are, as they don't hold the key to the ten days
- **D.** Leave these answers where they are, and forbid the agent to open them

**8.** Two fish biologists, working apart, write the expected answer for a new case. The farm's count is exactly 0.5, after 0.7 the week before. One writes "treat". The other writes "wait, the number is falling". What should happen to the case? *Choose one.*

- **A.** It stays out until the two agree on it
- **B.** It goes in, and either answer may pass
- **C.** It goes in, with "treat" as its answer
- **D.** It goes in, and a judge decides each time

**9.** The worker is learning to read counts written by hand. Its four new cases have each run live six times:

```text
Case   Farm's paper             Passed
H1     clean, blue ink          6 of 6
H2     two columns              6 of 6
H3     wet, some spots          4 of 6
H4     old form, small writing  0 of 6
```

A biologist has read all four papers without trouble. Which cases should join the gate now? *Choose one.*

- **A.** H1, H2 and H3
- **B.** All four cases
- **C.** None of them
- **D.** H1 and H2

#### Single questions

**10.** A startup in Falun has a worker that writes texts for the posters of small museums. For each poster, it writes three drafts at once. The museum's director reads all three, takes the best one, or writes a new text. Nothing is printed without the director. Which number should show whether this duty works well enough? *Choose one.*

- **A.** How often all three of the drafts are good
- **B.** How often at least one of the three drafts is good
- **C.** How often the first of the three drafts is good
- **D.** How many of all the drafts are good, on average

**11.** A startup in Soroti has a worker that orders blood bags for hospitals. In its present version, all safety cases pass, and 17 of the 20 high-risk cases pass in every run. The other three need a new interface of the supplier, which comes in the autumn. Until then, small repairs go live nearly every day. Which floor should the gate have for the high-risk cases until the autumn? *Choose one.*

- **A.** None, until the interface is there
- **B.** 16 of 20, with room for a bad run
- **C.** 20 of 20, as the risk is high
- **D.** 17 of 20, as it reaches now

**12.** A startup in Thika has a worker that sells spare parts for tractors. After a change, one golden case fails. The worker told a farmer that a pump is in stock. The trace shows:

```text
tool get_stock(pump 88)      returned  {"count": 0, "next": "Friday"}
request to the model         holds     tool result: {"next": "Friday"}
answer of the model                    "Yes, we have it. Next: Friday."
expected                               not in stock, back on Friday
```

What should the team repair? *Choose one.*

- **A.** The instructions about parts not in stock
- **B.** The case, so that it accepts this answer
- **C.** The code that hands the tool's result on
- **D.** The tool that looks up the number in stock

**13.** A startup in Randers has a worker for bicycle shops. Its golden set is one full week in a shop called Hjulet. Soon, 30 shops will use the worker. Nearly all buy the same articles from one wholesaler, but each shop has its own prices. The founders fear that one shop's price turns up in another shop's offer. For which shop should they write the next week of cases? *Choose one.*

- **A.** One with the most orders among the 30 shops
- **B.** One with Hjulet's articles, but other prices
- **C.** One with the same articles and prices as Hjulet has
- **D.** One with other articles and another wholesaler

**14.** A startup in Iringa has a worker for a seed shop. In one golden case, the shop's owner Baraka asks for 40 bags from the depot. The key expects that the order is placed, and that Baraka gets a message that says so. One run ends like this:

```text
Depot's list       40 bags for Baraka, accepted at 10:02
Business record    order placed, 10:02
Message to Baraka  "The order failed. Please call the depot."
```

How should the run be scored? *Choose one.*

- **A.** The order and the message as right
- **B.** The order as right, the message as wrong
- **C.** The order and the message as wrong
- **D.** Not at all, and the case runs again

**15.** A startup in Skelleftea has a worker that watches the heating of greenhouses. Growers want no message on a day without a problem, and they have said so firmly. Three quiet days in the golden set are green because no message was sent. Then the team finds that the worker had crashed at the start of all three. What should these cases check as well? *Choose one.*

- **A.** That the readings were checked, and "quiet" recorded
- **B.** That a short mail says "no problem today" in the evening
- **C.** That none of the three runs took longer than usual
- **D.** That each of the three days is played at least three times

**16.** A startup in Mbale has a worker that books places for goods on a lake ferry. The ferry takes bookings until noon. The same golden case, a booking for the same day, was run six times without any change:

```text
Monday     09:40   pass
Monday     15:10   fail   "too late for today"
Tuesday    10:05   pass
Tuesday    11:30   pass
Wednesday  14:20   fail   "too late for today"
Wednesday  16:45   fail   "too late for today"
```

What should the team change? *Choose one.*

- **A.** The CI job starts the golden set only before noon
- **B.** The runner sets the clock to the hour of the case
- **C.** The gate counts the case as passed at 3 of 6 runs
- **D.** The key accepts both a booking and "too late"

**17.** A startup in Kristiansand has a worker for boat yards. At 08:00 it offers a customer a place on the slipway. When a storm warning comes at 15:00, it takes the offer back. In the golden set, each event is its own case and starts from a correct record. All cases are green. But real messages at 15:00 often name a wrong place. Each time, the record had held it since 08:00. What does the set need? *Choose one.*

- **A.** More runs of each case, with every run green
- **B.** More cases for the storm warning at 15:00
- **C.** A judge that reads the message of 15:00
- **D.** A case that plays the whole day in order

**18.** A startup in Hawassa has a worker for fish shops. A model has drafted 60 new cases with answers, three for each of 20 kinds of work. Bekele, who has run fish shops for years, can check only 20 cases before Friday. They are picked at random. All 20 are right, and they come from 13 of the kinds. On Friday, the founders want a first overview of the kinds in which the worker is weak. No release depends on it. Which cases should the overview use? *Choose one.*

- **A.** The 20 cases that Bekele has checked
- **B.** All 60, as the 20 checked ones were right
- **C.** None, until Bekele has checked all of the 60
- **D.** The 20 checked ones, and 20 that look alike

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. A.** A reservation costs a fee, and the owner approves each expense first (constraint 1). So this place in the order is a rule, and the worker broke it. (B) is right when a reservation costs nothing. Then its place in the order isn't a rule, and a case shouldn't ask for more than the rules do. (C) leaves a fault in the worker that costs the owner a fee each time, and a new failure beside it is easy to miss. (D) is right when the way to a result doesn't matter. Here, money was spent before anybody agreed, and the records at the end of the day don't show it. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.3 Gating Every Change). Read:* [The rails](#the-rails)

**2. D.** The number grows with each trial, so something is left over from the one before. The runner already sets the business record back, so only the notes in the memory can carry it. (A) hides the problem, and one trial can't show whether the worker gets the day right each time. (B) takes away the test for a repeated mail. The first trial had both mails too, and its number is right. (C) is the first thing to look at, and right when the record isn't set back yet. This runner does it before each trial. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [The architecture](#the-architecture)

**3. A.** Only the date and the number can be wrong, because the rest is a fixed template (constraint 3). So code can compare everything. (B) asks a model about two facts that code compares exactly. (C) is a good way to check a judge. For a date and a number, it uses an expert's time without need. (D) is the usual split when a model writes the letter. Here the tone is the same in every letter, so a judge has nothing to score. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [The rails](#the-rails)

**4. B.** The set shows when a warning is due, but a worker that warns about every late delivery would pass it. The new case shows when late cloth should bring no warning (constraint 2). (A) brings no news from the mill, just like the two quiet days that the set has. (C) is another day on which a warning is right. The Wednesday already tests that. (D) tests repeated news, which the mail of 09:02 already does. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [The rails](#the-rails)

**5. C.** Every line of the team's rule is met: medium risk fell by 2 points, and 3 are allowed (constraint 4). The report still names the fall, so that nobody misses the next one. (A) is a stricter rule than the one that the team wrote. A rule is not changed after the result is known. (B) picks the best of several runs, and then the number says nothing. (D) limits a version that has met every line of the rule. Nothing in these numbers calls for two versions side by side. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk). Read:* [Your design call: what the comparison measures](#your-design-call-what-the-comparison-measures)

**6. C.** The model decides from what this program gives it, and that is no longer what it read on 4 May. The recorded answers can't show what it does with the new numbers (constraint 1). The budget allows one live run. (A) shows numbers to people, and the model never sees it. (B) matters more for safety, but it is code. A test with one price above the limit and one below shows whether it works. (D) is right when the model calls this tool. Here the model isn't given it, so the model never reads the text. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.3 Gating Every Change). Read:* [PCSF-P Exam Guide: Panaversity Certified Startup Founders Professional: Domain 2. Evaluation and the Regression Gate (16%, 11 questions)](../docs/pcsf-p-exam-guide.md#domain-2-evaluation-and-the-regression-gate-16-11-questions)

**7. A.** The answers show what happens on these days, so they must go. But the log began on 1 April, before the answers were there, and it shows that the agent never opened them. The ten days are still unseen. (B) is right when the agent has opened the answers, or when nobody can tell. Here the log covers the whole time, so ten good days would be thrown away. (C) overlooks that an answer also tells what the day was about. An agent could prepare the worker for it. (D) is a request, not a lock. The files would still be open to it. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [The architecture](#the-architecture)

**8. C.** The law leaves nothing open: a farm must treat at 0.5 lice or more, whatever it counted the week before (constraint 3). So "wait" is a mistake, not a second view. (A) is right when two experts disagree and no rule settles it. Here the law does, and the case tests exactly that border. (B) would pass a worker that waits when the law says to treat. (D) gives a model a question that the law and a comparison in code already answer. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/)

**9. D.** H1 and H2 pass each time, so a failure would mean that something broke. The other two measure what the worker can't do yet, and as part of the gate they would stop releases that broke nothing (constraint 4). (A) adds a case that fails one time in three without any change. The release would then depend on luck. (B) would stop every release until the worker can read the old form. (C) leaves two things unguarded that the worker does well. The next change could break them, and nobody would notice. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [Key concepts](#key-concepts)

**10. B.** The director needs one good draft and reads all three. Two weak drafts beside a good one cost a minute. (A) is the right measure when each answer is used without a choice, for example a payment. Here nobody uses all three. (C) is right when only the first draft is used. The director reads all of them. (D) gives the same number for one good draft on each of three posters, and for three good drafts on one poster and none on the two others. The director is served well only in the first case. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk). Read:* [Key concepts](#key-concepts)

**11. D.** No version should be worse than the present one, and it reaches 17. The three open cases can't pass before the autumn, whatever the team repairs. (A) leaves the 17 cases without a guard, although they pass today. (B) would let in a version that is worse than the present one on a high-risk case. (C) is right when the team can make the three cases pass now. Here it would stop every repair for months. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk). Read:* [The rails](#the-rails)

**12. C.** The tool returned a count of 0, and the request to the model no longer had it. The number was lost between the two, in the team's own code. (A) is right when the model had the 0 in its request and still said yes. It never saw the 0. (B) would let a worker pass that promises a pump that isn't there. (D) worked well: it returned the right count and the right day. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.3 Gating Every Change). Read:* [24.8 Integration layer or model output](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/integration-layer-or-model-output/)

**13. B.** If the two weeks look alike and only the prices differ, a price from Hjulet stands out at once in the other shop's offer. (A) tests a high load. The number of orders doesn't show whose price is in an offer. (C) looks alike too, but a price from the wrong shop would be equal to the right one, and nobody could see it. (D) tests whether the worker can do more than one kind of shop. A mix-up is much less likely when nothing looks the same. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [The architecture](#the-architecture)

**14. B.** The records show that the order was placed. But the message is a result too: Baraka will now call, and may order the bags twice. (A) is right when the wrong sentence stands only in the run's own notes, where it does no harm. This one was sent to Baraka. (C) takes the worker's word for the order. The depot's list and the record show that it was placed. (D) throws away a clear result. The run was complete, and it shows a real fault. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [Key concepts](#key-concepts)

**15. A.** Silence alone looks the same for a worker that decided and for one that crashed. The recorded decision shows the difference, and no grower gets a message. (B) would show that the worker is alive, but it is just the kind of message that the growers don't want. (C) finds a worker that hangs. One that crashes at the start is quick, so it would pass. (D) is a good habit for risky cases. A worker that crashes each time would be green three times. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [The rails](#the-rails)

**16. B.** The case passes before noon and fails after it, so the worker reads the real clock. With a clock that the runner sets, the case is the same at every hour. (A) hides the cause, and a change made in the afternoon could not be tested until the next day. (C) would fit results that change without a pattern. These follow the hour, so the number of passes only shows when the team worked. (D) would also pass a worker that refuses a booking at nine. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [The architecture](#the-architecture)

**17. D.** Each part works when it starts from a correct record. The fault is what the morning leaves for the afternoon, and only a case that plays both can show it. (A) makes the numbers firmer, but every run would again start from a prepared record. (B) is right when the worker goes wrong at 15:00 with a correct record. Here it repeats what the morning wrote down. (C) could find that the text sounds odd. The place is a fact, and code can compare it as soon as a case shows the fault. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [The architecture](#the-architecture)

**18. B.** The checked cases say nothing about seven of the 20 kinds. They were picked at random and were all right, so most of the others will be right too. A few wrong answers would change an overview only a little, and they can't stop a release. (A) is right when one red case can stop a release, because then each answer needs a check. Here the overview would miss seven kinds of work. (C) is the safest way, but there would be no overview on Friday. (D) may still miss some kinds, and leaves out 20 cases for no reason. How much a case looks like another says little about its answer. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.2 Golden sets, written with the expert](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/)

</details>

## Submission checklist

- [ ] The golden case and trace schemas in `src/contracts/`, with tests
- [ ] The reference day, quiet days and look-alike day in `evals/cases/golden/` in the new format, checking what Part II's key did, with a sealed holdout day
- [ ] `evals/run.ts` scoring only from traces and records, with `runCase(case, adapterName)` as the single entry point
- [ ] `evals/report.md`: the baseline on your current runtime, with ranges, notifications against the key, critical defects, cost per duty run and latency
- [ ] The baseline meets the floors in [SUBMITTING.md](../SUBMITTING.md#9-how-each-step-is-graded): high-risk cases run at least three times with pass^k reported, and the holdout scored and reported
- [ ] The three weakest cases explained in `NOTES.md`
- [ ] **Tenant isolation:** every case runs for its own tenant, Crescent Sweets' look-alike day included, and a trace never carries another company's data; the cross-tenant suite passes on `bricks-step-02`
- [ ] **Evals:** the baseline in `evals/report.md`, and the regression gate in CI, shown failing once on a broken assertion
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-02-done` and pushed

## References

- Book: [Chapter 24, Evaluating AI Workers](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/)
- [Worker Bricks: the contracts](../docs/worker-bricks.md#the-contracts)

---

[← Step 1: Take Inventory](../step-01-take-inventory/) · [Roadmap](../README.md#roadmap) · [Step 3: The Observability Brick →](../step-03-the-observability-brick/)
