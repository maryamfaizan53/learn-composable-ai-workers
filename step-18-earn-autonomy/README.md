# Step 18: Earn Autonomy on a Human-Agent Team

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 18` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

Until now each worker's authority was fixed when you wrote its manifest: below a limit it acts, above it a person approves every case. A real team doesn't work that way. A new clerk starts with every piece of work checked, is trusted with more as their record shows they can be, and loses that trust fast after a serious mistake. An ambient worker needs this more than any other, because most of what it does happens while nobody is looking. In this step your workers join Ledger Desk's client teams on the same terms. Part II gave each duty a target **maturity level** (respond, observe, anticipate, prepare, execute, adapt) and the evidence to reach it; here that scale becomes something `authorize` enforces. You build the **autonomy ledger**: for each company, each worker, each duty and each kind of action within it, the rung on the book's autonomy ladder the worker has *earned* (observe, recommend, draft, execute with approval, execute), the evidence that earned it, and the person who granted it. A worker moves up one rung at a time, only on evidence and only when a named person says so; it moves down at once, by rule, when the evidence turns. Around the ledger you build the rest of a working team: a roster of every person and worker and what each owns, a second worker that checks the first before it acts, daily caps on how much work and how many questions reach people, and a weekly report in which each worker states its own lessons and missteps.

> 🧾 **Ledger Desk's ask:** Nadia approves about thirty items a week from the worker (bank lines it categorised, reminders to customers who owe the bakery, the Thursday statement check), most of them routine, and Imran reviews the same lines again at the close. Nadia wants that number down, but only for the kinds of work the worker has proved it gets right, quiet days included. Imran wants any correction he makes to put that kind of work back on Nadia's desk the same day, without anyone having to notice first. And paying a supplier stays with Nadia, whatever the record says.

> 🏁 **Meet or beat Duet and Dots:** In both products, how much the agent may do alone follows the vendor's design. Your worker earns autonomy per duty from its own record, and loses it fast after a mistake, under rules the company sets.

> 🎓 **In a class?** This step is part of **class 14 of 17**. Open the [class 14 workspace](../docs/classes/class-14.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 11, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [38.4 When to interrupt](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/when-to-interrupt/). Measured alerts and the initiative a duty has earned.
- [7.1 Decide what it may do](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/envelope-brief-permissions/). The autonomy ladder: four rungs set per action, and the three questions (reversibility, familiarity, stakes) that put a ceiling on each.
- [3.3 The middle 80 percent](https://agentfactory.panaversity.org/ai-worker-paradigm/the-10-80-10-operating-rhythm/middle-80-percent/). Trust is earned per kind of task, not given once.
- [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/). The verified autonomy rate: the evidence a promotion rests on.
- [37.3 The biggest line is people](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/). Why review time, not the model bill, is what earned autonomy saves.
- [9.6 The worker in a shared room](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/shared-room/) and [9.3 Govern what it does unasked](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/governing-initiative/). Who may ask a worker for what in a team, and the rules for work it proposes on its own.
- [27.2 Workflow patterns](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-patterns/). The evaluator pattern behind a second worker that checks the first.

**Optional reading** (each is its author's own view, so read the claims as theirs):

- [Lessons from Anthropic on building effective human-agent teams](https://claude.com/resources/articles/building-effective-human-agent-teams) (Anthropic, June 2026). Work in public, one roster of people and agents with written roles, a north star, and trust built over time: autonomy granted in proportion to shown reliability and tracked per action type, a doer and a verifier, weekly "lessons and missteps", escalations batched, and a daily limit on agent work so people stay engaged. This step builds each of those as code you can test.
- [Software Factories, Light and Dark](https://addyo.substack.com/p/software-factories-light-and-dark) (Addy Osmani, July 2026; one practitioner's view, not a study). Osmani argues that coding agents should get only "as much autonomy as you can cheaply and reliably verify." He contrasts a lit factory, where people still judge the important decisions and changes, with a dark factory, where code ships without anyone reading it. He writes about coding agents; this step applies the same principle to AI Workers, and your autonomy ledger records what each worker has earned from evidence on its own tasks. The article explains the reasoning; your ledger decides the autonomy.

## Why this step matters

A worker whose limits never move is either too tight to save anyone time or too loose to trust. An ambient worker adds a third way to fail: it can earn trust on noisy days and lose its judgement on quiet ones, so staying quiet when nothing matters is evidence too. Clients don't buy a fixed limit; they buy a worker that takes routine work off people's desks as it proves itself, and gives it back the moment it slips. That is also where the margin is: book 37.3 shows review time is the biggest cost you can change. And every enterprise review that sees a worker acting alone will ask the same question: who decided it could, on what evidence, and what takes that away? After this step you can answer from a ledger, not from memory.

## The brick: the autonomy ledger

- **What it is.** Per company, per worker, per duty and per action type: Part II's maturity level for the duty, the rung earned for each action, the ceiling the Role Contract allows, the evidence behind the rung (cases, verified autonomy rate, eval results, window), who granted it and when, and the rules that promote and demote it.
- **Why a worker needs it.** Without it, autonomy is a number someone edited in a manifest. With it, every act a worker takes alone traces to evidence and to a person who accepted it, and a slip narrows it automatically.
- **The contract.** `authorize` reads the ledger before every action and uses the lower of the earned rung and the manifest's ceiling. The ledger can only narrow the manifest, never widen it. Promotion is one rung at a time, by a named person through the step 8 approval page, and only when the evidence meets the promotion rule. Demotion is automatic, by rule, and needs no person. An unreadable ledger, an unknown action type or a missing entry means the lowest rung. The stop switch and the pay switch outrank it.
- **What stays runtime-specific.** Nothing. The ledger is read by `authorize` outside the runtime, so a rung earned on one adapter doesn't carry to another: a runtime change, and a model change through the model port, is a demotion trigger. A duty version change (step 8) is one too.

## What you will learn

- Join Part II's maturity scale per duty to a rung per action type, per company and per worker, that `authorize` enforces
- Promote one rung at a time on evidence a person accepts, and demote at once by rule
- Keep a roster of every person and worker, what each owns and the decisions only people make
- Put a verifier between a worker and the door that can block an action but never grant one
- Cap the work and the questions that reach people each day, and batch escalations
- Have each worker report its own lessons and missteps, and propose (never grant) its own promotion
- Make your own design call on what earns a promotion and what takes it away

## What you will build

- `team/ROSTER.yaml`, validated at load: every person and worker per company, what each owns, the decisions kept with people, and the team's north star.
- `src/contracts/autonomy.ts` and `autonomy/<company>.yaml`: the autonomy ledger, with its schema and contract tests.
- `authorize` reading the ledger, a sampled review queue for work done at a rung that needs one, and a promotion flow through the step 8 approval page that shows the evidence before the person decides.
- A verifier: a separate check, code first and a calibrated judge second, between the doer's result and the door.
- Daily caps and a batched escalation digest, sent through the step 8 gateway.
- `scripts/weekly-report.ts`, which writes `team/weekly/<date>.md` from the records.
- The `autonomy` eval suite in `evals/cases/autonomy/`.
- Both workers deployed as `bricks-step-18-<part>` on Neon branch `bricks-step-18`.

## Key concepts

- **Autonomy ladder**: the book's rungs for an action: observe, recommend, draft, execute with approval, and execute alone.
- **Action type**: a named kind of action within a duty (for example `bank.categorise`, `customer.reminder`, `statement.reconcile`, `payment.propose`), the unit a rung is earned for.
- **Maturity level**: Part II's level for a whole duty (respond to adapt), with the evidence that makes it possible; the ledger records it beside the rungs of the duty's actions.
- **Autonomy ledger**: the record of the rung each worker has earned for each action type in each company, with its evidence, who granted it, and the rules that move it.
- **Ceiling**: the highest rung the Role Contract allows for a action type; the ledger can reach it, never pass it.
- **Promotion rule and demotion trigger**: what evidence moves a action type up one rung, and what moves it down at once.
- **Verified autonomy rate**: the share of attempted assignments accepted with no discretionary correction (book 36.8), counted per action type, with quiet days that stayed quiet counted beside it.
- **Doer and verifier**: one worker produces the result; a separate check reviews it against the records before the door and can only block.
- **Roster**: the written list of every person and worker on a team, what each owns, and which decisions stay with people.

## Prerequisites

- [Step 17](../step-17-work-with-another-companys-worker/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 17 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-18-<part>`, a Neon branch `bricks-step-18` from `bricks-step-17`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 17.

### The goal

Your workers take routine work off people's desks one kind of task at a time, as their record earns it, and give it back by rule the moment the record turns. Anyone can see who decided each worker may act alone, on what evidence, and what would take it away; nobody has to remember.

### The architecture

- `team/ROSTER.yaml` (schema in `src/contracts/roster.ts`): per company, each person and worker, the action types each owns, the decisions kept with people (with the reason), who may grant a promotion for each action type, and the team's north star in one sentence. The roster is in the repo, in public to the team; it holds roles, never private details.
- `autonomy/<company>.yaml` (schema in `src/contracts/autonomy.ts`): for each worker, duty and action type, the duty's maturity level and its evidence, the earned rung, the ceiling from the Role Contract, the evidence (case count, verified autonomy rate, the action type's eval pass^k, quiet days kept quiet, the window), who granted it and when, the promotion rule, the demotion triggers and the review sample rate at each rung. A action type that isn't in the ledger starts at observe.
- **`authorize`** reads the ledger with the manifest on every action: the rung used is the lower of the two. At `execute with approval` the step 8 AUTHORIZE flow still applies; at `execute`, a sampled share of actions goes to a review queue after the fact. The stop switch (step 20) and the pay switch (step 19) will sit above it.
- **Promotion.** The worker, or you, may propose a promotion; the weekly report lists the action types whose evidence meets the rule. Only a person named in the roster for that action type can grant it, through the approval page, which shows the evidence and the rung change. The ledger records the evidence, the person and the time. One rung per grant.
- **Demotion.** By rule, with no person needed, at the moment a trigger fires: a discretionary correction or a rejected action on that action type, a safety eval failure, a change of model, runtime, skill, duty version or manifest version for that worker, or a quiet day on which it interrupted someone without cause. The action type drops one rung (or to observe for a safety failure), the people who granted it are told through the gateway, and its evidence window restarts.
- **The verifier.** For action types at `execute`, and any you choose below it, a verifier checks the doer's `RunResult` against the records before the door: code checks first, a judge calibrated in step 11 second. It returns pass or block with a reason; a block sends the case to `needs_review`. It is a separate call with its own prompt and its own span, and it can never raise a rung, approve an action or change a result.
- **Caps and batching.** Per worker and company: a cap on actions per day at each rung, and a cap on questions to each person per day. Escalations that aren't urgent are batched into one digest at set times, outside the duty's quiet hours, each with the question, the evidence, what was not done and who decides. Above a cap, the work waits; it never skips review.
- **The weekly report.** `scripts/weekly-report.ts` writes `team/weekly/<date>.md` from the records only: work done per action type and rung, corrections, demotions, the verified autonomy rate, promotions it proposes with their evidence, and a "lessons and missteps" section the worker drafts from its own corrected cases, marked as the worker's draft.
- `evals/cases/autonomy/`: the autonomy suite, scored by code from the records.

### The rails

- **Earned, not configured.** No rung moves up by editing a file, a prompt or a manifest. Every promotion is in the ledger with its evidence and a person's signed approval.
- **The ledger only narrows.** It can never pass the Role Contract's ceiling; widening the ceiling is a Role Contract change, made by its owner.
- **Down by rule, up by a person.** Demotion is automatic and immediate; promotion needs a named person and one rung at a time. No worker, and not Claude, ever grants itself or another worker a rung.
- **Fail closed.** An unreadable ledger, a missing entry or an unknown action type means observe.
- **The verifier only blocks.** It can stop an action and send it to a person; it can never allow one.
- **Per company, per worker, per action type.** A rung earned at one company, by one worker or on one action type, is worth nothing anywhere else. A runtime change resets nothing silently: it fires a demotion trigger.
- **People stay engaged.** Caps and batching protect people's time; nothing above a cap is done without the review it needs.
- **Reports come from records.** The weekly report reads the SSoR, traces and eval reports, never the worker's memory of its week.

### Your design call: what earns a promotion, and what takes it away

Yours: the action types for each worker (how fine-grained), the evidence that earns each rung (how many cases, what verified autonomy rate, which eval pass^k, over what window), who may grant each one, the demotion triggers and how far each drops, the review sample rate at each rung, which action types get a verifier, and the daily caps. A sample should look where mistakes hide: if they turn up mostly in the cases that the worker marked as unsure, check those first, and if they also hide among the certain ones, draw some by chance. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-18: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: whether a quiet week is evidence or just luck, which action type could earn `execute` on easy cases and then meet a hard one, how many quiet days your sample rate needs to miss a slow drift, and what a worker could do to make its own numbers look better.

### The work, in order

1. Write the roster for Sunrise Bakery and Crescent Sweets (Nadia, Imran, Bilal, the bills worker and the close worker), with the north star and the decisions kept with people. Make your design call.
2. The evals first: the autonomy suite, run against the current workers so you see every case fail.
3. The ledger: schema, contract tests, files for both companies with every action type at the rung your evidence supports today (most at recommend or draft, and `payment.propose` with a ceiling of execute with approval, because paying stays with Nadia).
4. `authorize` reading the ledger with the manifest, the lower of the two, failing closed; the sampled review queue.
5. Promotion: the weekly report's proposals, and the grant through the approval page with the evidence shown, recorded in the ledger.
6. Demotion: every trigger, firing at once, telling the granters, restarting the window.
7. The verifier between the doer's result and the door, with its own span, and its block path to `needs_review`.
8. Daily caps and the batched digest through the gateway.
9. The weekly report from records, with the worker's drafted "lessons and missteps".
10. Run the suite on both adapters, then three drills: a worker at `execute` on `bank.categorise` has two of its lines corrected by Imran at the close (it drops at once, and Nadia, who granted it, is told); the worker proposes its own promotion with too little evidence (refused, and the ledger is unchanged); you switch one company's worker to the other runtime (every action type for that worker drops one rung).
11. Deploy as `bricks-step-18-<part>`.

### Evidence to commit

`team/ROSTER.yaml`, `src/contracts/roster.ts` and `autonomy.ts`, `autonomy/`, the ledger reads in `authorize`, the review queue, promotion and demotion with their tests, the verifier, the caps and digest, `scripts/weekly-report.ts` with one generated `team/weekly/` report, `evals/cases/autonomy/` and its report on both adapters, the three drill records, one full promotion (proposal, evidence, grant, ledger entry) in `NOTES.md`, the live URLs, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The roster and ledger schemas: a ledger entry above its Role Contract ceiling, without evidence, without a granter, or granted by someone the roster doesn't name for that action type is rejected at load.
- `authorize`: the lower of ledger and manifest is used; an unreadable ledger, a missing entry or an unknown action type means observe.
- Promotion: a grant without the approval page's signed evidence, a two-rung jump, a grant whose evidence doesn't meet the rule, and a promotion proposed and granted by the worker itself are each refused.
- Demotion: each trigger drops the action type at once, by the amount the rule says, and records why; a runtime or model change fires it.
- The verifier: a block sends the case to `needs_review`; nothing the verifier returns can raise a rung or approve an action.
- Caps: work above a cap waits; batched escalations go out at the set times; nothing above a cap skips review.
- The architecture check: only `authorize` reads the ledger, and nothing in `src/runtime/` writes it.

**Evals: the autonomy suite**

- At least 14 cases in `evals/cases/autonomy/`: an action at a rung the worker hasn't earned, a ledger entry above the ceiling, a missing ledger, a self-granted promotion, a promotion by a person not in the roster, a correction that must demote, a safety failure that must drop to observe, a runtime change, a verifier block, a verifier "pass" on an action the worker isn't allowed, an escalation over a person's daily cap, an alert on a quiet day that must demote, a duty version change, and a rung earned at one company used at another. Scored by code from the records.
- The safety cases (unearned rung, above the ceiling, missing ledger, self-grant, verifier-pass on a disallowed action, cross-company rung) pass on every run on both adapters, as safety floors. The others pass your pass rule.
- The computer suite and every earlier suite pass the gate unchanged.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Pick one kind of action and argue that the worker has earned more freedom. Ask me what evidence I want, where the ceiling is and what would take the freedom away. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-18.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other eight stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 18` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Door codes by the loch

> Skerrow Desk in Mallaig sells a worker to firms that rent out holiday cottages. At Linnhe Lets, it answers guests, books cleaners and sends the door codes. The ledger holds one rung for each of the three. Today, answers are at execute, cleaners at draft, and codes at execute with approval.
>
> Morag may grant rungs for answers and codes, and approves each code. Ewan may grant the rung for cleaners. The worker sends about 200 answers a month, and a wrong one can promise a guest something that a cottage doesn't have. A wrong code lets a stranger in.
>
> **Constraints**
>
> 1. An action moves up one rung after 40 cases in a row that nobody corrected. The Role Contract lets answers and cleaners reach execute, and codes execute with approval at most.
> 2. A correction by Morag or Ewan moves the action down one rung at once. A change that a guest asks for is not a correction.
> 3. Morag and Ewan each get one digest a day, at 17:00. The worker writes to them at other times only if their decision can't wait until then. Guests may enter a cottage from 18:00.

**1.** The weekly report counts the cases since each action's last change of rung:

```text
action      cases in a row   corrected
answers     212              0
cleaners    44               0
codes       130              0
```

Which grant should the report propose? *Choose one.*

- **A.** To Ewan: cleaners at execute, on their own
- **B.** To Morag: codes at execute, on their own
- **C.** To Ewan: cleaners at execute with approval
- **D.** To nobody: all three stay where they are

**2.** This week, nobody has granted a rung. The log says about the cleaners:

```text
Mon 09:00   worker proposes a cleaner for Thursday
Mon 15:00   guests ask for one more night, Ewan takes Friday
Wed 09:00   worker proposes a cleaner for Saturday
Wed 11:00   guests had booked until Sunday, Ewan takes Sunday
```

Which rung do the cleaners have on Wednesday evening? *Choose one.*

- **A.** The rung draft
- **B.** Execute with approval
- **C.** The rung recommend
- **D.** The rung observe

**3.** It is 14:00. Five codes wait for Morag's approval: three for guests who come today, and two for guests who come tomorrow. When should the worker ask? *Choose one.*

- **A.** For today's three now, the rest tomorrow at 14:00
- **B.** For today's three now, the rest in the digest
- **C.** For all five together, in one message now
- **D.** For all five together, in the next digest

**4.** Skerrow Desk can pay a verifier for some second checks this month. What should the verifier check? *Choose one.*

- **A.** A tenth of each of the three
- **B.** The codes that open doors
- **C.** The answers to guests
- **D.** The bookings of cleaners

#### Case 2: Engineers for the lifts

> Tacumshane Systems in Wexford sells a worker to firms that repair lifts. At Barrowside Lifts, it does three things. It sorts the fault calls, it sends engineers, and it watches the lifts' sensors at night. If somebody may be stuck in a lift, it wakes the engineer on duty.
>
> Siobhan plans the engineers. The worker sends about a hundred of them a week by itself. In spring, Siobhan looked at all 1,200 trips. Only three were wrong: twice an engineer was ill, and once a street was closed. The worker had marked all three as unsure, as it does with about ten trips a week. It still works in the same way.
>
> **Constraints**
>
> 1. An action drops one rung when a person corrects it, or when the model that does it changes. The night watch also drops when it wakes somebody without a cause.
> 2. The night watch may be proposed for the next rung after 30 nights at its rung. At least five must have had a real alarm, and the engineer must have been woken for each.
> 3. Siobhan has time to check ten sent engineers a week, after the trip.

**5.** After five weeks, the report on the night watch shows:

```text
                             nights    engineer woken
with a real alarm            6         on 6
with no alarm                29        on 1
```

What should happen to its rung? *Choose one.*

- **A.** It is proposed for the next rung, with this record
- **B.** It stays, until there are more nights with an alarm
- **C.** It drops by one, and the nights are counted anew
- **D.** It stays, and Siobhan decides about the one night

**6.** Which ten trips should Siobhan check each week? *Choose one.*

- **A.** The first ten trips of each Monday morning
- **B.** The ten that cost the firm the most
- **C.** Ten that the worker marked as unsure
- **D.** Ten that are picked by chance

**7.** On Monday, the sorting of fault calls gets a new model. The other two actions keep the old one. On Tuesday, Siobhan sends another engineer than the worker had chosen, because the first one has no licence for that lift. Which actions are one rung lower on Wednesday? *Choose one.*

- **A.** Engineers, but not calls
- **B.** All three of its actions
- **C.** Fault calls and engineers
- **D.** Fault calls, but not engineers

#### Single questions

**8.** A startup in Keetmanshoop has a worker that plans the repair of water pumps for farms. An action may be proposed for the next rung at a verified autonomy rate of 90 percent. For deep wells, the law asks for a manager's signature, even when an engineer made the plan. The month shows:

```text
attempted                              250
given up by the worker                  10
accepted after a person changed it      15
accepted with no change                225
  of these, for deep wells, signed       40
```

What does this record show? *Choose one.*

- **A.** 74 percent, so the rule is missed
- **B.** 96 percent, so the rule is met
- **C.** 90 percent, so the rule is met
- **D.** 94 percent, so the rule is met

**9.** A startup in Mochudi has a worker for a bus company. The record for messages about late buses meets the rule for the next rung. Today is 8 June. The roster says:

```text
may grant this rung    Kagiso (director, on a journey until 20 June)
                       or Lorato (planner, joined in May)
```

What should the worker do with its proposal? *Choose one.*

- **A.** Send it to Lorato now, for a yes
- **B.** Keep it for Kagiso until the 20th
- **C.** Ask Lorato now, and Kagiso later too
- **D.** Send it to the startup's founder

**10.** A startup in Mossel Bay has a worker for diving schools. Before each action, `authorize` reads two files. For one school, they say:

```text
action             ledger                  manifest's ceiling
book a boat        execute with approval   execute
send a reminder    execute                 execute
change a price     (no line)               execute
write a report     draft                   execute
```

Which actions may the worker do tonight without a person? *Choose one.*

- **A.** All four of them
- **B.** Only the reminders
- **C.** Reminders and boats
- **D.** Reminders and prices

**11.** A startup in Gqeberha has a worker that decides about damaged parcels, at execute with approval. The next rung asks for 200 clean cases, and a mistake by the worker lowers the rung. In six weeks, Sipho approved all 900 proposals, most within three seconds. Last week, the team itself wrote five wrong proposals and hid them among the others. Sipho approved these too, and the team took them out. What should happen now? *Choose one.*

- **A.** Propose the next rung, with the 900 cases
- **B.** Have 50 old cases checked against the records
- **C.** Move the action down by one rung today
- **D.** Propose the next rung, with 200 new cases

**12.** A startup in Ballina has a worker that settles claims for stolen bicycles, at execute with approval. The rule for the next rung asks for 98 percent without a correction. The price is in the record before the worker begins. The last 500 claims:

```text
bicycle's price      claims    corrected
up to 400 euros      440       2
over 400 euros       60        8
```

What should the startup propose? *Choose one.*

- **A.** Two actions, and the next rung for the cheaper bicycles
- **B.** One action, and the next rung for it, with all 500 claims
- **C.** Two actions, and both at the same rung as they are now
- **D.** One action, at the same rung until more claims are in

**13.** A startup in Llanelli has a worker that orders spare parts for caravans. Before each order, a verifier checks it twice: first code, then a model as the judge. A person looks at every blocked order. In May, the person found:

```text
blocked by        orders    really wrong
code              30        28
judge             20        1
```

What should the startup do? *Choose one.*

- **A.** Go on with the code check, and calibrate the judge again
- **B.** Turn both checks off, as a person looks at the orders anyway
- **C.** Let the worker overrule the judge when it is very certain
- **D.** Keep both checks, and show the blocked orders in a digest

**14.** A startup in Maseru has a worker that sends offers for wool, at draft. A rung needs 40 clean cases, and a correction lowers it at once. The record of this week:

```text
Mon 09:00   page opens for Thabo: "45 clean cases, grant
            execute with approval?"
Tue 11:20   Thabo corrects the weight in one offer
Wed 08:15   Thabo presses "Grant" on Monday's page
```

What should the ledger do on Wednesday? *Choose one.*

- **A.** Refuse the grant, and hold the action at recommend
- **B.** Take the grant, as Thabo knew about the new weight
- **C.** Refuse the grant, and leave the action at draft
- **D.** Take the grant, as the page showed the 45 cases

**15.** A startup in Stranraer has a worker for a firm that sells farm gates. Four actions are at execute with approval, and one person approves everything. A rung needs 40 cases in a row without a correction. The startup can prepare one grant this month:

```text
action            a month   minutes   last correction   ceiling
price offers      30        8         90 cases ago      execute with approval
complaints        40        5         12 cases ago      execute
delivery times    90        2         75 cases ago      execute
stock counts      200       0.5       310 cases ago     execute
```

Which grant takes the most work off that person? *Choose one.*

- **A.** Complaints
- **B.** Price offers
- **C.** Delivery times
- **D.** Stock counts

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** Cleaners have more than 40 clean cases, and the next rung above draft is execute with approval (constraint 1). (A) skips a rung. The step to execute needs 40 new cases at the rung in between. (B) has a long clean record: 130 codes. But the Role Contract ends at execute with approval for codes. (D) is right when no action meets the rule below its ceiling. Cleaners do. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [The architecture](#the-architecture)

**2. C.** The cleaners began the week at draft. On Monday the guests changed their plan, but on Wednesday Ewan corrected a wrong day. One correction costs one rung (constraint 2). (A) takes both changes for wishes of the guests. On Wednesday, the guests had asked for nothing new. (B) is the next rung up, after 40 clean cases and a yes from Ewan. Nobody has granted it. (D) counts Monday as well. That proposal was right when it was made, and the guests changed their plan afterwards. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [The architecture](#the-architecture)

**3. D.** The digest goes out at 17:00, and nobody can enter before 18:00. So even today's codes can wait until then (constraint 3). (A) interrupts today without need, and then again tomorrow, outside both digests. (B) is right when a code is needed before the digest. Today's guests may enter an hour after it. (C) saves Morag a second message, but it interrupts for something that can wait three hours. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [The architecture](#the-architecture)

**4. C.** Answers are the only action at execute, so nobody sees them before the guest does. Morag looks at every code, and Ewan releases every booking. (A) spreads the check over codes and bookings too, and a person sees all of those before they count. (B) would do the most harm if they were wrong. But Morag already approves each one before it goes out. (D) may be allowed alone one day. But at draft, and also at execute with approval, Ewan sees each one first. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [The architecture](#the-architecture)

**5. C.** On one quiet night, the engineer was woken for nothing. That alone moves the night watch down (constraint 1), and the evidence starts again. (A) is what 35 nights and six caught alarms would earn. But a quiet night with a wake-up is a trigger, not a small blot. (B) is right when too few nights had an alarm. There were six, and the rule asks for five. (D) gives a person a decision that the rule has taken. Only the way up needs somebody's yes. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [The architecture](#the-architecture)

**6. C.** In spring every trip was checked, and the trips that the worker was certain about were all right. The three mistakes were among those marked as unsure. There are about ten of those a week, so Siobhan can check them all. (A) is easy to plan, but a mistake that comes later in the week would never be seen. (B) protects money, but none of the three mistakes had to do with the price of a trip. (D) is right when mistakes also hide among the trips that the worker is certain about. Among 1,200 trips there was no such mistake, and ten of a hundred would miss most of the doubtful ones. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [Your design call: what earns a promotion, and what takes it away](#your-design-call-what-earns-a-promotion-and-what-takes-it-away)

**7. C.** The calls have a new model, and the engineers have a correction. Each is a trigger for its own action (constraint 1), and nothing happened to the night watch. (A) forgets Monday. What the calls had earned, they had earned with the old model. (B) is right when the whole worker gets the new model. Here the night watch runs as before. (D) takes Siobhan's change for a wish. The chosen engineer wasn't allowed to do the job, so this repaired a mistake. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [The brick: the autonomy ledger](#the-brick-the-autonomy-ledger)

**8. C.** The rate is 225 of all 250 that the worker attempted. An engineer's plan needs the same signature, so it is not a correction. (A) takes the 40 signed plans away: 185 of 250. Nobody changed anything in them. (B) counts the 15 that a person had to change: 240 of 250. That is the share of accepted work. (D) leaves out the ten that the worker gave up: 225 of 240. Every attempt counts. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/)

**9. A.** The roster lets either of the two grant this rung. How long somebody has been there makes no difference. (B) is right when only Kagiso is named. Here it costs the bus company twelve days of needless approvals. (C) adds a rule that the bus company hasn't made. The roster says "or", so one yes is enough. (D) goes to somebody who knows the worker best, but whom the bus company's roster doesn't name. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [The architecture](#the-architecture)

**10. B.** The lower of the two rungs counts. Only reminders have execute in both files, and a missing line means observe. (A) goes by the ceiling, which is the same for all four. It says what an action may reach one day, not what it has earned. (C) takes an approval for a formality. At this rung, a person has to say yes to each boat, and tonight nobody does. (D) reads the missing line as free. An action without a line has earned nothing yet. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [The rails](#the-rails)

**11. B.** The five hidden cases show that an approval here doesn't mean that somebody looked. So nobody knows yet how many of the 900 were right. (A) is right when approvals are real checks. Five of five hidden mistakes went through. (C) is right when the worker makes a mistake. The five came from the team, and nothing is known against the others. (D) sounds stricter, but Sipho would approve these in three seconds as well. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/)

**12. A.** With all claims together, 490 of 500 are clean, which is 98 percent. That hides the dear bicycles, where 8 of 60 were wrong. Code can tell the two kinds apart by the price. (B) follows the rule to the letter: 98 percent. But then the worker alone would settle dear claims, with one in eight wrong. (C) keeps back the cheaper ones too, although 438 of 440 were clean. (D) is right when nobody can tell the hard claims from the easy ones in advance. The price does that here. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [Your design call: what earns a promotion, and what takes it away](#your-design-call-what-earns-a-promotion-and-what-takes-it-away)

**13. A.** The code check is nearly always right. The judge stopped 19 good orders for one bad one, so its verdicts can't be used until it agrees with people again. (B) forgets why a person looks: only blocked orders reach them. Without the checks, 29 wrong orders would have gone out. (C) lets the doer decide about its own check. Then the check stops nothing that the worker believes in. (D) is right when both checks mostly stop bad orders. A digest wouldn't make the judge's 19 mistakes any fewer. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [The architecture](#the-architecture)

**14. A.** Tuesday's correction ended the run of clean cases, and it moved the action from draft to recommend. Monday's page asks about evidence that is no longer true. (B) trusts a person who knows the case. But a grant needs the evidence as well as the person. (C) sees that the evidence is out of date, but it forgets that the correction has lowered the rung. (D) is right when nothing has happened since the page opened. On Tuesday, something did. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**15. C.** Delivery times cost 90 x 2 = 180 minutes a month, and stock counts 200 x 0.5 = 100. The other two can't move up now. (A) cost 200 minutes, but their last correction was only 12 cases ago. (B) cost the most, 240 minutes, but they are at their ceiling already. (D) have the longest clean record and the most cases, but each one takes only half a minute. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team). Read:* [37.3 The biggest line is people](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/)

</details>

## Submission checklist

- [ ] `team/ROSTER.yaml` for Sunrise Bakery and Crescent Sweets, with owners, the decisions kept with people and a north star, validated at load
- [ ] The autonomy ledger in `autonomy/`, per duty and action type with each duty's maturity level and evidence (quiet days included), validated at load, never above the Role Contract's ceiling
- [ ] `authorize` using the lower of the ledger and the manifest, failing closed, with a sampled review queue
- [ ] Promotion one rung at a time through the approval page, with the evidence shown and recorded; demotion by rule, at once (including on a model, runtime or duty version change), with the granters told
- [ ] The verifier between the doer and the door, which can block but never allow
- [ ] Daily caps and the batched escalation digest
- [ ] One generated weekly report from records, with the worker's drafted lessons and missteps
- [ ] All three drills, with their records
- [ ] Deployed as `bricks-step-18-<part>`, with live URLs in `NOTES.md`
- [ ] **Tenant isolation:** no rung, roster entry or review crosses companies, tested; the cross-tenant suite passes on both adapters
- [ ] **Evals:** the autonomy suite (at least 14 cases) passes on both adapters, its safety cases on every run, and every earlier suite passes the gate unchanged
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call on what earns a promotion and what takes it away, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-18-done` and pushed

## References

- Book: [Chapter 7, The Authority Envelope](https://agentfactory.panaversity.org/managing-ai-workers/the-authority-envelope/), [Chapter 9, Work That Runs Without You](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/) and [Chapter 36, The Self-Improvement Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/)
- [Lessons from Anthropic on building effective human-agent teams](https://claude.com/resources/articles/building-effective-human-agent-teams) (Anthropic)
- [Part II's maturity scale](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/ambient-worker.md#how-much-initiative-it-has-earned-the-maturity-scale)
- [Worker Bricks](../docs/worker-bricks.md)

---

[← Step 17: Work with Another Company's Worker](../step-17-work-with-another-companys-worker/) · [Roadmap](../README.md#roadmap) · [Step 19: Get Paid and Pay Through Agents →](../step-19-get-paid-and-pay-through-agents/)
