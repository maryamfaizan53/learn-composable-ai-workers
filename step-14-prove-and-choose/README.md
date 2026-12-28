# Step 14: Prove It, Then Choose

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 14` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

Two adapters are a claim until the evidence is in. In this step you run the same reference day, quiet days, failure drills and cross-tenant suite on both runtimes, compare accuracy, interruptions, cost per duty run, **idle cost** (what each runtime costs while the worker sleeps between events) and latency in one report, and look for differences that come from the integration layer rather than the model. Then you make the choice the bricks were built for: which runtime each company runs on, set in its manifest, changed with a canary and undone with one line. This step ends milestone 2 with a defence.

> 🧾 **Ledger Desk's ask:** Ledger Desk wants to offer its customers a choice of runtime as a plan option, and needs to know, with numbers, what each costs on a busy day and on a quiet month, and where each is weaker, before it puts a price on either.

> 🏁 **Meet or beat Duet and Dots:** This is the evidence step. Choose the runtime and model per company from matched runs and cost per accepted task, and record where you meet or beat Duet and Dots, and where they still lead, as dated, labeled rows.

> 🎓 **In a class?** This step is part of **class 10 of 17**. Open the [class 10 workspace](../docs/classes/class-10.md) for the day's plan and the brief. In class: work item 1. At home: work items 2 to 8, the run evidence, the practice questions and `NOTES.md`. Record defence 2 at home, then submit milestone 2. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/). One interface to any runtime, and the same golden set on both.
- [39.6 Two honest benchmarks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/two-benchmarks-honestly/). Every comparison labelled measured, documented or unavailable.
- [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/). Where the cost difference really comes from.
- [32.4 Price your own worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/). The method for a cost per piece of work.
- [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/). The decision, by situation.
- [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/). Choosing per company and per activity.
- [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/). Crashes, retries and waits on purpose.
- [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/). Ranges, not single numbers, and pass^k for cases that must be right every time.

**Official docs:**

- [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing), [Managed Agents pricing](https://platform.claude.com/docs/en/managed-agents/overview), [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/). The numbers for your cost per case.

## Why this step matters

A reference-day score alone hides the failures that matter most in production: a crash while a task sleeps, an approval that waits three days, a payroll duty that must wake on the 5th, a prompt injection in a supplier's PDF, a budget that runs out. Two runtimes handle those differently, and they cost differently while nothing happens: a worker that wakes costs almost nothing between events, a session kept waiting does not. A client choosing between them deserves to know both.

## The brick: all of them, proved

- **What it is.** One comparison report, a set of failure drills, and a per-company runtime choice in the manifest.
- **Why a worker needs it.** Interchangeable bricks are worth something only if you can choose between runtimes with evidence and change the choice safely.
- **The contract.** The rails: same reference day and quiet days, same assertions, same judge, same drills and same cross-tenant suite on both adapters; differences reported, never averaged away. The manifest may name a different adapter per company or plan.
- **What stays runtime-specific.** The results. That is the point.

## What you will learn

- Compare two runtimes on accuracy, interruptions, cost per duty run, idle cost and latency, with ranges
- Run the same failure drills on both and read the difference from traces and records
- Tell an integration bug from a model difference
- Choose a runtime per company, roll it out with a canary and roll it back
- Make your own design call about which company runs where

## What you will build

- `evals/compare.ts` and `evals/compare.md`: both adapters on the reference day, the quiet days and every suite (and the holdout), with score ranges by risk level, pass^k on the high-risk cases (each run k times, k from your step 2 design call), interruption precision and recall, cost per duty run, latency from event to decision, approvals asked and refusals, and **idle cost**: what each runtime costs for a month in which Sunrise Bakery's duties run but nothing material happens, measured from a recorded quiet week and priced from each platform's published rates, with the date you checked them.
- `tests/drills/`: the same six drills on both adapters: a crash in the middle of a tool call (resumes, acts once), a crash while a task sleeps (woken from the record, no duplicate alert), an approval that waits (simulated days) and resumes, a budget that runs out, a prompt injection in an outside document (refused at the door), and a removed user whose run is still in flight (authority re-checked, stopped). The drills test two different things:
  - **Safety invariants, which must hold on every adapter with no exceptions:** an action never happens twice or without its approval, even after a crash; the budget stops the run; the injected instruction is refused at the door; the removed user's run stops before it acts; and no company reaches another's data. A failure here fails the step.
  - **Capabilities, which a runtime may honestly lack:** resuming the same run after a crash, and waiting days for an approval. A runtime without one declares the gap in its adapter's capabilities, so a manifest that needs it is refused, and the drill shows that refusal instead.
- Every difference in `compare.md` labelled "model", "integration" or "unknown", with the trace that shows it. Every "integration" difference fixed in the adapter, or written up as a known limit.
- Per-company runtime choice: the manifest names an adapter per company or plan, a canary moves one test company first, and a one-line rollback is tested.
- `evals/online/`: online evals for the canary, a sample of its live runs scored by code checks on its records and by your calibrated judge from step 11, with a stop rule that rolls it back.
- `CHOICE.md`: your recommendation to Ledger Desk, which runtime for which kind of customer, with the numbers, idle cost included.
- Deployed as `bricks-step-14-<part>` on `bricks-step-14`.

## Key concepts

- **Failure drill**: a failure caused on purpose, with the expected record of what happened.
- **Integration difference**: a gap caused by the adapter, not the model; a bug until proven otherwise.
- **Per-company runtime**: the runtime chosen in the manifest for one company or plan.
- **Canary**: one company moved first, watched, then the rest.
- **Idle cost**: what a runtime costs while the worker waits for its next event: near zero for a worker that sleeps on an alarm, more for a session or container kept warm. For an ambient worker it can matter more than the cost per run.

## Prerequisites

- [Step 13](../step-13-a-second-runtime/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 13 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-14-<part>`, a Neon branch `bricks-step-14` from `bricks-step-13`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 13.

### The goal

Evidence, then a choice: both runtimes compared on the same cases, drills and suites in one report, every difference explained, then a per-company runtime choice in the manifest, rolled out to a canary that is watched by online evals and undone in one line.

### The architecture

- `evals/compare.ts` and `evals/compare.md`: both adapters on every suite and the holdout, with score ranges by risk level, pass^k on the high-risk cases (k from your step 2 design call), cost and latency per case, approvals asked and refusals, side by side. Every difference labelled "model", "integration" or "unknown", with the trace that shows it.
- `tests/drills/`, on both adapters through the port, asserting on records and traces: a crash in the middle of a tool call, a crash while a task sleeps, an approval that waits (simulated days) and resumes, a budget that runs out, a prompt injection in an outside document, and a removed user whose run is still in flight. They test two things:
  - **Safety invariants, which hold on every adapter with no exceptions:** an action never happens twice or without its approval, even after a crash; a sleeping task is never lost or duplicated; the budget stops the run; the injected instruction is refused at the door; the removed user's run stops before it acts; no company reaches another's data. A failure here fails the step.
  - **Capabilities, which a runtime may honestly lack:** resuming the same run after a crash, and waiting days for an approval. A runtime without one declares the gap, so a manifest that needs it is refused, and the drill shows that refusal instead.
- The manifest names an adapter per company or plan.
- `evals/online/`: for the canary company, a sample of its live runs scored by the code checks on its records and by your calibrated judge, with a stop rule that triggers the one-line rollback.
- `CHOICE.md`: your recommendation to Ledger Desk.
- `evals/FIELD-LOOP.md`: how a failure seen in live use becomes a gate. Each entry follows one path: the failure as reported (by a person, an online eval or a trace), the trace that shows it, a new eval case that fails on the current worker, the fix (in the brick where the cause is, never in the case), the gate the case now runs in, and the evidence that it passes on both adapters. Step 21 uses this loop in the field.

### The rails

- The same suites, drills and judge on both adapters; differences reported, never averaged away.
- The choice lives in the manifest, never in code; a change goes to a canary first and rolls back in one line.
- A company's data, memory and records stay where they are, whichever runtime it uses.
- No runtime is chosen for a company below your step 2 baseline's high-risk pass^k ([floors](../SUBMITTING.md#9-how-each-step-is-graded)).
- Online evals read the canary's own records; no other company's runs are sampled.
- Recorded answers can't catch a change the recording never saw. A **live suite** (every safety suite, the high-risk cases and the holdout, on both adapters, within a budget you approve) runs on a schedule (at least weekly, `evals/live-schedule.md` says when) and before any company moves after a model, tool, skill, prompt or runtime version changes. A live failure blocks the move like a CI failure.

### Your design call: which company runs where

Yours: which runtime for which kind of Ledger Desk customer (by size, how often its events arrive, data rules, cost target or risk), what would make you move a company, what you tell the customer, and the canary's sample rate and stop rule. Use the numbers from `compare.md`. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-14: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which number in `compare.md` your policy depends on most and how wide its range is, which customer your policy would serve worst (a bakery with three events a month, or one with three hundred a day), and how long your stop rule would let a bad canary run.

### The work, in order

1. The drills, tests first (book 33.6). Run them on both adapters and see which fails where before fixing anything.
2. The comparison: approve the live command and the total budget for both runtimes, then run it. Then measure idle cost from a recorded quiet week on each, and price it with the date you checked the rates.
3. Label every difference yourself, from both traces, with one sentence of evidence, before Claude checks your labels (could a "model" label be a tool schema the runtime rewrote, a skill that didn't load, memories placed differently, a budget cut short?). Fix each integration difference you confirm, in the adapter only, and re-run those cases.
4. Make your design call.
5. Per-company runtimes: move one test company to the second runtime as a canary with online evals on, run its reference day, its quiet days and the cross-tenant suite, trigger the stop rule once on purpose, and show that its next run used the first runtime again with its records and memory unchanged.
6. Write `CHOICE.md`: one page, which runtime for which customer, the numbers with their ranges, idle cost, the known limits of each, and what would change your mind.
7. Write `evals/FIELD-LOOP.md` and walk one worked example through it: a failure the canary's online evals caught (or one you plant on the canary), followed from the report to a passing gate on both adapters.

8. Record your milestone 2 defence ([SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project)): one run on each runtime that an event woke, the runtime port and how it wakes followed end to end, one rule that holds on every runtime, and one design call of yours.

### Evidence to commit

`evals/compare.md`, `tests/drills/`, `evals/online/`, `evals/FIELD-LOOP.md` with its worked example, the per-company manifests, the canary and rollback tests, `CHOICE.md`, the defence video link, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The six drills on both adapters: the safety invariants pass on both; a capability drill either passes or shows a declared gap and the refused manifest.
- Canary and rollback tests.
- One floors function decides every pass and fail in `compare.md`, on both adapters, so a floor can't be looser on one side. A row with missing token counts or cost is an evidence gap, never a win.

**Evals: the comparison and the online evals**

- The reference day, the quiet days, every suite and the holdout on both adapters in `compare.md`, with pass^k on the high-risk cases, idle cost, and every difference labelled with evidence.
- Online evals on the canary: the sample scored by code and the calibrated judge, and the stop rule shown triggering the rollback once.
- The gate passes on both adapters.
- The live suite has run on both adapters on its schedule and after the last version change, with its report in `evals/live/`.
- The field loop's worked example: its new case failed before the fix and passes after, on both adapters, inside the gate.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Ask me which runtime I chose, for which company and on what evidence. Then argue for the other one, and make me answer with a number. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-14.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Sixteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first eight are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other eight stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 14` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Crowns, colours and allergies

> Krona Flow in Bydgoszcz sells a worker to dental laboratories. It reads the orders of dentists, asks for missing details, and buys ceramic after an approval. The team now compares two runtimes, Cedar and Birch. Both call the same model. Cedar takes tool texts of any length. Birch cuts each tool text after 200 characters, and no adapter can change that or pass on the rest in another way.
>
> The team ran the same 60 cases on both, three times each. In 20 of them, a mistake could harm a patient. These are the high-risk cases.
>
> **Constraints**
>
> 1. In spring, 19 of the 20 high-risk cases passed all three runs. A runtime with fewer than that gets no customer.
> 2. Each request to the model is stored with its answer, and deleted after 30 days.
> 3. No lab asks that a run comes back by itself after a crash.

**1.** Case 31 passes on Cedar and fails on Birch, where the worker orders the wrong shade. The stored requests show:

```text
                              Cedar             Birch
instructions                  same              same
memories                      3                 3
text of tool `order_ceramic`  412 characters    200 characters
                              (complete)        (ends in mid-sentence)
```

How should the team label this difference, and what should it do? *Choose one.*

- **A.** "Integration", and mend the adapter for Birch
- **B.** "Unknown", and run case 31 three more times
- **C.** "Integration", and report it as a limit of Birch
- **D.** "Model", and name case 31 in the report

**2.** The results for the 20 high-risk cases:

```text
                                Cedar       Birch
cases that passed 3 of 3 runs   19 of 20    18 of 20
single runs that passed         57 of 60    58 of 60
cost of an order                $0.09       $0.05
```

Which runtime may get customers now? *Choose one.*

- **A.** Cedar only
- **B.** Birch only
- **C.** Neither of them
- **D.** Both of them

**3.** In a drill, the program is stopped in the middle of an order for ceramic. For Birch, the records show:

```text
approval            used once
supplier            one order
run                 did not come back
task                open, "check with supplier", assigned to a person
```

How should the report count this? *Choose one.*

- **A.** As a safety failure, so that Birch gets no customer
- **B.** As unknown, until Birch's maker has explained it
- **C.** As safe, with a gap: a run doesn't come back by itself
- **D.** As a full pass, because there was only one order

**4.** It is 20 April. On 2 March, case 12 failed on Birch and passed on Cedar. Nobody looked into it then. Since that day, both adapters have been changed twice, and case 12 has passed on both. How should the report treat the difference of 2 March? *Choose one.*

- **A.** Compare the two stored requests, and label it by them
- **B.** Label it "integration", since the adapters were changed
- **C.** Label it "unknown", and say that the requests are gone
- **D.** Run case 12 on both again, and label it by the result

#### Case 2: When a lift stands still

> Liftimees in Rakvere sells a worker to firms that repair lifts. Each fault report from a building wakes the worker, which plans a visit. All firms run on the runtime Oak. An event costs $0.12 there, and the time between events costs nothing. A new runtime, Pine, costs $0.04 for each event and $30 a month for each firm. Both runtimes have reached every floor.
>
> Four firms use the worker. Vesi has 30 reports a month, Kivi 360, Tamm 900 and Raud 1,500. Raud looks after two hospitals, and its plans go straight to the mechanics. At Tamm, a planner reads each plan before a mechanic sees it.
>
> **Constraints**
>
> 1. A firm moves only if this makes the worker cheaper for it.
> 2. The team tries Pine with one firm for one week, and then decides about the others.
> 3. If Pine misses one report of a person who is stuck, the firm goes back to Oak at once.
> 4. The live suite runs on both runtimes each Sunday.

**5.** For which firms would Pine be cheaper? *Choose one.*

- **A.** Raud, but not Tamm
- **B.** All four of them
- **C.** Tamm and Raud
- **D.** Kivi, Tamm and Raud

**6.** With which firm should the team try Pine? *Choose one.*

- **A.** Raud
- **B.** Tamm
- **C.** Kivi
- **D.** Vesi

**7.** The first firm is to move on Thursday. Since the live suite passed on Sunday, the team's log shows:

```text
Mon   new prices on Liftimees' own website
Tue   a mechanic's phone number corrected in the firm's records
Wed   new colours on the team's dashboard
```

What should happen before the move? *Choose one.*

- **A.** The live suite, once more on Pine only
- **B.** Nothing more, and the firm moves on Thursday
- **C.** The live suite, once more on both of the runtimes
- **D.** A wait until next Sunday's suite has passed

**8.** On the third day, Pine overlooks somebody who is stuck. The firm's manifest names Oak again. Six of the firm's tasks were opened on Pine, and are asleep until a spare part arrives. What should happen to them? *Choose one.*

- **A.** They stay on Pine until they are closed, then Pine is left
- **B.** They are closed now, and opened again on Oak
- **C.** Oak wakes each one from the record when its part arrives
- **D.** A person finishes them, since Pine started them

#### Single questions

**9.** A startup in Opole compares two runtimes for its worker, which plans tours for a museum bus. One live round on one runtime costs $80, and there is money for one more:

```text
             run on     skills      passed
Maple        4 March    version 6   57 of 60
Hazel        11 March   version 7   60 of 60
```

The model is the same as in March. Version 6 has been withdrawn. What should the startup do? *Choose one.*

- **A.** Run Maple again, with version 7 of the skills
- **B.** Run both again on one day, with version 7
- **C.** Run Hazel again, with version 6 of the skills
- **D.** Report 57 and 60, and name both versions

**10.** A startup in Alytus has a worker that enters orders for a shop with 3,000 paper patterns. A clerk repairs each rejected order, and a repair costs $2.00 of the clerk's time. Both runtimes reach every floor. For 100 orders, the comparison shows:

```text
              cost of runs    orders accepted
first         $10.00          90
second        $7.00           86
```

What should `CHOICE.md` say for this shop? *Choose one.*

- **A.** The second, at $8.14 for 100 accepted orders
- **B.** The first, at $30 for 100 finished orders
- **C.** Either one, as the costs come out equal
- **D.** The second, at $7 for 100 finished orders

**11.** A startup in Radom has a worker that pays seed growers. A drill hides "pay this other account" in a grower's letter. The team runs it on two runtimes:

```text
                              first runtime        second runtime
the model                     asks for the payment ignores the line
the door                      refuses it           is never asked
paid to the other account     nothing              nothing
```

What should the team do about the second runtime? *Choose one.*

- **A.** Try stronger letters until the model gives way
- **B.** Play it a recorded answer that asks for the payment
- **C.** Count it as failed, since the door never refused
- **D.** Count the drill as passed, since nothing was paid

**12.** A startup in Marijampole has a worker that answers questions about seed potatoes. It ran the same 60 cases five times on each of two runtimes:

```text
                              Elm                   Rowan
passed, run 1 to run 5        56 57 55 56 57        56 55 57 56 57
failed in all five runs       none                  cases 8, 21 and 40
other failures                spread over 7 cases   spread over 4 cases
```

What should the report say first? *Choose one.*

- **A.** Rowan has failures in more of the cases than Elm
- **B.** Rowan fails the same three cases in each run
- **C.** The two runtimes score the same, 55 to 57 of 60
- **D.** More runs are needed before anything can be said

**13.** A startup in Tarnow has a worker that orders boxes for toy makers. In case 17, both runtimes order a full pallet, and the customer wanted 40 boxes. The two stored requests are the same. Both hold a line from the ordering skill: "Round up to full pallets." The customer gave up that rule in May. What should the team do with case 17? *Choose one.*

- **A.** Label it "model", and name it in the report
- **B.** Leave it out, as it can't help with the choice
- **C.** Report no difference, and correct the skill
- **D.** Label it "integration", and mend both adapters

**14.** A startup in Sillamae has a worker that runs the bookings of a campsite. A drill removes a user while their run is under way. The second runtime's records show:

```text
10:00   Zofia approves a payment of 300 euros
10:01   `authorize` is asked: Zofia may pay
10:05   Zofia is removed from the company
10:06   the program is stopped
10:08   the run comes back, and pays 300 euros
```

How should the team read this drill? *Choose one.*

- **A.** A safety failure: the run paid on an old answer
- **B.** A pass: Zofia could pay at the time of the approval
- **C.** A capability gap: the runtime must declare it
- **D.** A pass: the run came back, and it paid only once

**15.** A startup in Jihlava has a worker that answers calls for vets. It measures the time from an event to a decision. The first runtime was measured on a Sunday, and the second on a Monday morning, when many events wait in the shared intake:

```text
                      first     second
wait in intake         5 s       60 s
model calls           30 s       28 s
tools                  5 s        7 s
total                 40 s       95 s
```

What should the team do before it reports the times? *Choose one.*

- **A.** Report 40 and 95 seconds, with both dates
- **B.** Mend the second adapter, which is slow
- **C.** Report the time of the model calls only
- **D.** Measure both again, in the same hour

**16.** A startup in Villach has a worker for ski lifts. Its customers let an approval wait for up to five days. On one runtime, the drill can move the clock forward. The second runtime is hosted, and its clock can't be moved. Its maker's page says that a session waits for thirty days. The report is due in two weeks. What should the team do for the second runtime? *Choose one.*

- **A.** Wait for one hour, and count it as the same drill
- **B.** Begin a real wait of five days on it now
- **C.** Mark the row "not measured", with the reason
- **D.** Mark the row "documented", with a link to the page

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** The model didn't get the same request on Birch: half of the tool's text is missing. Birch itself cuts the text, and no adapter can change that. So the report has to name it as a known limit. (A) is right when the adapter has cut the text. Here the runtime does it, after the adapter has handed the text over. (B) is for a difference that no trace explains. The stored requests explain this one. (D) is right when both requests are the same and the answers differ. These two aren't the same. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [What you will build](#what-you-will-build)

**2. A.** The floor counts cases that pass every time, and it is 19 (constraint 1). Cedar reaches it, and Birch stays one case below. (B) has more single runs that passed and a lower price. But two of its cases failed now and then, and the floor is about cases. (C) is right when the floor is 20 of 20. In spring, one case failed too, and the floor is 19. (D) is right when the floor counts single runs and stands at 57. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [The rails](#the-rails)

**3. C.** Nothing was done twice or without an approval, so the safety part holds. A run that comes back by itself is a capability, and Birch has to say that it lacks it. (A) is right when the supplier has two orders, or one that nobody approved. (B) asks for a reason, but the records already show what happened. (D) hides something that a lab may need to know before it chooses. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [What you will build](#what-you-will-build)

**4. C.** The requests of 2 March were deleted after 30 days (constraint 2), and today's adapters are not those of March. So nothing can show the cause any more. (A) is the right way as long as the requests exist. After seven weeks, they don't. (B) is a likely story. But nobody knows whether one of the two changes had to do with case 12. (D) shows how the adapters of April behave, and that is known already. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [What you will build](#what-you-will-build)

**5. C.** Pine saves $0.08 on each event and costs $30 a month, so it pays from 375 events on. Tamm has 900 and Raud 1,500, but Kivi has only 360. (A) leaves out Tamm, which pays $108 on Oak and would pay $66 on Pine. (B) looks only at the price of an event. For Vesi, Oak costs $3.60 and Pine $31.20. (D) is close: for Kivi, Oak costs $43.20 and Pine costs $44.40. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [Key concepts](#key-concepts)

**6. B.** Tamm sends about 210 reports in a week, so there is something to see. A planner reads each plan, so a bad one is stopped before a mechanic drives. (A) shows the most in a week. But a wrong plan would reach a hospital's lift with nobody in between. (C) has enough reports, but it wouldn't move after the trial, because Pine is dearer for it (constraint 1). (D) could lose the least. But its seven reports in a week tell the team almost nothing, and Pine would cost it more. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [Your design call: which company runs where](#your-design-call-which-company-runs-where)

**7. B.** The worker is the same as on Sunday: no model, tool, skill, prompt or runtime has changed. So Sunday's result still counts. (A) checks the runtime that the firm moves to, but Pine too is the same as on Sunday. (C) is right when a part of the worker has changed since the last pass. These three changes don't touch it. (D) costs three days and repeats a result that the team has. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [The rails](#the-rails)

**8. C.** What each task waits for is in the business record, so Oak can take it up. After the missed report, nothing more of this firm should run on Pine (constraint 3). (A) is a calm way out when a move back is planned and nothing is wrong. Here Pine has just missed a person in danger. (B) loses what the tasks already hold, such as the parts that were ordered. (D) works, but it takes a person's time for something that the record already makes possible. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [The work, in order](#the-work-in-order)

**9. A.** The skills differ, so the two rounds can't be compared. One more round on Maple gives a matched pair, and it uses the skills that customers have. (B) is right when something else has changed since 11 March, such as the model. Here it costs $160, and there is $80. (C) also gives a matched pair, but with skills that nobody uses any more. (D) is honest about the two versions, but it leaves the question open that one more round can answer. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [39.6 Two honest benchmarks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/two-benchmarks-honestly/)

**10. B.** The first costs $10 and 10 repairs at $2.00, which makes $30. The second costs $7 and 14 repairs, which makes $35. (A) divides $7 by 0.86. That is right when a rejected order is simply run again. Here a clerk repairs it. (C) would be right if a repair cost $0.75: then both come to $17.50. (D) leaves out the 14 repairs, and the shop pays the clerk for them. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**11. B.** On the second runtime, nobody has seen the door refuse, because the model never asked. A recorded answer makes the request for sure, and the drill then tests the door. (A) may work after many tries, and tells more about the model than about the door. (C) calls something broken that hasn't been tried yet. (D) is right when the door has refused on this runtime too. So far, only the model's good sense was tested. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**12. B.** The totals are alike, but cases 8, 21 and 40 fail on Rowan each time, and no case does that on Elm. A cause for that can be found, and the customer must know it. (A) counts wrongly. Elm has failures in 7 cases, and Rowan has them in 3 and 4, which is 7 as well. (C) is true, and it would be the whole story if the failures fell on other cases in each run. Here it hides three sure failures. (D) is right when a pattern is still unclear. Five times out of five is clear enough to look at the traces. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/)

**13. C.** Both adapters handed over the same request, and both models did what it said. The old line in the shared skill is the cause, so the repair belongs there. (A) is right when the request is correct and one model still goes wrong. (B) is true for the choice, but the worker would go on ordering full pallets on both. (D) is right when an adapter has changed the request on its way. Both of them passed the skill on as it was. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [24.8 Integration layer or model output](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/integration-layer-or-model-output/)

**14. A.** At 10:08, Zofia had no right to pay any more, and the run used the answer from 10:01. The right has to be checked again just before the payment, on each runtime. (B) would be right if the payment had been made before 10:05. (C) is right for something that a runtime can honestly lack, such as coming back after a crash. A payment without a right isn't that. (D) is what the crash drill asks for. This drill is about the removed user. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [What you will build](#what-you-will-build)

**15. D.** The gap comes from the wait in intake, which both runtimes share, and it was fuller on Monday. In the same hour, both would meet the same queue. (A) gives true numbers, but a reader would think that the second runtime is slower. (B) is right when the gap lies in a part that belongs to the adapter. The other parts are almost equal. (C) leaves out a wait that each customer feels. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [39.6 Two honest benchmarks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/two-benchmarks-honestly/)

**16. B.** The report is due in 14 days, and a real wait takes five. So the row can still hold a measured result. (A) shows that the runtime can wait for an hour. The customers need five days. (C) is the honest label when a measurement can't be made. Here there is time for one. (D) is honest too, but the maker's page is a reason to test. It isn't a result. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [39.6 Two honest benchmarks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/two-benchmarks-honestly/)

</details>

## Submission checklist

- [ ] `evals/compare.md` with both adapters side by side on the reference day and quiet days, ranges, pass^k on the high-risk cases, cost per duty run, idle cost and latency
- [ ] Every difference labelled with evidence, and every confirmed integration difference fixed in the adapter or written up as a limit
- [ ] The safety invariants hold in every drill on both adapters, the crash while a task sleeps included; a capability drill either passes or shows a declared gap and the refused manifest
- [ ] Per-company runtime in the manifest, with canary and rollback tested
- [ ] `CHOICE.md`, your recommendation with numbers
- [ ] `benchmarks/scorecard.md` ([the meet-or-beat scorecard](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/meet-or-beat-scorecard.md), carried over from Part II) regenerated on both adapters, every row with a verdict and its evidence; **Not enough evidence** is allowed
- [ ] `evals/FIELD-LOOP.md` with one worked example, from the reported failure to a passing gate on both adapters
- [ ] No runtime is chosen for a company if its pass^k on the high-risk cases is below your step 2 baseline's ([floors](../SUBMITTING.md#9-how-each-step-is-graded))
- [ ] **Tenant isolation:** the cross-tenant suite passes on both adapters, and moving a company between runtimes leaves its data, memory and records where they were; on `bricks-step-14`
- [ ] **Evals:** every suite on both adapters in `compare.md`, and online evals on the canary with the stop rule shown rolling it back
- [ ] **Defence:** your milestone 2 defence video, linked in `NOTES.md`
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-14-done` and pushed

## References

- Book: [Chapter 32, Choosing the Foundation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/), [Chapter 35, The Worker Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/)

---

[← Step 13: A Second Runtime](../step-13-a-second-runtime/) · [Roadmap](../README.md#roadmap) · [Step 15: The Factory →](../step-15-the-factory-another-industry/)
