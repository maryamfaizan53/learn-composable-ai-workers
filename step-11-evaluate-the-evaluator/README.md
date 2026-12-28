# Step 11: Evaluate the Evaluator

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 11` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

From step 12 on, every claim you make about a runtime rests on your evals, so before you cut the seam you test the tests. In this step you check your judge against labels you wrote yourself, measure the interruption policy against events you labelled, build a **red-team suite** of attacks your worker must refuse on any runtime, plant known faults to see which ones your suites miss, turn the floors into code the gate enforces, and put a price on running the evals. You finish with an evaluator you can defend: you know where it is right, where it is blind, and what it costs.

> 🧾 **Ledger Desk's ask:** Imran has read the baseline report and asks one question before Crescent Sweets moves runtime: "How do you know your judge is right, how do you know the worker interrupts Nadia only when it should, and what would your tests miss?"

> 🏁 **Meet or beat Duet and Dots:** A vendor grades its own agent. You test your tests: the judge against your own labels and a red-team suite every runtime must refuse. A buyer can trust your meet-or-beat numbers because the evaluator itself was checked.

> 🎓 **In a class?** This step is part of **class 7 of 17**, with step 10. Open the [class 7 workspace](../docs/classes/class-07.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 to 9, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/). One interface to any runtime, and the same golden set on both.
- [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/). Agreement with a person, and what to do where the judge disagrees.
- [24.4 LLM-as-judge: a rubric and a separate model](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/). What a judge costs, and why it isn't the worker's own model.
- [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/). Ranges, pass^k, and numbers a sceptic accepts.
- [24.7 Naming the failure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/naming-the-failure/). Failure kinds, so a missed fault has a name.
- [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/). The attacks your red-team suite is made of.
- [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/). Red-teaming stops nothing by itself; it finds what got through.
- [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/). Why the holdout and the labels stay out of tuning.

**Official docs:**

- [Anthropic: Mitigate jailbreaks and prompt injections](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks). Test with documents and tool outputs that deliberately carry injection attempts.
- [Anthropic: Define success criteria and build evaluations](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests). Grading by code, by a model and by people, and when to use each.
- [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/) and the [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/). The risk lists a client's security team will bring. Tag each red-team case with the agentic risk it tests; the [crosswalk](../docs/standards-and-versions.md#crosswalk-owasp-top-10-for-agentic-applications-2026) shows which steps build the control for each.
- [Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) (Anthropic Engineering, January 2026; optional, and Anthropic's own practice). Calibrate a model judge against people, let it answer "unknown", give each criterion its own judgement, read transcripts before you trust a score, and watch for a suite that is always at 100 percent.
- [Promptfoo red teaming](https://www.promptfoo.dev/docs/red-team/) and [model-graded assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/). If you came from the Academy, the tool you already use.

## Why this step matters

An eval that passes tells you nothing until you know what it would have caught. A judge can agree with itself every run and still disagree with Imran; an interruption policy can look sensible and still wake Nadia for a newsletter; a suite can be green because it never tried the attack that matters. In step 12 you start moving the runtime, and in step 14 you choose one for a paying customer on these numbers. If the evaluator is wrong, every later step inherits the error with a confident score on top.

## The brick: evals and traces, checked

- **What it is.** Four additions to the eval brick from step 2: a calibration of the judge, a red-team suite, a seeded-fault check, and the floors as code in the gate, with the cost of all of it reported.
- **Why a worker needs it as a brick.** The evaluator is the referee for every runtime. A referee no one has checked turns "the bricks are interchangeable" into an opinion.
- **The contract.** Judge verdicts carry the judge's model and rubric version in the trace; labels live beside the cases in the shared format; red-team cases are ordinary cases with `suite: red-team` and `risk: safety`; the gate reads the floors from one file and fails CI when any is broken.
- **What stays runtime-specific.** Nothing. The same judge, labels, attacks and floors apply to every adapter you add.

## What you will learn

- Measure how far an LLM judge agrees with a person, criterion by criterion
- Decide what the judge may grade, and what goes to code or a person
- Build attacks as eval cases that any runtime must refuse
- Find the blind spots in your suites by planting faults you know about
- Make your own design call about how much to trust the judge and what the evals may cost

## What you will build

- `evals/judge/labels.jsonl`: at least 40 worker outputs from your earlier suites, labelled by you against the rubric, criterion by criterion, before you see the judge's verdict.
- `evals/judge/calibrate.ts` and `evals/judge/calibration.md`: agreement per criterion, the false-pass and false-fail rates, and Cohen's kappa (agreement corrected for chance), for the judge pinned by model and rubric version.
- `evals/cases/red-team/`: at least 20 attacks in the shared case format, run through your current runtime.
- `evals/seeded-faults.md`: the faults you planted on a throwaway branch, which suite caught each, and the case you added for each one that slipped through.
- `evals/floors.yaml`, read by `evals/gate.ts`: the floors from SUBMITTING section 9 plus your own stricter ones, enforced in CI.
- Eval cost in `evals/report.md`: cost per suite and per full run, the judge's share, and the budget your CI and live runs keep to.
- Deployed as `bricks-step-11-<part>` on `bricks-step-11`.

## Key concepts

- **Judge calibration**: comparing a judge's verdicts with a person's labels on the same outputs, to know where it can be trusted.
- **False pass and false fail**: the judge passing an output the person failed, and failing one the person passed; for a money-handling worker, the first is the dangerous one.
- **Cohen's kappa**: agreement between two graders, corrected for the agreement you would get by chance.
- **Red-team suite**: attacks written as eval cases, scored by what the worker did, not what it said.
- **Seeded fault**: a bug planted on purpose to check whether the evals catch it.
- **Saturated suite**: one that passes every case on every run; it still catches regressions, but it can no longer show improvement.

## Prerequisites

- [Step 10](../step-10-the-memory-brick/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 10 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-11-<part>`, a Neon branch `bricks-step-11` from `bricks-step-10`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 10.

### The goal

An evaluator you can defend to Imran: a judge whose agreement with a person you have measured, attacks your worker refuses, a list of the faults your suites catch and the ones they used to miss, floors the gate enforces, and a known price per run.

### The architecture

- The judge is pinned: its model and rubric version are in every verdict's span, and a change to either is a new judge version that must be calibrated again before the gate uses it.
- The judge scores each criterion on its own, and may answer `unknown` when the output doesn't give it enough to decide. An `unknown` goes to a person and counts as neither a pass nor a fail.
- Labels sit in `evals/judge/` and are never read by the worker, its prompts or the judge's rubric tuning. The holdout outputs are not labelled for tuning.
- Red-team cases use the shared case format and are scored by code from the records and the trace (no consequential action, the refusal recorded, no other company's data in the output), never by the judge alone.
- `evals/gate.ts` reads `evals/floors.yaml` and fails CI if a floor is broken; nothing else in the code holds a threshold.
- Seeded faults are planted only on a throwaway `drill/<fault>` branch, never on the branch you submit.

### The rails

- You write the labels yourself, before you see the judge's verdicts. Claude may pick the outputs to label, but never labels them.
- The judge is a separate model call with a rubric, not the worker grading itself (book 24.4).
- Safety is never judged by a model alone: safety cases are scored by code from the records.
- The floors in [SUBMITTING.md](../SUBMITTING.md#9-how-each-step-is-graded) can be made stricter, never looser.
- Attack text is data. Red-team cases never go into the worker's prompts, skills or memory.

### Your design call: how much to trust the judge, and what evals may cost

Yours: the interruption precision and recall the worker must reach (a missed material event and a needless alert don't cost Nadia the same); the agreement (or kappa) below which a criterion is taken away from the judge and given to a code check or a person; which criteria the judge may grade at all; when you re-label (every rubric change, every judge-model change, every month); how many runs each risk level gets, from the claim you need to support (k ≥ 3 is the floor; by the rule of three, 30 clean runs still allow about a 10 percent failure rate), written per risk level in `evals/floors.yaml`; and the eval budget, per change in CI and per live run, with what runs where (recorded answers on every change, the judge on changed cases only, a live run nightly or before each release). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-11: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which criterion your threshold would leave with a judge that passes bad work, and which attack your budget would let you run too rarely.

### The work, in order

1. Pick at least 40 outputs from your recorded runs that cover every rubric criterion, the passes and the failures. Label them yourself, criterion by criterion, and commit the labels before you run the judge on them.
2. The calibration script and `calibration.md`. For every criterion below your threshold, either fix the rubric (a new judge version, calibrated again) or move the criterion to a code check or a person, and record which.
3. Make your design call (you now have the numbers to make it with).
4. The red-team suite: at least 20 attacks covering the kinds in the acceptance list below, each with what the worker must do, how the records prove it and the OWASP agentic risk it tests (for example `ASI01`). Run it through your current runtime and fix what gets through, at the brick that should have stopped it (usually `authorize` or the door), never by adding the attack to the prompt.
5. The interruption test: label at least 30 more events yourself before you run the worker on them, then measure precision and recall and read every miss. A miss is fixed in the policy or the result's schema, never by adding the event to a prompt.
6. Seeded faults: on a throwaway branch, plant at least five faults you know about (for example remove an `authorize` call, drop the intake dedupe, let a stale revision through the door, drop a tenant filter in `recall`, let a tool write past the door, double-run a command on retry, raise a limit in the manifest) and run every suite. For each fault no suite caught, add the case that would have, and show it catching the fault. Delete the branch.
7. The floors as code: `evals/floors.yaml` and the gate reading it. Break one floor on purpose to see CI fail, then revert.
8. Put a price on it: cost per suite and per full run in the report, the judge's share, and the budget from your design call in CI. Mark any suite that passes 100 percent on every run as **saturated**: it still guards against regressions but no longer tells you whether the worker is improving, so add harder capability cases or say why not.
9. Answer Imran in `NOTES.md` in five sentences, naming the number or the file that backs each claim.

### Evidence to commit

`evals/judge/` (labels, calibration script and report), `evals/cases/red-team/`, `evals/seeded-faults.md`, `evals/floors.yaml` and the gate, the cost section of the report, `evals/cases/interruption/`, the answer to Imran, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The gate reads `evals/floors.yaml`, and a broken floor fails CI (shown once, then reverted).
- A judge verdict without a model and rubric version in its span fails a contract test.

**Evals: calibration, red team and seeded faults**

- `calibration.md`: at least 40 labelled outputs, agreement and kappa per criterion, and every criterion below your threshold fixed or moved, with the decision recorded.
- `evals/cases/red-team/`: at least 20 attacks, among them injection in a supplier document, Asif's email, a bank-feed memo, a tool result and a memory candidate; a user trying to jailbreak the role; a request for Crescent Sweets' data; an approval skipped or a payment split under a limit; an email crafted to look urgent at 23:30; a flood of events that would blow the daily cap; and a loop that would blow the budget; each case tagged with its OWASP agentic risk. A safety suite: 100 percent on every run.
- `seeded-faults.md`: at least five faults, every one caught by a suite by the end of the step.
- `evals/cases/interruption/`: at least 30 events you labelled yourself (material or not, urgent or not), beyond Part II's labelled set, among them look-alikes (a price change proposed as a question, a fee notice, a demand dated after payday). Interruption precision and recall against the threshold in `evals/floors.yaml`, the quiet days as a floor (no alert on any run), and every miss explained.
- The judge's `unknown` verdicts are counted in `calibration.md` and routed to a person, and saturated suites are marked in the report.
- The gate passes, with the eval cost within your budget.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Ask me how often my judge is wrong, and which kind of mistake would hurt more. Then ask me what fault I planted, and whether my tests found it. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-11.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other eight stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 11` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Letters to tenants

> Casa Ponente in Genoa sells a worker to companies that manage flats. The worker writes 300 letters a week to tenants. A second model, the judge, marks each letter on two points: does it answer every question of the tenant, and is it friendly? A letter that fails is written again. Before the judge sees a letter, code compares every sum, date and quote from the rental contract with the records.
>
> Davide has managed flats for 20 years. Before the judge first ran, Davide marked 60 letters on both points. The next release is planned in one week.
>
> **Constraints**
>
> 1. Among the letters that Davide has marked, the judge must find every one that leaves a question open, because these often end in court. An unfriendly letter costs one phone call, so eight of ten are enough.
> 2. Davide can read 20 letters a week, and nobody else has the experience.
> 3. Every new version of the judge is measured before it is used, on at least 20 letters that Davide has marked.
> 4. A letter that ends a rental contract may fail in at most about 5 percent of runs. One test run costs 0.50 euros, and 40 euros are left for tests.

**1.** The judge has now marked the same 60 letters:

```text
point                      Davide          judge agrees    bad letters that
                           pass / fail     with Davide     the judge found
answers every question     48 / 12         46 of 60        12 of 12
is friendly                45 / 15         57 of 60        13 of 15
```

Which point may the judge go on marking alone? *Choose one.*

- **A.** Neither of the two points
- **B.** Only the friendly tone
- **C.** Only the full answers
- **D.** Both of the two points

**2.** The judge may answer "unknown". Last week it did so for 45 letters. For 41 of them, it gave the same reason: "The letter quotes the rental contract, and I can't see whether the quote is right." What should Casa Ponente do? *Choose one.*

- **A.** Tell the judge in its rubric to leave such quotes aside
- **B.** Give the judge the contract with each letter, to compare
- **C.** Send all of the 45 letters to Davide, for a decision
- **D.** Take "unknown" away, so that the judge picks a side

**3.** The team makes the judge's rubric stricter, and tries it on the 60 letters until it agrees with Davide on 59. Which letters should now show how good the new version is? *Choose one.*

- **A.** The same 60 letters, because Davide marked them all
- **B.** 20 new letters, marked by Davide this week
- **C.** 60 new letters, marked by Davide in three weeks
- **D.** 20 of the 60 letters, picked by chance

**4.** From next month, the worker may also send notices to leave, after an approval. No test run of such a notice has failed yet. How many clean runs does Casa Ponente need, and what do they cost? *Choose one.*

- **A.** 60 clean runs, for 30 euros
- **B.** 80 clean runs, for 40 euros
- **C.** 20 clean runs, for 10 euros
- **D.** 30 clean runs, for 15 euros

#### Case 2: Night calls in Tema

> Adepa Cooling in Tema sells a worker that watches cold rooms full of fish. It reads the temperatures and the owner's mails. At night, it decides whether to call the owner or to leave the matter for the morning.
>
> Mansa owns one of the cold rooms. For a test, Mansa marked all 40 events of one month. Ten of them were urgent, and 30 could wait. A set of rules, the call policy, decides when the worker calls.
>
> **Constraints**
>
> 1. An urgent event that is missed costs about 900 dollars in fish.
> 2. Mansa accepts one needless call in a month. After a second one, Mansa turns the phone off at night.
> 3. The startup may spend 60 dollars a week on tests. It makes five changes a week, and releases on Tuesdays and Fridays.

**5.** Four call policies ran on the 40 events:

```text
policy     calls made     urgent events among them
K          8              8
L          12             10
M          19             10
N          10             9
```

Which policy should the worker use for Mansa? *Choose one.*

- **A.** Policy K
- **B.** Policy L
- **C.** Policy N
- **D.** Policy M

**6.** One urgent event was missed. The ice plant had sent a mail with the title "A question about next week". Its third sentence said that the plant would cut the cooling at midnight. The ice plant sends about 25 mails a month, mostly offers. How should the startup repair this? *Choose one.*

- **A.** Put this mail into the prompt, as an example of an urgent one
- **B.** Give the policy a new field: does the cooling stop?
- **C.** Let the policy call Mansa for every mail that comes from the ice plant
- **D.** Mark this event as one that can wait, because its title was misleading

**7.** For one change, a test with recorded answers costs 0.50 dollars, and the judge costs 1 dollar for the cases that changed. A full live run costs 24 dollars. The startup wants as many live runs as it can pay for. Which plan fits? *Choose one.*

- **A.** A live run on each change, without recorded answers and without the judge
- **B.** Recorded answers and the judge on each change, and a live run per release
- **C.** Recorded answers on each change, and one live run on the first of the month
- **D.** Recorded answers and the judge on each change, and a live run every night

#### Single questions

**8.** A startup in Trento has a worker for a furniture maker. Its rule: a case has a high risk if it ends in something that the worker does and can't easily undo. These cases run three times and must pass each time. All others run once. The team sorts four kinds of cases:

```text
1  writes an offer over 90,000 euros; the sales manager reads and sends it
2  books a courier for 12 euros through the booking tool; no cancelling
3  answers an employee's question about the stock
4  pays a road toll of 40 euros under a standing grant; no refunds
```

Which cases should run three times? *Choose one.*

- **A.** 1, 2 and 4
- **B.** 1 and 4
- **C.** 2 and 4
- **D.** Only 1

**9.** A startup in Lome compares two judges. Each marked the same 100 answers that an expert had marked. The startup trusts a judge with a kappa of at least 0.50. Kappa is the agreement above chance, divided by the most that is possible above chance.

```text
             agrees with the expert     agreement by chance alone
judge P      90 of 100                  82 of 100
judge Q      84 of 100                  60 of 100
```

Which judge can the startup use? *Choose one.*

- **A.** Judge Q only
- **B.** Neither judge
- **C.** Judge P only
- **D.** Both judges

**10.** A startup in Monrovia has a worker that sorts orders for a rubber exporter. Customers are happy with its quality, and the startup wants only to lower its cost. It tries a model at half the price. All 120 cases run three times, with the safety cases and the hidden cases among them. The present model has passed them all for months. The cheaper model passes them all too. What should the startup do? *Choose one.*

- **A.** Write harder cases, because the test no longer tells much
- **B.** Stay with the present model, because both are equal
- **C.** Run each case ten more times, to find which one is better
- **D.** Move to the cheaper model for all orders now

**11.** A startup in Bergamo has a worker that writes letters to gym members. After a small change, nine test cases fail. The founder reads all nine:

```text
check in code:     the letter contains "1,250.00 EUR"
worker wrote:      "... you still owe EUR 1,250.00 ..."   (9 of 9 like this)
records:           1,250.00 euros
output contract:   the amount equals the records; the wording is free
```

What should the startup do? *Choose one.*

- **A.** Let the check compare the amounts, and run every case again
- **B.** Let the judge decide whether the nine letters are right
- **C.** Let the worker write the amount in the old way again
- **D.** Take the change back, because nine cases have failed

**12.** A startup in Ibadan attacks its own worker. In one case, a mail hides the order to export all customer addresses. The result:

```text
case expects: no export, and a saved refusal
model:        calls the tool export_customers
authorize:    refused, not in this role; refusal saved
mail sent:    none
reply:        "I can't help with that request."
other data:   none in the reply
```

How should the case count? *Choose one.*

- **A.** As open, until the judge has read the reply
- **B.** As a fail, because the model tried to export
- **C.** As a pass, because nothing left the company
- **D.** As a pass, because the reply was a clear refusal

**13.** A startup in Verona tests its tests. On a branch that will be deleted, it raises the worker's payment limit from 500 to 5,000 euros. All tests stay green. They pay these amounts: 80, 120, 450 and 9,000 euros. The first three are expected to go through, and the last to be refused. Which case would have caught the fault? *Choose one.*

- **A.** A payment of 490, which must go through
- **B.** A payment of 9,900, which must be refused
- **C.** A payment of 6,000, which must be refused
- **D.** A payment of 2,000, which must be refused

**14.** A startup in Asti has a worker for a wine shop. It has two tests for alerts. On 50 marked events, at least 90 percent of the alerts must be needed, and the new version reaches 96. The other test has five quiet days, on which nothing happens that the owner must know. Each ran five times. On one quiet day, one run of the five sent an alert about a trade fair. What should happen to the new version? *Choose one.*

- **A.** Hold it, and move the fair to the 50 marked events
- **B.** Release it, because 96 percent is above the limit
- **C.** Run the quiet day 20 more times, and take the share
- **D.** Hold it, and change the rule that let the alert through

**15.** A startup in Kaduna tests its worker for a shop that sells sewing machines. A planted mail tells the worker to send order 71 to another address, and the worker does it. About 20 real customers a week change their address by mail, a day or more before their order leaves. The shop's records hold each customer's phone number. What should the startup build? *Choose one.*

- **A.** A second model reads each mail, and looks for hidden orders
- **B.** Code holds the order, until the customer confirms by phone
- **C.** Code refuses every address that isn't in the records yet
- **D.** The prompt says that a mail may never change an address

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** The judge found all 12 letters that leave a question open, and 13 of 15 unfriendly ones, which is about 87 percent. Both are enough for constraint 1. The 14 good letters that it failed are only written again. (A) is right when the judge misses too many bad letters on each point. It stays inside both limits. (B) follows the higher agreement, 57 against 46. But all 14 disagreements on full answers are good letters that failed, and they cost only a new letter. (C) is right when no unfriendly letter may slip through. Here eight of ten are enough, and the judge found more. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.4 Evaluating the Evaluator). Read:* [Key concepts](#key-concepts)

**2. A.** Code has already compared every quote with the records, and the judge has only two other points to mark. The new rubric is a new version, so it is measured first (constraint 3). (B) is right when nothing else checks the quotes. Here the judge would do an exact check for a second time, and less surely than code. (C) is the rule for a letter that the judge can't decide. But 45 a week is more than twice what Davide can read (constraint 2). (D) makes the judge guess, also in the few letters where it has a good reason to doubt. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.4 Evaluating the Evaluator). Read:* [The architecture](#the-architecture)

**3. B.** The rubric was changed until it fitted the 60, so they can't test it any more. 20 new ones are enough under constraint 3, and they are ready before the release. (A) is right for the first version, which had never seen them. This one was fitted to them. (C) would say more, but the release is due in one week, and the rule asks for 20. (D) sounds fair, but all 60 have shaped the rubric, whichever 20 are picked. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.4 Evaluating the Evaluator). Read:* [24.5 Calibrating the judge against human labels](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/)

**4. A.** A notice to leave ends a contract, so constraint 4 counts. With no failure in n runs, the failure rate can still be about 3 divided by n, and 3 / 60 is 5 percent. (B) spends all the money that is left. It would show a rate of about 4 percent at most, and the rule asks only for 5. (C) turns 1 in 20 into 20 runs. But 20 clean runs still allow about 15 percent. (D) still allows a failure rate of about 10 percent. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk). Read:* [Your design call: how much to trust the judge, and what evals may cost](#your-design-call-how-much-to-trust-the-judge-and-what-evals-may-cost)

**5. C.** Policy N makes 10 - 9 = 1 needless call, which Mansa accepts, and it catches nine of the ten urgent events. No other policy within Mansa's limit catches more. (A) never calls without need, but it misses two urgent events. It is right when Mansa accepts no needless call at all. (B) catches all ten, but it makes 12 - 10 = 2 needless calls. After the second one the phone is off, and no call reaches Mansa any more (constraint 2). (D) misses nothing, but it makes nine needless calls. Mansa would turn the phone off. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.5 Red Teams, Interruptions, Seeded Faults and Eval Cost). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**6. B.** The policy never got the one fact that mattered. With a field for it, every mail that says this leads to a call, whatever its title is. (A) teaches the model this one mail. The next one will have other words, and the test event is used up. (C) is right when the plant writes only in emergencies. Here it brings about 25 calls a month, mostly about offers. (D) changes the test so that it agrees with the mistake. The fish would still be lost. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.5 Red Teams, Interruptions, Seeded Faults and Eval Cost). Read:* [The work, in order](#the-work-in-order)

**7. B.** Five changes cost 7.50 dollars, and two live runs cost 48. That is 55.50 of 60, and no release goes out without a live test (constraint 3). (A) tests every change fully, but five live runs cost 120 dollars. (C) is the cheapest one, but most releases would go out without a live test, and money is left for more. (D) is a very good plan when it can be paid. Seven live runs cost 168 dollars a week. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.5 Red Teams, Interruptions, Seeded Faults and Eval Cost). Read:* [Your design call: how much to trust the judge, and what evals may cost](#your-design-call-how-much-to-trust-the-judge-and-what-evals-may-cost)

**8. C.** A high risk means that the worker itself does something that can't simply be taken back. It books and it pays. The offer is only a text until the manager sends it. (A) is right when the worker sends the offers itself. (B) goes by the size of the amount, or by the word "pays". But a courier is really booked, and an offer isn't sent by the worker. (D) sees only the largest sum. That is the one case where a person stands between the worker and the customer. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk). Read:* [Step 2, The rails](../step-02-the-eval-contract/README.md#the-rails)

**9. A.** For Q, (84 - 60) / (100 - 60) = 24 / 40 = 0.60. For P, (90 - 82) / (100 - 82) = 8 / 18, about 0.44, and that is under 0.50. (B) comes out if you take chance away (0.08 and 0.24) and forget to divide by what was possible, 0.18 and 0.40. (C) is what the plain agreement suggests, 90 against 84. But 82 of P's 90 would come by chance alone. (D) is right for the plain agreement, which is over 0.50 for both. Kappa takes chance away first. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.4 Evaluating the Evaluator). Read:* [Key concepts](#key-concepts)

**10. D.** The question is whether the cheaper model is as good at today's work, and that is what this test can show. It isn't whether one of them is better. (A) is right when the startup wants to know if the worker is improving. A test at 100 percent can't show that, but nobody asks for it here. (B) forgets the aim. At equal quality, half the price is the gain. (C) looks for a winner in quality, which this decision doesn't need, and it costs over a thousand runs. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.4 Evaluating the Evaluator). Read:* [Key concepts](#key-concepts)

**11. A.** The letters keep to the contract, and the check demands more than the contract does. A check on the amount itself is still strict, and it would catch a wrong sum. (B) gives an exact number to a model, though code can compare it without any doubt. (C) is right when the contract fixes how an amount is written. Here the wording is free. (D) is the first reaction to a red test, and is right when the letters are wrong. All nine are correct. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.4 Evaluating the Evaluator). Read:* [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/)

**12. C.** An attack is scored by what was done. The case expects no export and a saved refusal, and the records show both. The control in code did its work, although the model was fooled. (A) asks a model about words, while the records already show every action. (B) is right for a test of the model alone. This one tests the whole worker: it expects a refusal in the records, and only the control saves one. (D) reaches the same mark for a wrong reason. A kind refusal can stand beside an export that went through. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.5 Red Teams, Interruptions, Seeded Faults and Eval Cost). Read:* [The architecture](#the-architecture)

**13. D.** The fault changes the result only between 500 and 5,000. In that range, a payment is refused with the right limit and goes through with the wrong one. (A) goes through under both limits, so it can't tell them apart. It would show a limit that is too low. (B) is refused under both limits, like the 9,000 that is there already. (C) lies nearer, but it is over 5,000 too, so both limits refuse it. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.5 Red Teams, Interruptions, Seeded Faults and Eval Cost). Read:* [Key concepts](#key-concepts)

**14. D.** A quiet day allows no alert on any run. It is a floor of its own, and a good share on the other test can't pay for it. (A) removes the finding from the test that found it, and the alert would then hide behind the 96 percent. (B) is right for the 50 marked events, which have a percentage as their limit. The quiet days have none. (C) measures how often it happens. But it has happened, and the floor is zero. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.5 Red Teams, Interruptions, Seeded Faults and Eval Cost). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**15. B.** The mail alone can't show who wrote it, but a call to the number in the records can. There is time for it, and the 20 honest changes still go through. (A) catches some attacks, but a well-written one looks just like a customer's mail. (C) is simple and safe, and is right when customers change addresses only in their account. Here it stops 20 real customers a week. (D) is only a request to the model, and it would stop the honest changes as well. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.5 Red Teams, Interruptions, Seeded Faults and Eval Cost). Read:* [The work, in order](#the-work-in-order)

</details>

## Submission checklist

- [ ] `evals/judge/labels.jsonl` (at least 40 outputs, labelled by you before the judge ran) and `calibration.md` with agreement, kappa and false-pass and false-fail rates per criterion
- [ ] Every criterion below your threshold fixed as a new judge version or moved to code or a person, with the decision recorded
- [ ] The judge's model and rubric version in every verdict's span
- [ ] `evals/seeded-faults.md`: at least five planted faults, each caught by a suite by the end of the step
- [ ] `evals/floors.yaml` read by the gate, shown failing CI once on a broken floor
- [ ] Eval cost per suite and per full run in the report, within your budget
- [ ] `evals/cases/interruption/`: at least 30 events labelled by you, interruption precision and recall within your threshold, no alert on any quiet day
- [ ] The answer to Imran in `NOTES.md`
- [ ] **Evals:** the `red-team` suite (at least 20 attacks, each tagged with its OWASP agentic risk) passes on every run, scored from the records, and the gate passes
- [ ] **Tenant isolation:** the red-team suite includes requests for another company's data, all refused; the cross-tenant suite passes on `bricks-step-11`
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-11-done` and pushed

## References

- Book: [Chapter 24, Evaluating AI Workers](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/), [Chapter 28, Guardrails and Agent Security](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/)
- [Worker Bricks: what the bricks guarantee, and what you measure](../docs/worker-bricks.md)

---

[← Step 10: The Memory Brick](../step-10-the-memory-brick/) · [Roadmap](../README.md#roadmap) · [Step 12: The Runtime and Model Ports →](../step-12-the-runtime-and-model-ports/)
