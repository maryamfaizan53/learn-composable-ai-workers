# Step 21: From Discovery to Adopted Outcome

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 21` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

The field step. Everything so far started from a role someone had already written down. A real engagement starts earlier and ends later: with a vague line from a prospect ("exceptions eat the team's week, we think AI can help"), two people who see the work differently, systems you don't control, and clerks who may or may not use what you build. In this step you take the bricks into the field. You run **discovery** with two people, map the work as it really happens, write an **outcome contract** before any evidence exists, run a short pilot of your worker on the prospect's case, measure **adoption** separately from access, turn what goes wrong into eval cases, and give the person with the budget an **executive readout** that recommends expand, revise or stop. An ambient worker adds one measure most pilots forget: how often it interrupts people, and whether they still read what it sends after a month. This is most of a Forward Deployed Engineer's job, and the part no runtime can do for you.

> 🧾 **Ledger Desk's ask:** Indus Wholesale, a distributor in Lahore and Karachi and far bigger than Sunrise Bakery, wrote one line to Ledger Desk: its finance operations are too slow and exceptions eat the team's week. Ledger Desk asks you, as its FDE, to find out what the work really is, agree what success means before the pilot, run its ambient worker on it for the agreed window, and tell the finance director, with evidence, whether to expand, revise or stop.

> 🏁 **Meet or beat Duet and Dots:** The vendors sell a general assistant. You start from a real client's vague problem and finish with an adopted outcome. That fit to one business's work is where a serverless ambient worker beats a personal assistant.

> 🎓 **In a class?** This step is part of **class 17 of 17**. Open the [class 17 workspace](../docs/classes/class-17.md) for the day's plan and the brief. In class: work items 1 to 4. At home: work items 5 to 10, the run evidence, the practice questions and `NOTES.md`. Then submit milestone 3. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

If your Academy venture has a real customer, you may run this step with them instead of Indus Wholesale (your discovery from the Academy's steps 11 and 16 is your starting point, not your finished discovery); say who in `NOTES.md`, and add the founder's part at the end of the brief.

## Learn first

- [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/). How to map the work step by step and give each step an owner before any of it runs without you.
- [The ladder and the target design](https://agentfactory.panaversity.org/automating-repeatable-processes/the-ladder-and-the-target-design/). Start from the work as it is, design the target, and climb toward it one rung at a time.
- [Exceptions and results](https://agentfactory.panaversity.org/automating-repeatable-processes/exceptions-and-results/). Exceptions are where the work and the risk are, and results are measured against a baseline, not a feeling.
- [Controls and gates](https://agentfactory.panaversity.org/automating-repeatable-processes/controls-and-gates/). Which steps stay with a person, and the gates a pilot passes before it grows.
- [A playbook for the next process](https://agentfactory.panaversity.org/automating-repeatable-processes/a-playbook-for-the-next-process/). Turning one engagement into a method you can repeat.
- [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/) and [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/). Why the outcome, not the tool, is what a client buys, and when a pilot is services work or the start of a product.

**Optional reading** (Anthropic describing its own practice, so read its claims as Anthropic's): [How Anthropic's engineers turn ideas into AI agents](https://claude.com/resources/articles/how-anthropics-engineers-turn-ideas-into-ai-agents) (December 2026). How Anthropic's forward deployed engineers take one agent from idea to production: the "agent-shaped" and "ready to build" checkpoints, acceptance criteria agreed in writing before the build, shadow mode, a go/no-go decision with one owner, and a phased rollout. This step builds the same habits on Ledger Desk's worker.

**The case.** [Field Case Pack: Indus Wholesale](../docs/field-case-pack.md) gives the opening and, for role players only, the two stakeholder cards. Read only the opening.

## Why this step matters

Steps 1 to 20 proved the worker is built well. None of that proves anyone will use it, or that the business result moves. Most AI deployments that fail do so in the field: the wrong problem was solved because only the buyer was asked, success was defined after the numbers came in, the worker had access but nobody chose to use it, or clerks quietly redid its work, or the worker alerted so often that people stopped reading it. This step trains the habits that prevent those failures: ask the people who do the work, write the bar before the evidence, measure use and outcome separately, and recommend stop when the evidence says stop.

## The brick: the outcome contract

- **What it is.** A short, versioned file agreed with the client before the pilot: the baseline, the target, the guardrails that must never be crossed, the decision window, and what result means expand, revise or stop.
- **Why a worker needs it.** Without it, every pilot "went well". With it, the client and you can both tell whether it worked, and nobody can move the bar afterwards.
- **The contract.** Written and committed before the first pilot run; every number in the readout is computed by a script from the records against it; a guardrail crossed means stop, whatever else improved.
- **What stays runtime-specific.** Nothing. The same contract judges the worker on either adapter.

## What you will learn

- Run discovery with the person who does the work and the person who owns the result, and keep their contradictions
- Map a workflow with an owner and a system of record for every step, and decide which steps stay with people
- Map the client's existing systems and who approves each access path
- Write an outcome contract before the evidence exists
- Measure access, use, acceptance, correction, interruption, burden, outcome and cost as separate numbers
- Turn a failure in the field into an eval case and a gate
- Recommend expand, revise or stop to an executive in ten minutes
- (Founders) Make a real commercial ask and learn from the answer

## What you will build

- `field/DISCOVERY.md`, `field/WORKFLOW.md`, `field/ENTERPRISE-MAP.md`, `field/OUTCOME-CONTRACT.yaml` and `field/ADOPTION.md`, written in that order.
- `scripts/outcome-report.ts`, which reads the pilot's records and writes `field/RESULTS.md` against the outcome contract.
- `field/FIELD-LEARNING.md` and the eval cases it adds in `evals/cases/field/`.
- `field/EXECUTIVE-READOUT.md` (two pages at most) and a recorded readout of ten minutes or less.
- Founders: `field/COMMERCIAL.md`.
- The worker deployed as `bricks-step-21-<part>` on Neon branch `bricks-step-21`, with the pilot data in its own synthetic company.

## Key concepts

- **Discovery**: conversations with the people who do and own the work, to learn how it really happens before deciding what to build.
- **Brownfield**: a client's existing systems, owners and approvals, which the worker must fit rather than replace.
- **Baseline**: the measured state of the work before the worker, the number every claimed improvement is compared with.
- **Outcome contract**: the baseline, target, guardrails (an interruption budget among them), decision window, shadow bar, go/no-go owner, rollback trigger and expand/revise/stop rules, agreed and committed before the pilot.
- **Adoption**: people choosing to use the worker and accepting its work; measured apart from access, which only counts accounts.
- **Agent-shaped**: work that needs judgement over several steps, has a result you can check and matters to the business, and that nothing simpler (a rule in code, a report, one API call, a product the client already has) would do as well.
- **Shadow mode**: the worker runs on live cases without acting, and its work and the people's work are scored on the same rubric, before it is allowed to act.
- **Correction burden**: the time people spend checking and fixing the worker's work, which can cancel its gain.
- **Interruption burden**: how often the worker's duties reach each person, how many of those were worth it, and how many were read; an ambient worker that cries wolf is switched off.
- **Simulation evidence**: results from role-played discovery or synthetic data, useful when labelled and false when presented as a customer's.
- **Executive readout**: a short recommendation, with evidence, to the person who decides whether to expand, revise or stop.

## Prerequisites

- [Step 20](../step-20-hand-it-over/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 20 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-21-<part>`, a Neon branch `bricks-step-21` from `bricks-step-20`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 20.

### The goal

An engagement you could repeat with a real client: the work understood from the people who do it, success defined before the evidence, a pilot measured on use and outcome rather than access, every field failure turned into a gate, and a recommendation the budget owner can act on.

### The architecture

- `field/` holds the engagement files. They are written by you, except `RESULTS.md`, which `scripts/outcome-report.ts` writes from the records.
- `OUTCOME-CONTRACT.yaml` has a schema (Zod 4, in `src/field/`), and the report script refuses to run against a contract that fails it or was changed after the pilot started (it compares the contract's commit with the first pilot run's time).
- The pilot runs Ledger Desk's ambient worker for a synthetic company, `indus-pilot` (or your customer's), with its own duties in the registry, through the same bricks and gates as every other company: no shortcut, no special adapter, no new authority.
- The report reads only records: the SSoR, traces and eval reports. It never reads a chat or a person's memory of what happened.

### The rails

- **Two people, never Claude.** Discovery is two conversations with people: one who does the work and one who owns the result. Claude may help you prepare questions and read your notes, but never plays a stakeholder.
- **Simulation is labelled.** Role-played conversations and synthetic invoices are simulation evidence, marked as such in every file and in the readout.
- **The contract comes first.** Baseline, target, guardrails, the shadow bar, the go/no-go owner, the rollback trigger and the expand/revise/stop rules are committed before the first pilot run. Changing them afterwards starts a new pilot.
- **Shadow before action.** Nothing the pilot worker does takes effect until its shadow results meet the contract and the go/no-go owner has said go.
- **Measures stay separate.** Access, use, acceptance, correction burden, interruption burden, business outcome and cost are reported apart; none stands in for another.
- **No new authority.** Steps the client keeps with people (for Indus: bank-detail changes and releasing payments) stay out of the worker's role manifest, whatever the pilot shows.
- **Stop means stop.** A guardrail crossed means the readout recommends stop, whatever else improved.

### Your design call: what you measure

Yours: the outcome you sign up to move and how you measure it. Decide the primary business measure (for example, exception handling time, month-end close days, or duplicate payments caught), the baseline method, the target, the guardrails, the decision window, and the result that means expand, revise or stop. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-21: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which measure the clerks could improve without the business improving, which number you can't get without IT's help, how many alerts a day Sana's clerks will read before they stop, and what result would make you recommend stop.

### The work, in order

1. **Discovery.** Hold the two conversations (role players use the [case pack](../docs/field-case-pack.md) cards; Academy founders use their own customer). Write `DISCOVERY.md`: who you spoke with (role, not private details), the work in their words, volumes and times with where each number came from, what each person fears and wants, and every contradiction between them, kept and not averaged.
2. **Workflow.** Write `WORKFLOW.md`: every step from invoice arrival to payment, with its owner, its system of record, and whether the worker may draft, act with approval, or not touch it, and for each step the worker takes, what wakes it (a schedule, an email, an ERP export, a goods receipt arriving). At least one step stays with people, with the reason. Before any step goes to the worker, check that it is agent-shaped: name the simpler option you ruled out for it, and mark each candidate step build, delay, redirect (to plain code or a tool the client has) or backlog.
3. **Brownfield.** Write `ENTERPRISE-MAP.md`: every system the worker would read or write, who approves that access, what happens when it is down, and what you need from IT before go-live.
4. **Design call and outcome contract.** Make your design call, then write and commit `OUTCOME-CONTRACT.yaml` with the measured baseline before any pilot run. Besides the target and guardrails, it names the shadow bar the worker must meet before it acts, the one person who makes the go/no-go decision, and the rollback trigger.
5. **Adoption plan.** Write `ADOPTION.md`: who uses the worker first, how they are introduced, what they stop doing, how corrections reach you, and what signal means revise rather than stop.
6. **Pilot.** Start in shadow mode: the worker's duties wake and run on the pilot's cases with nothing written past the door and every notification sent to a shadow inbox, not to people, and its results and the clerks' own results are scored on the same rubric. New errors found in shadow go into `evals/cases/field/`. Only once shadow meets the contract's bar, and the go/no-go owner says go, does the worker act, with every action reviewed at first. Then run the worker on the pilot company for the decision window (a compressed window on synthetic data is fine, and says so). Build `scripts/outcome-report.ts` and generate `RESULTS.md`: access, use, acceptance, correction burden, interruption burden (alerts per person per day, how many were worth it, how many were read), business outcome and cost (idle cost included), each with its number, its source and its comparison with the contract.
7. **Field loop.** For every failure the pilot showed, follow your step 14 `FIELD-LOOP.md`: failure, then an eval case in `evals/cases/field/`, then the fix, then the gate it now passes, then the evidence. Record each in `FIELD-LEARNING.md`.
8. **Readout.** Write `EXECUTIVE-READOUT.md` for the budget owner: the problem as discovery found it, what was measured, the result against the contract, the risks, and one recommendation (expand, revise or stop) with its conditions. Two pages at most. Record yourself giving it in ten minutes or less, and add the link to `NOTES.md`.
9. **Founders only.** Write `COMMERCIAL.md`: whether this pilot is services work for one customer or the start of a product (with the evidence for your answer), your priced pilot offer from step 20's `PRICE.md`, the ask you made to a real buyer, their answer and its reason, and what you change because of it. A "no" with its reason passes; not asking does not.
10. Deploy as `bricks-step-21-<part>`.

### Evidence to commit

Everything in `field/`, `src/field/` (the contract schema), `scripts/outcome-report.ts`, the new cases in `evals/cases/field/`, the readout link and the live URLs in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The outcome contract schema: a valid contract passes; a contract without a baseline, a guardrail, a shadow bar, a go/no-go owner, a rollback trigger or a stop rule fails.
- A shadow run writes nothing past the door and reaches no person: the test fails if any action takes effect or any notification leaves the shadow inbox.
- The report refuses a contract committed after the first pilot run.
- The report from a fixture of records matches its expected `RESULTS.md`, with every measure reported separately.
- The role manifest gives the worker no authority over a step `WORKFLOW.md` keeps with people.
- The architecture check and adapter diff rules, unchanged.

**Evals**

- The new `field` suite: at least one case per failure in `FIELD-LEARNING.md`, each failing on the worker before its fix and passing after, on both adapters.
- Every earlier suite on both adapters through the gate, unchanged, and every floor held.

> 🧱 **What you haven't built yet.** This is the last building step. Claude Duet and OpenAI Dots do things your worker doesn't, from voice in Urdu to a person's own computer, and your worker does things neither documents, from waking on the event to a budget per task. [Bricks we haven't built](../docs/bricks-not-built.md) lists both, with where each missing brick would plug in. If the pilot showed your client needs one, build it the same way as the others, with a contract and an eval suite, after this step.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Play a client who says "we want AI in our back office". Make me ask you the questions that turn this into a job worth doing. Then ask me what would tell us that people really use it. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-21.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other eight stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 21` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Seed for the farm shops

> Chimani Desk in Mutare plans a pilot with Vumba Seeds, which sells seed to farm shops. Tendai, the director, pays for it and says: "Orders take too long." Rudo leads the five clerks. Of 1,200 orders a month, 900 are clean and take three minutes each. The other 300 are exceptions, and somebody has to ask, compare or decide. If a clerk has promised a shop an old price by mail, it still counts, and no two of these mails are worded alike. Before this August, nobody wrote down any times.
>
> The pilot is to run for four weeks in September. It begins in shadow mode, with orders that shops have written in their own words.
>
> **Constraints**
>
> 1. The worker may read the order system now. Before it may write there, the IT team needs six weeks for its approval.
> 2. In September, the number of orders begins to rise. From October to January, nobody at Vumba may change how the work is done.
> 3. The shadow bar is 50 of 60 orders right, and never a product that the shop didn't want. Rudo alone decides whether the worker may then act.

**1.** In one month, the clerks counted the exceptions:

```text
exception                       orders   minutes each   how it is settled
old price on the order          180      8              compare the price, then change or keep it
order in the shop's own words   80       30             read, ask, choose the product
product sold out                40       9              tell the shop the next date
```

Tendai asks what should take over the 180 old prices one day. What fits best? *Choose one.*

- **A.** The worker, as its second duty
- **B.** A price letter to all of the shops
- **C.** A rule in code, for every order
- **D.** The clerks, as it is done today

**2.** It is 25 August. How should the orders that the worker prepares get into the order system during the pilot? *Choose one.*

- **A.** A clerk checks each one and types it in
- **B.** The worker writes them, once IT has agreed
- **C.** They don't, as the pilot stays in shadow mode
- **D.** The worker writes them with a clerk's sign-in

**3.** The contract needs a number from before the pilot, to compare September with. Which one should it be? *Choose one.*

- **A.** Hours for all orders in own words, last September
- **B.** Minutes for each order of any kind, in August
- **C.** Hours for all orders in own words, in August
- **D.** Minutes for each order in own words, in August

**4.** After two weeks in shadow mode, the worker has 53 of 60 orders right. In the other seven, it wanted to ask the shop something that the order already said. The clerks had 51 right. What should Chimani do? *Choose one.*

- **A.** Ask Rudo whether the worker may act now
- **B.** Stay in shadow mode, and mend the seven first
- **C.** Ask Tendai, who pays, if the worker may act
- **D.** Let the worker act now, as it meets the bar

#### Case 2: When a carer falls ill

> Lismoyle Works in Ennistymon runs a pilot at Kilfenora Care, which sends carers to old people at home. When a carer falls ill, the visits must be given to others. The worker proposes a new plan, and alerts one of the four coordinators to each visit that is at risk in the next three hours. A coordinator can also make the new plan by hand, as before. On the first day, the coordinators had a lesson on the worker. Fergal was ill that day, and has asked twice since for the same lesson.
>
> Until the pilot, one such change took 45 minutes on average. The window ends on 30 June.
>
> **Constraints**
>
> 1. Target: a change takes 20 minutes or less on average, over all changes, by hand or not.
> 2. Guardrails: no visit is missed because of the worker, and no coordinator gets more than six alerts a day.
> 3. Kilfenora expands if the target is met. It stops if a guardrail is crossed. In every other case, the worker is revised.

**5.** On 30 June, the script writes its report:

```text
changes made                       200
time for a change, on average      24 minutes
plans accepted with no correction  88 percent
visits missed                      1  (accepted plan was right,
                                      the carer's car broke down)
alerts                             5 a day for each person
```

What should Lismoyle recommend? *Choose one.*

- **A.** Go on until the average is 20 minutes
- **B.** Expand it, as the time is nearly halved
- **C.** Stop it, because a visit was missed
- **D.** Revise the worker, and measure again

**6.** The same 200 changes, for each coordinator:

```text
            changes   with the worker   minutes on average
Grainne     50        47                17
Brona       50        44                18
Cathal      50        45                20
Fergal      50        1                 41
```

What should Lismoyle do first? *Choose one.*

- **A.** Find out what makes the worker slow for Fergal
- **B.** Take Fergal's 50 changes out of the average
- **C.** Teach Fergal how to work with the worker
- **D.** Ask Fergal why the changes are made by hand

**7.** In the third week, flu goes round, and the worker would send each coordinator nine alerts a day. What should Lismoyle do? *Choose one.*

- **A.** Allow nine alerts a day while the flu lasts
- **B.** Agree on a new limit, and begin the pilot again
- **C.** Put the less urgent alerts into one daily list
- **D.** Send the first six alerts, and drop the others

#### Single questions

**8.** A startup in Buxton wants to help a quarry with its phone calls. It has spoken with the director, who pays, and with the team lead, who wrote the rules for calls. The team lead last took calls before the new phone system came. The IT lead has already sent a list of who approves access to that system. The quarry offers one more hour with one person this week. Who should it be? *Choose one.*

- **A.** The team lead, with more questions
- **B.** The IT lead, who runs the phone system
- **C.** The director, with a first design
- **D.** A clerk who takes the calls today

**9.** A startup in Kwekwe ran a pilot for a firm that repairs tractors. The firm wants to know how much time it saves each month:

```text
job reports a month                     500
before: a clerk writes a report         12 minutes
now: a clerk checks the worker's draft  3 minutes
now: a clerk also mends a bad draft     15 minutes more
bad drafts                              100
```

Which number belongs in the readout? *Choose one.*

- **A.** 75 hours
- **B.** 80 hours
- **C.** 100 hours
- **D.** 50 hours

**10.** A startup in Wrexham runs a four-week pilot for a firm that reads water meters. The firm's budget is fixed on 31 August, and by then the director needs the report. The record shows:

```text
1 August   contract signed: target 30 minutes for each complaint
3 August   first run of the pilot
6 August   both sides agree on a harder target: 25 minutes
```

Which target should the report on 31 August use? *Choose one.*

- **A.** 25 minutes, for the pilot from 3 August
- **B.** 30 minutes until 6 August, and 25 after it
- **C.** 25 minutes, for a new pilot from 6 August
- **D.** 30 minutes, for the pilot from 3 August

**11.** A founder in Mbombela offers a pilot for R18,000 to a firm that packs fruit. The firm's owner answers: "No. The price is fair, but this year's money is spent, and the new year begins in March. And half of our delivery notes are in Portuguese. Can it read them?" It can't yet. What should the founder do? *Choose one.*

- **A.** Offer the pilot free of charge until March
- **B.** Ask another firm, as this one said no
- **C.** Offer a smaller pilot now, for R9,000
- **D.** Agree on a day in March, and test Portuguese notes

**12.** A startup in Penzance plans a pilot with a builders' yard. The yard's IT team allows one thing: a copy of the order system, made every night at 02:00. It has four wishes:

```text
wish                                              hours saved a month
check each lorry's order at the gate              60
tell drivers which loading slots are free today   35
warn when a customer passes the limit today       25
list the orders unpaid for over 30 days           12
```

Which wish should the pilot begin with? *Choose one.*

- **A.** The free loading slots
- **B.** The warning at the limit
- **C.** The list of unpaid orders
- **D.** The check at the gate

**13.** A startup in Upington has a worker in shadow mode at a firm that sorts raisins. The contract's bar: the worker must sort at least as many samples right as the clerks. Both have sorted the same 100. A third person then checked every sample:

```text
same answer from both     88   all right
different answers         12   worker right in 9, clerks in 3
```

What does this mean for the bar? *Choose one.*

- **A.** 88 of 100, so it is missed
- **B.** 97 against 91, so it is met
- **C.** 9 against 3, so it needs more samples
- **D.** 91 against 97, so it is missed

**14.** A startup in Whitby has a worker for a firm that repairs boilers. One of four teams will use it first. North can't wait, but does only new houses. The others all do the same usual repairs. East is in its busiest month. West's lead doubts the worker and notes every mistake. South gets a new lead next week. Which team should begin? *Choose one.*

- **A.** West
- **B.** East
- **C.** South
- **D.** North

**15.** A startup in Bideford has a worker that watches the fridges of fish shops. A shop lead gets its alerts on the phone. The report shows, for each week:

```text
          alerts sent   worth it   read
week 1    40            14         39
week 2    41            15         30
week 3    39            14         17
week 4    40            14         9
```

What should the startup change first? *Choose one.*

- **A.** The channel for the alerts
- **B.** Which alerts it sends at all
- **C.** The hour at which they are sent
- **D.** The wording of each alert

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. A.** Somebody has to find the mail and judge whether it promises this price. That is work for the worker, and a clerk can check the result against the mail. (B) is right when shops just don't know the new prices. Here an old price can rest on a promise, and somebody has to look for it. (C) is cheaper and more certain when the price list alone settles a case. But here a promise in free text can keep an old price valid. (D) is right when the cases are too few to matter. These cost 24 hours a month, and Tendai wants faster orders. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [The work, in order](#the-work-in-order)

**2. A.** IT's approval would come in October (constraint 1), and by then no change is allowed (constraint 2). A clerk may write there today. (B) is the better way when there is time for it. Six weeks from now, the pilot month is over. (C) is right when a pilot only has to show how often the worker is right. This one only begins in shadow mode, and Tendai wants faster orders. (D) works at once, but it goes round IT, and the records would name a clerk who did nothing. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [The work, in order](#the-work-in-order)

**3. D.** The number of orders rises in September (constraint 2), and the time for each order doesn't depend on that. August is the only month with times. (A) would be a fair month to compare. But nobody wrote down any times then. (B) mixes in 900 clean orders that the pilot doesn't touch, and a gain would hardly show. (C) is what Tendai feels. But with more orders in September, the hours can rise although each order gets faster. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Key concepts](#key-concepts)

**4. A.** The bar is met: 53 is above 50, and no wrong product was chosen. The next step is a decision, and it is Rudo's (constraint 3). (B) is right when the bar is missed. The seven needless questions can be mended later as well. (C) asks the person with the money. The contract names somebody else for this. (D) sees that the numbers are good enough. But the bar only opens the question, and a person answers it. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [The work, in order](#the-work-in-order)

**5. D.** 24 minutes is above the target, and no guardrail is crossed: the car caused the missed visit. For this case, the contract says revise (constraint 3). (A) moves the end of the window after the result is known. (B) praises a real gain, from 45 to 24. But both sides had agreed on 20. (C) is right when the worker is the cause. The plan was right here. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [The brick: the outcome contract](#the-brick-the-outcome-contract)

**6. C.** Fergal made 49 of 50 changes without the worker, and that keeps the average high. The reason is known: Fergal missed the lesson, and has asked for it twice. (A) is right when Fergal uses the worker and is still slow. There is just one such change. (B) brings the average under 20. But the target counts all changes, by hand or not (constraint 1). (D) is the right start when nobody knows the reason. Here Fergal has already said what is missing. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Key concepts](#key-concepts)

**7. B.** Every alert is about a visit in the next three hours, so none can wait, and nine are more than the guardrail allows (constraint 2). A new limit starts a new pilot. (A) sounds sensible in a wave of flu. But it moves a guardrail in the middle of the pilot. (C) is right when some alerts are about later visits. Here even the least urgent one is about a visit in the next three hours. (D) keeps the number, but the seventh alert is also about a visit that somebody would miss. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [The rails](#the-rails)

**8. D.** The startup has heard who owns the result, but nobody who does the work as it is now. The team lead knows only the time before the new system. (A) knows the rules. What really happens in a call today, the lead hasn't seen. (B) is right when nobody knows who approves access. The IT lead has already written that down. (C) can say yes to a design, but it would rest on work that nobody has described. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [The work, in order](#the-work-in-order)

**9. D.** Before, 500 x 12 minutes were 100 hours. Now 500 x 3 = 25 hours go into checks, and 100 x 15 = 25 hours into repairs. (A) counts the checks, but not the 25 hours for the bad drafts. (B) counts the 400 good drafts as if nobody had to read them. (C) is what the work took before. It would be saved only if nobody had to look at a draft. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Key concepts](#key-concepts)

**10. D.** The target from before the first run is the only one that no result can have touched. Four weeks from 6 August would end after the budget is fixed. (A) looks stricter, and both sides want it. But a target that changes after the start doesn't fit this pilot, harder or not. (B) seems fair to both agreements. But it judges one pilot by two targets, and the second one was set after the first runs. (C) is the clean way to use the new target. It would end on 2 September, too late for the budget. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [The rails](#the-rails)

**11. D.** The answer has two reasons, the date and the language. Both can be met by March, and the owner finds the price fair. (A) would bring a user, but no proof that somebody pays. The notes would still be a problem. (B) takes the no for the end. The owner has said what would make it a yes. (C) is right when the price is the reason. Here it gives away R9,000, and there is still no money this year. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [The work, in order](#the-work-in-order)

**12. C.** The copy shows how things were at 02:00. For orders that are unpaid for a month, a few hours make no difference. (A) needs to know what was booked a minute ago, and the copy is from the night. (B) is about what a customer buys today, and the copy ends at 02:00. (D) would save the most. But an order that was changed or made this morning isn't in the copy. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [The work, in order](#the-work-in-order)

**13. B.** The worker has 88 + 9 = 97 right, and the clerks have 88 + 3 = 91. (A) counts how often the two agree. Agreeing with the clerks isn't the bar, as the clerks can be wrong too. (C) looks only at the 12 differences. The 88 were checked as well, and they count. (D) gives each side the other one's number. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Key concepts](#key-concepts)

**14. A.** West's work is like that of the others, so its result says something about them. And a lead who notes every mistake helps to find them. (B) has the most to gain, but no time to learn something new or to report mistakes this month. (C) has the usual work, but a new lead has to learn the team first. (D) would use it gladly, which is worth a lot. But its result with new houses says little about the other teams. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [The work, in order](#the-work-in-order)

**15. B.** In week 1, nearly all alerts were read, so they arrive well. But two of three weren't worth it, and week by week the lead stops looking. (A) is right when good alerts don't get seen. In week 1, this channel worked for 39 of 40. (C) could matter if alerts came at a bad time. But nothing in the report says so, and in week 1 nearly all of them were read. (D) can make an alert clearer, but a clear alert about nothing is still about nothing. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Key concepts](#key-concepts)

</details>

## Submission checklist

- [ ] `field/DISCOVERY.md` from two conversations with people (never Claude), contradictions kept, simulation labelled if role-played
- [ ] `field/WORKFLOW.md` with an owner and system of record per step, and at least one step kept with people, with the reason
- [ ] `field/ENTERPRISE-MAP.md` with every system, who approves access, and what happens when it is down
- [ ] `field/OUTCOME-CONTRACT.yaml` committed before the first pilot run, passing its schema, with an interruption budget among its guardrails
- [ ] `field/ADOPTION.md`, and `field/RESULTS.md` generated by `scripts/outcome-report.ts`, with access, use, acceptance, correction burden, interruption burden, outcome and cost reported separately
- [ ] `field/FIELD-LEARNING.md`, each failure traced to an eval case, a fix and a gate
- [ ] `field/EXECUTIVE-READOUT.md` (two pages at most) with one recommendation, and the recorded readout (ten minutes or less) linked in `NOTES.md`
- [ ] Founders: `field/COMMERCIAL.md` with a real ask, the answer and its reason, and what you change
- [ ] Deployed as `bricks-step-21-<part>`, with live URLs in `NOTES.md`
- [ ] **Tenant isolation:** the pilot company sees only its own data, and the cross-tenant suite passes on both adapters
- [ ] **Evals:** the `field` suite passes on both adapters, and every earlier suite passes the gate unchanged
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call on what you measure, committed before the outcome contract, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-21-done` and pushed

## References

- Book: [Automating Repeatable Processes](https://agentfactory.panaversity.org/automating-repeatable-processes/overview/)
- Book: [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/)
- Book: [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/) and [The FDE 2027 Master Plan](https://agentfactory.panaversity.org/fde-2027-master-plan/)
- [Field Case Pack: Indus Wholesale](../docs/field-case-pack.md)
- [Worker Bricks](../docs/worker-bricks.md)

---

[← Step 20: Hand It Over](../step-20-hand-it-over/) · [Roadmap](../README.md#roadmap) · [Step 22: Prepare for PCSF-P →](../step-22-prepare-for-pcsf-p/)
