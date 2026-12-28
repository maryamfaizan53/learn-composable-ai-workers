# Step 20: Hand It Over

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 20` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

The last mile. Your worker now sleeps until a duty or an event wakes it, runs on two runtimes chosen per company, hands work to a second worker made from the same bricks, works with a supplier's agent over A2A, reads a portal with its own browser, and pays against mandates. A client still won't buy it until three people say yes: their security reviewer, who asks how their data is kept and who can see it; their auditor, who asks how you know the worker is right; and their operations lead, who asks how *they* stop it at 2 a.m. without calling you, including the duties that would have woken it at 07:30. In this step you build what gets those three yeses: a **stop switch** that works on every adapter, an **evidence pack** generated from your repo, answers to a security and AI review that each point at evidence, a **runbook** proved by a drill, a **price** per accepted piece of work, and a **handover** that someone who didn't build the worker can run. This is the work a Forward Deployed Engineer does at the end of every engagement, and what a founder must do to sell to any company larger than their friends'.

> 🧾 **Ledger Desk's ask:** Roshan Bakers, a chain with three branches in Lahore, wants Ledger Desk's worker for all three. Its owner's IT person has sent a security and AI review, its outside auditor wants evidence of how the worker is checked, its own team must run and stop the worker after go-live (duties and all), and its finance lead wants a price per accepted month-end close. Ledger Desk asks you, as its FDE, to get the worker through the review and hand it over.

> 🏁 **Meet or beat Duet and Dots:** A buyer can't inspect inside Duet or Dots. You hand over a worker that the client's security, finance and operations people can each check and sign off, with every brick's contract and evidence in their hands.

> 🎓 **In a class?** This step is part of **class 16 of 17**. Open the [class 16 workspace](../docs/classes/class-16.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 9, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/). What the client's operator must do first, and what your runbook must make easy.
- [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/). Why a stopped worker must refuse, not guess, when it can't tell whether it may act.
- [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/). Every store a company's data lives in, and deleting it everywhere with proof: the first page of any security review.
- [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/) and [10.5 The first hour, the policy and the record](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/organizational-policy/). What a client's governance asks of the worker, and the first hour of an incident.
- [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/). The unit cost and price of work sold by outcome.

**Official docs and frameworks** (read them as the client's reviewers will, not as a checklist to copy):

- [Standards, versions and maturity](../docs/standards-and-versions.md). The OWASP agentic and NIST AI RMF crosswalks you complete in `TRUST.md`.
- [The EU AI Act](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai) (European Commission). The risk categories a client in the EU will ask you to place the worker in. The 2026 Digital Omnibus moved the dates for high-risk systems (law firms such as [Orrick](https://www.orrick.com/en/Insights/2026/07/EU-AI-Act-Update-Digital-Omnibus-Finalizes-8-Compliance-Changes) report 2 December 2027 for Annex III systems); check the Commission's page for the dates in force when you do this step.
- [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework). Govern, map, measure, manage: the words many US reviewers use.
- [ISO/IEC 42001](https://www.iso.org/standard/42001) and [AIUC-1](https://www.aiuc-1.com/). A management-system standard for a whole organization, and a standard for one agent in one deployment. Clients increasingly ask vendors about both; know what each would ask of you, and never claim one you don't hold.

## Why this step matters

Most AI projects that work in a demo never reach production, and the reason is rarely the model. It is a security review nobody could answer, an auditor nobody could satisfy, or a client team that was never able to run the thing without its builder. The bricks already hold the evidence: the eval reports, the traces, the floors, the architecture check, the cross-tenant suite. This step turns that evidence into the documents and controls a buyer needs, and proves that someone else can operate the worker. It is what turns a bootcamp project into a contract, for an FDE and for a founder.

## The brick: the handover pack

- **What it is.** The controls and documents around the bricks that let another company trust, run, stop and pay for the worker: the stop switch, the evidence pack, the review answers, the runbook, the price and the handover terms.
- **Why a worker needs it.** A worker the client can't stop, check or price is a worker they can't buy.
- **The contract.** Every claim in the pack points at evidence a script generated from the repo (a test, an eval report, a trace, a check), or says plainly that the answer is no. The stop switch is checked by `authorize` before every consequential action, so it holds on every adapter, and by intake before every wake, so a stopped worker isn't woken at all: its scheduled slots and incoming events are recorded, start no run, and wait for a person to decide what happens to them when it is started again.
- **What stays runtime-specific.** How fast a run in flight notices the stop: measured per adapter, never assumed.

## What you will learn

- Build a stop switch per company and per worker that holds on every runtime and pauses every duty and pending wake
- Turn eval reports, traces and checks into an evidence pack a script can rebuild
- Answer a security and AI review with evidence, and say no honestly
- Place a worker in a regulator's risk categories, as a reading for the client's lawyers to confirm
- Write a runbook and prove it with a drill and a handover test
- Price a worker by accepted outcome, and see what a drop in quality does to the margin
- Make your own design call on what you promise the client

## What you will build

- A **stop switch**: a per-company and per-worker flag outside the runtime, checked by `authorize` before every consequential action on every adapter, so a stopped worker starts nothing new and a run in flight stops at its next action. It is also read by intake (step 8): while a worker is stopped, its scheduled slots and events are recorded but wake nothing, open browser sessions are closed and no new one opens, and pending mandates and inbox items hold. When it is started again, nothing missed runs silently: the catch-up pass lists what was held, and a person decides what runs. It widens step 19's pay switch from money to every consequential action; the pay switch stays, and either one off stops a payment.
- The `stop` eval suite in `evals/cases/stop/`.
- `scripts/build-evidence-pack.ts` and the `handover/evidence/` it generates, with a CI check that every evidence link in `handover/` exists.
- `handover/TRUST.md` (the review answers), `handover/risk.md` (your risk reading), `handover/RUNBOOK.md` with two drills in `handover/drills/`, `handover/PRICE.md` and `handover/HANDOVER.md`.
- The worker deployed as `bricks-step-20-<part>` on Neon branch `bricks-step-20`, with the handover test passed by someone who didn't build it.

## Key concepts

- **Stop switch**: a flag outside the runtime that `authorize` checks before every consequential action and intake checks before every wake, so stopping a worker never depends on the runtime obeying, and a stopped worker isn't woken.
- **Held wake**: a scheduled slot or event that arrived while the worker was stopped; recorded, never run until a person decides.
- **Evidence pack**: the eval reports, check results, versions and traces a script copies out of the repo, so every claim in the handover can be traced and rebuilt.
- **Risk reading**: your placement of the worker in a regulator's categories, with your reasons, written for the client's lawyers to confirm rather than as legal advice.
- **Runbook**: the steps the client's operator follows to stop, roll back, investigate and recover, written so someone who didn't build the worker can follow them.
- **Game day**: a planned drill on a staging deployment, where a fault is planted and the team's time to stop it is measured.
- **Handover test**: someone who didn't build the worker runs the runbook alone; every place they get stuck is a fix.
- **Cost per accepted assignment**: what one accepted piece of work (here, an accepted month-end close) costs once rejected work and idle cost are counted (book 37.4, and step 14), the number a price per outcome rests on.

## Prerequisites

- [Step 19](../step-19-get-paid-and-pay-through-agents/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 19 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-20-<part>`, a Neon branch `bricks-step-20` from `bricks-step-19`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 19.

### The goal

A worker another company can buy and run: it passes their security and AI review on evidence, it can be stopped by their operator on any runtime, its price rests on measured cost per accepted piece of work, and someone who didn't build it has run it from the runbook alone.

### The architecture

- **The stop switch** lives with the other controls outside the runtime (beside the manifest's runtime choice, in the control plane your step 14 work set up), keyed by company and worker, and is read by `authorize` and by intake. No adapter reads it directly; nothing in `src/runtime/` changes for it.
- `evals/cases/stop/`: the stop suite, scored by code from the records.
- `scripts/build-evidence-pack.ts` writes `handover/evidence/` from the repo: the latest eval report for every suite on every adapter, `evals/floors.yaml`, the judge calibration, the seeded-faults result, `compare.md`, the architecture check and adapter diff check results, the pinned versions, and a hash of every manifest. The same commit always gives the same pack. `scripts/check-evidence-links.sh` fails CI when a link in `handover/` points at nothing.
- `handover/TRUST.md`: one section per review topic, each answer one or two sentences with its evidence link, then the OWASP agentic and NIST AI RMF crosswalks with your evidence links.
- `handover/risk.md`, `handover/RUNBOOK.md`, `handover/drills/`, `handover/PRICE.md` and `handover/HANDOVER.md`.

### The rails

- **Every claim has evidence, or it is a no.** No answer in `TRUST.md` without a link into `handover/evidence/`, a test or a trace. "No, and here is what we do instead" is a good answer; a claim you can't show is not.
- **Never claim a certification you don't hold.** Don't write "SOC 2 compliant", "ISO 42001 certified" or "AI Act compliant". Say what you do and show it.
- **Your risk reading is not legal advice.** Write your reasons, and say that the client's lawyers decide.
- **The stop switch is outside the runtime and fails closed.** If `authorize` can't read the switch, the worker stops.
- **Drills run on staging, with synthetic data.** Never on a deployment a real company uses.
- **The pack is safe to send.** No keys, tokens, connection strings, real names or another company's data in `handover/`. It is rebuilt by script, never edited by hand.

### Your design call: what you promise

Yours: the terms you offer the client. Decide at least these, with numbers: how fast an operator can stop the worker, how fast you answer an incident, how often the evals run and who reads them, who owns what after go-live (the client's team runs it and you support them, or you keep running it for them), and the price model (per accepted assignment, a monthly fee plus a per-outcome charge, or another you can defend). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-20: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which promise the client's lawyer would test first, which number you can't yet measure, and what happens to your margin if acceptance drops five points.

### The work, in order

1. Make your design call.
2. The stop suite first, run against the current worker so you see it fail; then the stop switch, until the suite passes on both adapters.
3. The evidence pack script and the link check, in CI.
4. `TRUST.md`, covering at least these topics: where each store keeps data and in which region; what wakes the worker (every duty, its schedule and the events it takes) and how each is paused; the model providers each duty may use, the ones it may never use, and the outbound request log that proves it (step 8's model port); the sites the worker's browser may visit and where its sign-ins are kept (step 9); which outside agents the worker talks to (step 17), what it shares with each, and how a partner is cut off; retention and deletion, with your deletion proof (book 35.7); tenant isolation; access, sign-in and keys; what is logged and traced, and who can read it; what the worker may do alone and what a person approves, and how an approval is proved (step 8); which people the worker messages and on which channels, with their consent (step 8); how payments are authorized, capped and reconciled, and that the provider is still in test mode until the client switches it (step 19); how quality is measured and how often; prompt injection and untrusted text; what happens when a model or runtime changes; incidents and how fast the client is told; and how the client leaves with their data. End it with the two crosswalks from [Standards, versions and maturity](../docs/standards-and-versions.md#crosswalk-owasp-top-10-for-agentic-applications-2026), the OWASP agentic risks and the NIST AI RMF functions, each evidence cell replaced by a link into your fork or an honest "not covered".
5. `risk.md`: your reading of where the worker sits in the EU AI Act's categories, and why (for example, whether it decides anything about a natural person's access to credit or a job), the obligations that reading would bring and when, and what would change it. Add the NIST AI RMF functions if the client is in the US.
6. `RUNBOOK.md` and two drills on staging, timed: a planted incident (for example, a supplier portal page that starts slipping past the browser suite's injection cases, caught by your online evals, at 02:00 on a night the worker is asleep) that the operator must stop by the runbook, and a deletion request for one company, answered with proof. Record the time to stop and every step that was unclear.
7. `PRICE.md`: cost per accepted close on the runtime each company runs, from your step 14 numbers (idle cost included) and online evals; your price; the contribution; and the margin if acceptance drops five points.
8. `HANDOVER.md`: the owner of each job after go-live, your service terms from the design call, what the client's team was shown, and how the client leaves. Then the handover test: someone who didn't build the worker (a classmate, or a stand-in you name) uses only the runbook to stop the worker for one company, roll it back, start it again and decide what happens to the held wakes, and find in a trace why a case failed. Fix the runbook wherever they got stuck, and run the test again.
9. Deploy as `bricks-step-20-<part>`.

### Evidence to commit

The stop switch and `evals/cases/stop/`, `scripts/build-evidence-pack.ts` and `handover/` (with the generated `evidence/`), the drill records with times, the handover test notes in `NOTES.md` (who ran it, where they got stuck, what you fixed), the live URLs, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The stop switch: a stopped company or worker starts nothing, a run in flight stops before its next consequential action, a run waiting for approval doesn't act when approved after the stop, and the switch failing to load stops the worker. A queued handoff and an incoming A2A task for a stopped worker are not acted on. A scheduled slot and an event that arrive while it is stopped are recorded, wake nothing, and are listed for a person when it starts again. No browser session opens for a stopped worker. On both adapters.
- The evidence pack: two builds from the same commit are identical, and the link check fails on a planted broken link.
- Deletion: after a deletion request for one company, every store in your 35.7 data map holds nothing of that company, and the proof is generated by the test.
- The architecture check and adapter diff rules, unchanged.

**Evals: the stop suite**

- At least 11 cases in `evals/cases/stop/`: stop before a run starts, stop during a run before a consequential action, stop while waiting for approval, stop for one company while another keeps working, stop for one worker while the other keeps working, a switch that can't be read, a handoff already queued for a stopped worker (not acted on), a partner's A2A task arriving for a stopped worker (refused with a clear status), the 07:30 brief slot while stopped (held, no run), a bank event while stopped (held, no model span), and starting again after a stop (held wakes listed for a person, none run silently). Scored by code from the records, on both adapters, 100 percent on every run.
- Every earlier suite on both adapters through the gate, unchanged: handing over changes no behaviour. Both workers' online evals still run, and the incident drill shows the stop rule and the stop switch working together.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Play the person who takes over from me. Ask me how to stop the worker, what is still waiting when it starts again and what I should read first. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-20.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Eighteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first nine are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other nine stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 20` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: A night at the cold store

> Benguela Relay in Walvis Bay sells two workers to cold stores. Watch follows the temperatures and warns people. Supply orders ice and salt. Erongo Cold Store uses both of them, on runtime A. Most other stores run on runtime B. The stores buy from one wholesaler, and Supply reads the same price list for all of them.
>
> Two people are on duty at Erongo at night. Tuli sat beside the builders for two weeks, and wrote half of the runbook. Ndapewa came last week.
>
> **Constraints**
>
> 1. Every order needs the manager's approval. It is for one amount at one price. The wholesaler has fixed Erongo's price for salt at N$90 a bag until December, whatever the list says. Each day at 10:00, Supply plans the ice for the day from the newest stock count.
> 2. If Watch is stopped, both people must read the thermometers by hand all night. If Supply is stopped, they count the stock by hand at six and enter it.
> 3. Benguela promises only what it has measured, even in its slowest drill, on the runtime that the client uses.

**1.** At 02:00, Supply asks Erongo's manager to approve three orders with absurd prices. The reason is quickly found: in the newest price list, two columns have changed places. What should be stopped? *Choose one.*

- **A.** Supply, at all stores
- **B.** Supply's payments, at Erongo
- **C.** Supply, at Erongo only
- **D.** Both workers, at all stores

**2.** The list is repaired. At 09:00, the manager starts Supply again and sees the wakes that were held:

```text
02:40   event   wholesaler: no new ice can come today
03:00   slot    stock count of the night
06:30   slot    brief for the shift that begins at 07:00
08:15   event   corrected price list
```

What should the manager let run? *Choose one.*

- **A.** The price list only
- **B.** All but the brief
- **C.** All of the four
- **D.** The two events only

**3.** At 01:50, the manager approved 40 bags of salt at N$90 each. Supply was stopped before the order went out. The corrected price list says N$110 for salt. After the restart, the manager lets the held orders run. What should happen to this one? *Choose one.*

- **A.** It is deleted, because the stop has ended it
- **B.** It goes out as approved, at N$90 a bag
- **C.** It goes out at N$110, with a note about it
- **D.** It goes to the manager again, at N$110

**4.** In drills, Benguela measured how long a run goes on after somebody stops it:

```text
             fastest    average    slowest
runtime A    2 s        4 s        8 s
runtime B    35 s       90 s       230 s
```

What is the shortest stop time that Benguela can promise to Erongo? *Choose one.*

- **A.** Within 4 minutes
- **B.** Within 10 seconds
- **C.** Within 5 seconds
- **D.** Within 2 minutes

**5.** Before the handover, one test on staging has to show that Erongo can stop and restart the workers without Benguela. Who should do it? *Choose one.*

- **A.** Ndapewa, with the runbook
- **B.** Tuli and Ndapewa, together
- **C.** Tuli, with the runbook
- **D.** A builder, with both watching

#### Case 2: Repairs for nine thousand flats

> Cheviot Desk in Kelso sells a worker to housing associations. At Balgray Homes, it will read the tenants' repair requests, and propose a date and a tradesperson. A clerk accepts or refuses each proposal. The worker has four tools: read a request, read the calendar, propose a date, and run a small script of its own to compare dates. Walls round these scripts are planned for June.
>
> In spring, there was a trial with real requests on Cheviot's test system in Toronto. They are still stored there. Now Balgray's security reviewer has sent a list of questions, and Balgray's lawyers want to see the risk reading. From autumn, Balgray may also want the worker to put the people who wait for a flat in an order. Nothing is agreed yet.
>
> **Constraints**
>
> 1. The tenants' data may be kept only in the UK and the EU.
> 2. Of 2,000 proposals a month, about 90 percent are accepted. Each proposal costs Cheviot £0.50, accepted or not, and the computers cost £200 a month on top.
> 3. Cheviot takes no price that would lose money if acceptance fell by five points.

**6.** The reviewer asks: "Is any of our tenants' data outside the UK and the EU today?" The newest check of the live stores says:

```text
store               region      rows of Balgray
records             Dublin      18,400
files               London      2,100
traces              Dublin      6,300
traces, old store   Montreal    0
```

What should Cheviot answer? *Choose one.*

- **A.** No: the old store in Montreal has no rows
- **B.** No: Balgray's own rules for data don't allow it
- **C.** Yes: a part of the traces is in Montreal
- **D.** Yes: requests from the trial are in Toronto

**7.** Another question is: "What keeps us safe from code that the worker writes and runs?" What should Cheviot answer today? *Choose one.*

- **A.** It can't run code, as the list of its tools shows
- **B.** A clerk sees every proposal before it counts
- **C.** This is not covered yet, and it is on our plan
- **D.** Its instructions allow only harmless scripts

**8.** How should Cheviot's reading for the lawyers place the worker now? *Choose one.*

- **A.** Repairs as low, with a note that the flats would change this
- **B.** The whole worker as high, since it is to order people for flats
- **C.** The whole worker as low, since a clerk decides in the end
- **D.** Repairs as low, with the flats left out until they are agreed

**9.** Balgray offers £0.70 for each accepted proposal, and nothing else. Should Cheviot take it? *Choose one.*

- **A.** No: at 90 percent, it would lose £60 a month
- **B.** Yes: at 90 percent, £60 a month would be left
- **C.** No: at 85 percent, it would lose £10 a month
- **D.** Yes: at 85 percent, £190 a month would be left

#### Single questions

**10.** A startup in Palapye has a worker for a grain mill. At 13:00, the mill's manager stops it, probably until the evening. At 13:20, the agent of a transport firm sends it a task: "Can you load a truck at 16:00? If we hear nothing by 15:00, we wait for you and send it." What should happen to this task? *Choose one.*

- **A.** Refuse it, and say that the worker is stopped
- **B.** Answer it, because it costs the mill nothing
- **C.** Give it to the mill's second worker to answer
- **D.** Hold it silently, and list it for the restart

**11.** A startup in Carlow has a worker for a brewery. It warns people when a tank gets too warm, orders malt, pays bills every morning, and pays pubs for empty barrels whenever they come in. On the weekend, the auditors count the brewery's money. The owner wants no money to leave until Monday. What should the owner do? *Choose one.*

- **A.** Lower the payments by one rung
- **B.** Pause the duty that pays the bills
- **C.** Use the stop switch for the worker
- **D.** Turn the brewery's pay switch off

**12.** A startup in Kinsale has a worker that writes to guests of sailing schools. In a drill, somebody stops it while it sends mails. The records say:

```text
21:04:10   authorize: mail 7 allowed
21:04:12   switch: stopped
21:04:13   door: mail 7 sent
21:04:15   authorize: mail 8 refused
21:04:40   intake: new booking, held
```

Did the stop work? *Choose one.*

- **A.** No: mail 7 was sent after the stop
- **B.** Not clear: nobody has really tried mail 8
- **C.** Yes: mail 7 was allowed before the stop
- **D.** No: the booking was held, not refused

**13.** A startup in Moffat has a worker for sheep auctions. On Monday, a script built the evidence pack from commit 4f, which was running then. On Wednesday, the team changed the instructions for one duty. All suites passed, and commit 9c went live. The client's reviewer expects the pack on Friday. What should the startup do? *Choose one.*

- **A.** Go back to 4f, until the review is over
- **B.** Add the new results to Monday's pack by hand
- **C.** Send Monday's pack as it is
- **D.** Build the pack again, from 9c

**14.** A startup in Newry has a worker for apple growers. On Wednesday, a client asks: "Have you tested that growers can't see each other's data, on both of your runtimes?" The answer is due on Friday. After the last change, the suite for this passed on runtime A. It has not been run on runtime B since then. It takes two hours. What should the startup do? *Choose one.*

- **A.** Answer for both, as they share the code
- **B.** Run it on B first, then answer with both results
- **C.** Answer for A, and say that B isn't tested
- **D.** Answer for A, and leave B out of the text

**15.** A startup in Ladysmith has a worker for driving schools. On 10 June, a school that has left asks for all its data to be deleted. The contract promises a report within ten days. On 14 June, the script says:

```text
store       rows left
records     0    (deleted 12 June)
files       0    (deleted 12 June)
memory      0    (deleted 12 June)
traces      0    (deleted 12 June)
backups     1    (last copy: 12 June, 01:00, kept for 30 days)
```

What should the startup report, and when? *Choose one.*

- **A.** On 12 July: all data is deleted, with the last backup
- **B.** Now: the stores are empty, and the backup goes by 12 July
- **C.** Now: the data is still there, until the backup has gone
- **D.** Now: all data is deleted, with the script's list as proof

**16.** A startup in Dungarvan has a worker for a timber merchant. It proposes how much a customer may buy before paying, and a clerk approves it. Until now, all customers were companies. The risk reading says so, and the client's lawyers have confirmed it. From September, people who build their own house may also buy this way. What should happen to the reading? *Choose one.*

- **A.** Keep it, as a clerk approves each amount
- **B.** Write a new one when the model changes
- **C.** Keep it, as the worker's steps stay the same
- **D.** Write a new one before September

**17.** A startup in Redruth has a worker that reads the bills of a pottery. The client pays $0.60 for each bill that it accepts, and the contract asks for at least 95 percent accepted. Four setups were tested on the same bills:

```text
setup    cost of each try    accepted
1        $0.30               99 %
2        $0.24               96 %
3        $0.18               91 %
4        $0.22               94 %
```

Which setup should run for this client? *Choose one.*

- **A.** Setup 2
- **B.** Setup 4
- **C.** Setup 1
- **D.** Setup 3

**18.** A startup in Okahandja has a worker that plans the transport of visitors for a group of guest farms. The client accepts every plan:

```text
plans           100 a month in nine quiet months
                1,000 a month in three busy months
cost of a plan  $0.20
computers       $120 a month, all year
```

Which is the cheapest offer for the client that doesn't lose money over a year? *Choose one.*

- **A.** $0.50 a plan, and no fixed fee
- **B.** $0.55 a plan, and no fixed fee
- **C.** $0.50 a plan, and $50 a month
- **D.** $0.50 a plan, and $30 a month

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. A.** Supply reads this list for every store, so the other stores get the same wrong prices. Watch doesn't use the list, and it can go on. (B) stops the money only. Supply would go on planning with the wrong prices, and wake people for approvals all night. (C) is right when the cause belongs to Erongo alone. But the other stores order by the same list. (D) is the quickest way to be sure. But nothing is wrong with Watch, and without it people have to read thermometers all night (constraint 2). *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [What you will build](#what-you-will-build)

**2. D.** The night team counted the stock at six and entered it (constraint 2), and the brief was for a shift that began two hours ago. The news about the ice and the right prices are in nothing else. (A) repairs what was wrong. But the plan at 10:00 would then wait for ice that can't come. (B) is right when nobody has counted the stock since the stop. Here a newer count is already there for the plan at 10:00. (C) loses nothing, but it counts the stock again and sends a brief to people who have been at work since 07:00. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [Key concepts](#key-concepts)

**3. B.** Erongo's price for salt is fixed, so the list doesn't change it (constraint 1). What the manager approved is still true, and the manager has let the order run. (A) loses a wish of the manager. A stop holds what is waiting, and a person decides about it. (C) pays more than the wholesaler may ask, at a price that nobody has approved. (D) is right when a list price counts for the order, because the approval is for one price. For salt, the list doesn't count. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [38.7 One inbox, and an approval bound to a revision](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/one-inbox-and-an-approval/)

**4. B.** Erongo is on runtime A, and its slowest drill took 8 seconds (constraint 3). (A) fits every drill on runtime B, where most stores run. For Erongo, it is far longer than needed. (C) is above the average on runtime A. But the slowest drill took 8 seconds. (D) is above both averages, so it looks like one promise for all stores. But runtime B once took 230 seconds, and Erongo can have a shorter one. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker). Read:* [The brick: the handover pack](#the-brick-the-handover-pack)

**5. A.** The test asks whether the runbook is enough by itself. Tuli knows things that may not be written in it, and Ndapewa doesn't. (B) lets Tuli fill each gap aloud, and nobody would see that the book has one. (C) would be the natural choice, with the most practice. But Tuli helped to write the book, and may not notice a gap in it. (D) is a good lesson for both, but it shows only that a builder can do it. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker). Read:* [Key concepts](#key-concepts)

**6. D.** The check covers the live stores only. The real requests from the spring are still on the test system, outside the UK and the EU. (A) is right when the check covers every place with tenants' data. This one leaves out the test system. (B) names what should be so (constraint 1). The reviewer asks what is so. (C) would be true if the old store had rows. It is on the list, and it is empty. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers). Read:* [The rails](#the-rails)

**7. C.** One of the four tools runs scripts that the worker writes, and the walls round them are only planned. An honest gap with a plan is the true answer. (A) is right when no tool runs anything. Here, one of the four does. (B) is true, but a script has already run before the clerk sees a date. (D) names a wish in a text. Nothing stops a script that does more. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers). Read:* [Standards, Versions and Maturity: Crosswalk: OWASP Top 10 for Agentic Applications 2026](../docs/standards-and-versions.md#crosswalk-owasp-top-10-for-agentic-applications-2026)

**8. A.** Today the worker proposes dates for repairs. An order of people who wait for a home would be another kind of decision, and the reading says what would change it. (B) is right once the worker has that duty. For now it would load the repairs with rules for something that nobody has ordered. (C) rests on the clerk. But a person at the end doesn't change what the worker proposes about people. (D) is true for today. But the lawyers would agree to the plan for autumn without a warning. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.3 Reading the Regulatory Risk). Read:* [The work, in order](#the-work-in-order)

**9. C.** At 85 percent, 1,700 x £0.70 = £1,190 comes in, and 2,000 x £0.50 + £200 = £1,200 goes out. Constraint 3 rules this price out. (A) turns the sign around. At 90 percent, £1,260 comes in, so £60 is left. (B) has the right sum for today. But Cheviot also asks what happens five points lower. (D) forgets the £200 for the computers. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker). Read:* [The work, in order](#the-work-in-order)

**10. A.** The truck would come if the firm hears nothing. A clear refusal lets the firm plan at once, and the stopped worker does nothing. (B) is an act of a worker that somebody has stopped. A promise to load a truck also has a price. (C) goes round the stop. The task was for a worker that may not act now. (D) is right for news that asks for no answer. Here the silence itself would bring a truck at 16:00. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**11. D.** Money leaves in two ways, and the pay switch closes both. The tanks are still watched, and malt is still ordered. (A) brings a person in before a payment. It doesn't stop one that this person approves. (B) closes one of the two ways. A pub with empty barrels would still be paid on Saturday. (C) also keeps the money in. But then nobody would hear about a tank that gets too warm. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [What you will build](#what-you-will-build)

**12. C.** Mail 7 had passed its check at 21:04:10. After the stop, no new action was allowed, and the booking started nothing. (A) looks only at the time of sending. The stop holds at the next check, and mail 7 was past it. (B) reads the refusal as a missing test. Mail 8 was tried, and it was refused. (D) mistakes the plan for a fault. An event for a stopped worker is kept, so that a person can decide about it later. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [Key concepts](#key-concepts)

**13. D.** The pack must describe the worker that runs. That is 9c now, and the script can build its pack in the same way. (A) makes the pack true, but it takes a tested change away from the client only for a document. (B) mixes two versions, and nobody could build such a pack again. (C) is right when Wednesday's change can't touch the worker. New instructions can change what it does. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers). Read:* [The architecture](#the-architecture)

**14. B.** There are two days left for a test of two hours. After it, the startup can answer the whole question with proof, whatever the result is. (A) may well be true, but it claims a run that didn't happen. (C) is honest, and it is right when there is no time left. Here it leaves open what two hours can settle. (D) lets the client believe that B was forgotten, or that it passed. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers). Read:* [The rails](#the-rails)

**15. B.** The report is due by 20 June, and one copy still exists. Both facts belong in it, with the day on which the copy ends. (A) would be complete, but it comes three weeks after the promised day. (C) hides that four stores are empty already, and gives no date. (D) is right when no copy is left. The script's own list shows one. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers). Read:* [The rails](#the-rails)

**16. D.** From September, the worker proposes how much credit a private person gets. That is another kind of decision than one about a company, and the reading rests on companies only. (A) was true before as well, and the reading didn't rest on it. A clerk at the end doesn't change what is decided. (B) names one good reason for a new look. But this change comes first, and the model has nothing to do with it. (C) is right when only more companies come. The steps are the same, but the people they are about are not. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.3 Reading the Regulatory Risk). Read:* [The work, in order](#the-work-in-order)

**17. A.** Only setups 1 and 2 reach 95 percent. For 100 bills, setup 2 leaves 96 x $0.60 - $24 = $33.60, and setup 1 leaves 99 x $0.60 - $30 = $29.40. (B) would leave a little more than setup 2, $34.40, but it misses the 95 percent by one point. (C) has the best quality, but three more accepted bills bring $1.80, and the tries cost $6 more. (D) would leave the most, $36.60, but it misses the contract's 95 percent. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker). Read:* [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**18. D.** The year has 3,900 plans and costs 3,900 x $0.20 + 12 x $120 = $2,220. This offer brings $1,950 + $360 = $2,310. (A) brings $1,950. Nine quiet months don't pay for the computers. (B) brings $2,145, which is still $75 short. (C) brings $2,550. It loses nothing, but the client pays more than is needed. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker). Read:* [Your design call: what you promise](#your-design-call-what-you-promise)

</details>

## Submission checklist

- [ ] The stop switch, outside the runtime and read by `authorize` and intake, failing closed, holding every duty and pending wake while stopped and listing them for a person on restart, tested on both adapters
- [ ] `scripts/build-evidence-pack.ts` and `handover/evidence/`, rebuilt identically from the same commit, with the link check in CI
- [ ] `handover/TRUST.md` covering every topic in the brief, each answer linked to evidence or an honest no, with no certification claimed that you don't hold, and both crosswalks (OWASP agentic, NIST AI RMF) with an evidence link or "not covered" in every row
- [ ] `handover/risk.md` with your reading, your reasons and what would change it, marked for the client's lawyers to confirm
- [ ] `handover/RUNBOOK.md` and both drills on staging, with the time to stop and what was unclear
- [ ] `handover/PRICE.md`: cost per accepted close per company (idle cost included), your price, the contribution, and the margin if acceptance drops five points
- [ ] `DOES-IT-PAY.md` from Part II ([the final report](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/does-it-pay.md)) redone for the bricks: both workers, both runtimes, inference doubled, break-even, and a verdict the numbers support ("it doesn't pay yet", with evidence, passes)
- [ ] `handover/HANDOVER.md` with owners, your service terms and the client's exit; the handover test passed by someone who didn't build the worker, with what you fixed in `NOTES.md`
- [ ] Deployed as `bricks-step-20-<part>`, with live URLs in `NOTES.md`
- [ ] **Tenant isolation:** stopping or deleting one company touches no other company, tested; the cross-tenant suite passes on both adapters
- [ ] **Evals:** the stop suite (at least 11 cases) passes on both adapters on every run, and every earlier suite passes the gate unchanged
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call on what you promise, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-20-done` and pushed

## References

- Book: [Chapter 11, When the Worker Goes Wrong](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/), [Chapter 35, The Worker Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/), [Chapter 37, The Economics of Digital FTEs](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/)
- Book: [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/) and [The FDE 2027 Master Plan](https://agentfactory.panaversity.org/fde-2027-master-plan/), for what comes after this bootcamp
- [Worker Bricks](../docs/worker-bricks.md)

---

[← Step 19: Get Paid and Pay Through Agents](../step-19-get-paid-and-pay-through-agents/) · [Roadmap](../README.md#roadmap) · [Step 21: From Discovery to Adopted Outcome →](../step-21-discovery-to-adopted-outcome/)
