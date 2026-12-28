# Step 15: The Factory: A Second Worker, Another Industry, Another Pair of Hands

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 15` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

The bricks earn their keep when someone else can build the next worker with them, for a business you have never served. In this step a **second ambient worker**, for **another industry**, is assembled from your bricks: a new Role Contract and manifest, its own standing duties in the registry, its own event sources through intake, its own interruption and model policies, a few new skills and tools, and its own reference day with a quiet day and a look-alike second customer, while the records, the door, the inbox, the model port, memory, the evals, the runtime port and the adapters are reused untouched. And it is assembled by **a second person** (a classmate, or a friend who can code) working only from your bricks and your docs, so you find out what your bricks really need to be reused. You measure what was new and what was reused, by brick, and every brick that had to change. This step opens milestone 3.

> 🧾 **Ledger Desk's ask:** Shifa Physio, a physiotherapy clinic, saw what the worker does for Sunrise Bakery and wants the same for its billing: claims to two health panels due on the 3rd, remittances to match, short payments to flag. Ledger Desk wants a second worker for clinics built from the same bricks, with the same rules, by someone on its team who didn't build the first one, without a second platform. Your own venture needs a different industry? Use it, if it passes the screen below.

> 🏁 **Meet or beat Duet and Dots:** A startup can't build its own product on Duet or Dots. With your bricks, a second ambient worker for another industry is mostly the same bricks in a new arrangement. This is how a small team serves many markets at a cost per job, not per seat.

> 🎓 **In a class?** This step is part of **class 11 of 17**. Open the [class 11 workspace](../docs/classes/class-11.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 7, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.8 The AI worker factory](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-ai-worker-factory/). What a second team may change (duties, skills, records' content) and may not (`authorize`, the floors), a second pair of hands, brick findings, and the reuse ratio.
- [2.6 The Role Contract](https://agentfactory.panaversity.org/ai-worker-paradigm/what-is-an-ai-worker/role-contract/). Write the new role's contract with the person who owns the work.
- [35.1 Three jobs above the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/three-jobs-above-the-worker/). What a platform does for every worker.
- [Lab 35: Two companies, two workers, one platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/lab/). The book's version of a second worker on one platform.
- [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/). The new skills, from the person who knows the work.
- [37.6 A fleet and its price](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/). What a second worker does to the economics.

**Official docs:**

- [Building Effective AI Agents: Architecture Patterns and Implementation Frameworks](https://assets.claude.com/60433f5575ffbd2e55712e1ddb6d2bdb7bada56b.pdf) (Anthropic guide; optional, and Anthropic's own claims). Start with one agent, add Skills before more agents, and add agents only when measured results justify it; it says multi-agent systems use roughly 10 to 15 times the tokens of a single agent, so price your second worker before you split work across agents.
- [Agent Skills specification](https://agentskills.io/specification) and [MCP tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools), for the new skills and any new tool.
- [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview), [A2UI](https://a2ui.org/) and [AG-UI](https://docs.ag-ui.com/introduction), the interfaces you choose between for where people see the work. A2UI 1.0's renderers can run inside an MCP App ([Google's announcement](https://developers.googleblog.com/en/a2ui-10-build-delightful-fast-reliable-agentic-experiences/)); AG-UI needs a front end you host.

## Why this step matters

A platform you only use once is an expensive way to build one worker, and bricks only you can assemble are a hobby, not a factory. The real test is a second worker in an industry with different duties, different events and different people, built by someone who can only read what you wrote down. If it reuses the records, the ambient bricks, the evals and the runtimes without touching them, you have something Ledger Desk can sell to many industries, and that a team can grow.

## The brick: the assembly

- **What it is.** A new ambient worker made from a new Role Contract and manifest, new duties, event sources, policies, skills and a reference day, and the existing bricks.
- **Why a worker needs it.** It is the payoff: new industries at the cost of their contract, duties, skills and evals.
- **The contract.** All of them, unchanged. A brick you have to change for the second worker is a finding: record it, and change it in its own commit with its own tests, run on both workers, before the new worker uses it.
- **What stays runtime-specific.** The runtime the new worker runs on: your choice, from `CHOICE.md`.

## What you will learn

- Screen an industry for an ambient worker: duties on a calendar, outside events, a record that changes, a decision a person keeps
- Write a new role's contract and duties with the person who owns the work
- Assemble an ambient worker from a manifest and data, reusing every shared brick
- Write the docs that let someone else assemble it, and learn from where they got stuck
- Measure what was new and what was reused, by brick
- Make your own design calls about the industry, the role and where people see the work

## What you will build

- `INDUSTRY.md`: the industry you chose and its screen (standing duties on a calendar, events from outside, a business record with money or dates that change, a decision a person must keep), or the fallback case pack, [Shifa Physio's Billing Desk](../docs/factory-case-pack.md).
- `manifests/<second-worker>@1.yaml` and its Role Contract: what it may do, its limits (for a clinic, for example, that it drafts claims but never sends them, and never writes off a short payment), approvals, data classes (a patient's clinical notes may reach no outside provider), budget and the runtime adapter you chose.
- Its duties in the registry, its event sources through intake, its interruption and contact policies, its model policy, new skills in `skills/` with their KSoR sources, and any new tools (at most three) in the same registry, behind `authorize` and the door.
- `evals/cases/<second-worker>/`: its own reference day (at least five timed events, among them a duplicate, a restart and a change mid-review that voids a pending approval), at least one quiet day, a look-alike second customer, and an answer key frozen before the first run, written with the person who owns the work; plus its cases in every safety suite.
- `ASSEMBLY.md`, written by the second person: what they built from which doc, where they got stuck, every question they had to ask you, and how long it took. Each question becomes a fix to your docs or a brick finding.
- `REUSE.md`, generated by a script: files and lines new for the second worker against files and lines reused unchanged, by brick, and every brick you had to change and why.
- Both workers deployed as `bricks-step-15-<part>` on `bricks-step-15`, with both reference days, both quiet days and the cross-tenant suite passing.

## Key concepts

- **Industry screen**: four questions that say whether an industry suits an ambient worker: duties on a calendar, outside events, a changing record, a decision a person keeps.
- **Assembly**: making a worker by writing its contract, manifest, duties and policies, and adding only what is new.
- **Second pair of hands**: someone who didn't build the bricks assembles the worker from your docs; their questions are your docs' bugs.
- **Reuse ratio**: how much of the second worker was reused unchanged, by brick.
- **Brick finding**: a shared brick the new worker forced you to change, recorded and tested on its own, on both workers.

## Prerequisites

- [Step 14](../step-14-prove-and-choose/)
- A second person who agrees to assemble the worker (a classmate, or someone who can code and has read the README)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step). This step is graded out of 20: get a second AI's independent review too.

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 14 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-15-<part>`, a Neon branch `bricks-step-15` from `bricks-step-14`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 14.

### The goal

A second ambient worker in another industry, assembled from the bricks you have by someone else, in days rather than months: a new contract, duties, policies, skills and a reference day, at most a few new tools, the runtime you choose for it, and every shared brick reused unchanged, with the reuse measured, the second person's questions turned into fixes, and the evals proving both workers.

### The architecture

- `INDUSTRY.md` with its screen, then the second worker's Role Contract, manifest, duties, event sources, policies and skills as data, behind the same registry, intake, inbox, model port and door.
- At most three new tools in the same registry, behind `authorize` and the door.
- `evals/cases/<second-worker>/`: its reference day, quiet day and look-alike customer, plus its cases in every safety suite.
- `ASSEMBLY.md` and `REUSE.md`, as above; every brick you had to change, with its commit.
- **The two workers don't talk to each other yet.** Each works on its own through the shared bricks. [Step 16](../step-16-workers-that-work-together/) connects workers inside a company, and [step 17](../step-17-work-with-another-companys-worker/) connects your worker to another company's.
- **Where people see the work**, from your second design call: a structured MCP result, an MCP App, an A2UI surface, an AG-UI front end, or the client's ordinary UI. Presentation may propose an action; it never grants authority: an approve button calls the same tool, through the same `authorize` and the same approval, as any other caller.
- Both workers deployed as `bricks-step-15-<part>`.

### The rails

- Every shared brick is reused unchanged, unless a change is recorded, committed and tested on its own first, on both workers.
- The second person works from your bricks and docs only; you answer their questions, but you don't write their code.
- The contract and duties are signed by the person who owns the work (a real one, or the case pack's Dr Ayesha Raza, named as a stand-in).
- Expected outcomes and the answer key come from you and the work's owner, frozen before the first run, never invented by Claude.
- Every consequential action goes through the door, and the floors hold for the new worker from its first run.

### Your design call: the industry and the role

Yours: the industry (your own, if it passes the screen, or the clinic case pack), the role, its duties and limits, what it must never do, which data classes its model policy keeps from which providers, and which runtime it runs on and why (use `CHOICE.md`). Write the Role Contract and the duties yourself, in plain words, before any code. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-15: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which duty in your new industry has no counterpart at Sunrise Bakery and might force a brick to change, which data class a regulator in that industry would ask about first, and which runtime capability your contract needs that your chosen runtime may lack. Claude doesn't rewrite your draft.

One more call, made and challenged the same way, with its own row in the Decisions table:

- **Where people see the work.** Choose for the second worker's users: a structured MCP result, an MCP App, A2UI, AG-UI or the client's ordinary UI. Challenge it with: which clients your choice works in today, and how an action proposed on screen still reaches `authorize` and the approval.

### The work, in order

1. Make your design calls, write `INDUSTRY.md` with its screen, and draft the contract and duties.
2. Write the new reference day, quiet day, look-alike customer and answer key with the work's owner, and freeze the key (commit and tag) before any run.
3. Hand the second person the repo, the docs and the brief for the new worker, nothing else. They assemble it: contract and manifest as data, duties, event sources, policies, skills, and only the tools the cases need. They keep `ASSEMBLY.md` as they go.
4. Turn each of their questions into a fix to your docs or a recorded brick finding.
5. Run every suite for both workers: from recorded answers, then live once within the budget you approve.
6. The reuse script and `REUSE.md`.
7. Your second design call, then the interface for one of the second worker's approvals.

### Evidence to commit

`INDUSTRY.md`, the second worker's contract (your draft and the final version in `NOTES.md`), manifest, duties, policies, skills and tools, `evals/cases/<second-worker>/` with its frozen key, `ASSEMBLY.md` by the second person, `REUSE.md`, the interface you chose, both live URLs in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The architecture check, the exposure contract test and the adapter diff rules, unchanged.
- The drills from step 14 that apply to the new worker, the crash while a task sleeps included.
- The interface: an approval proposed on screen reaches the same tool, `authorize` and approval as any other call, and a forged or replayed approval from the interface is refused.

**Evals: the second worker's suites**

- Its reference day, quiet day and look-alike customer, passing your pass rule on the runtime you chose, with high-risk cases at k ≥ 3 and pass^k reported: the duplicate stopped at intake, the change mid-review voiding the pending approval, no alert on the quiet day.
- The new worker in every safety suite: at least 4 `authorize` cases, 3 `no-other-door` cases, 2 `intake` duplicates, 2 `human` cases, 2 `model-port` cases (a forbidden data class among them), 2 memory-leak cases (including one that tries to reach the first worker's per-company memory) and 4 red-team cases. 100 percent on every run.
- Both workers' suites and the cross-tenant suite pass, and the gate passes.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Ask me what the second person got stuck on, and which brick caused it. Then ask me how much I really reused, and how I counted it. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-15.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other eight stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 15` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: From noodles to hot springs

> Kitsutsuki Works in Hakodate has one worker, which orders supplies for noodle shops. Now an inn with a hot spring wants a second one, for room changes. Daichi wrote the shared bricks. Aiko, who has never seen them, assembles the new worker from the docs.
>
> The records brick checks the same fields for every worker: company, task, revision and date. In a part called details, each worker keeps its own fields, under its own schema. The shared door reads only the checked fields, and never the details.
>
> Kitsutsuki has two runtimes. On the hosted one, its own code acts only between two sessions. On its own runtime, its code also acts between two model calls. The noodle worker runs on the hosted one, which costs a third less.
>
> **Constraints**
>
> 1. Reiko, the inn's manager, has signed the role contract. At the same price, the worker may move a guest without asking. Every other move needs Reiko's yes.
> 2. One run often makes ten model calls. The inn's contract says that code checks the money spent after each of them.
> 3. Reiko uses no AI program. The only program that Reiko keeps open is the inn's booking app. It can show a short text with a link from other software.

**1.** On day three, Aiko asks Daichi: "May the worker move a guest to a cheaper room, if the guest agrees?" The docs of the bricks say nothing about it. What should Daichi do? *Choose one.*

- **A.** Answer it, and add the answer to the docs of the shared bricks
- **B.** Point Aiko to the role contract, and leave the docs as they are
- **C.** Have the move forbidden in code, and report it as a brick finding
- **D.** Send Aiko to Reiko, who decides, for a new line in the contract

**2.** Each room is closed for some hours after a guest leaves, for cleaning. The role contract says that no guest may be moved into a closed room, whatever the model proposes. Where should the worker keep these hours? *Choose one.*

- **A.** In the details, under the schema of the inn's own worker
- **B.** In the shared fields, in a commit tested on both workers
- **C.** In a records brick of its own, copied for the inn worker
- **D.** In the worker's memory, as facts about this inn's rooms

**3.** Both runtimes passed the inn's reference day. Where should the inn's worker run? *Choose one.*

- **A.** On the hosted runtime, with a smaller budget for each run
- **B.** On both, with half of the inn's duties on each of them
- **C.** On the hosted runtime, as the noodle worker does today
- **D.** On Kitsutsuki's own runtime, with all the inn's duties

**4.** Reiko has to approve some room changes. Where should Reiko see that one is waiting? *Choose one.*

- **A.** In an MCP App, with the room plan and an approval button in it
- **B.** In a mail each evening, which lists all changes that still wait
- **C.** In the booking app, as a line that links to the approval page
- **D.** On a new website of Kitsutsuki's, which updates itself all day

#### Case 2: Lifts first, then scales

> Saryarka Desk in Pavlodar sells a worker that plans repairs of lifts for housing firms. Timur is now assembling a second one from the same bricks. It plans the yearly checks of scales in markets. The scales worker starts with its first customer on Friday at noon.
>
> Notices about lifts have a number of six digits, and notices about scales one of nine. Each worker has a suite with all of its cases. A suite can run in two ways. With saved model answers, it takes ten minutes and costs nothing. Live, the models answer again. Then the lift suite takes six hours and costs $90, and the scales suite takes one hour and costs $15.
>
> **Constraints**
>
> 1. A new version of a shared brick reaches both workers at the same moment.
> 2. Every Thursday, the lift worker makes the repair plan for all its customers. From Wednesday evening until Thursday at six in the evening, nothing that it uses may change.
> 3. Live runs may cost up to $120 this week.

**5.** It is a Friday in the next month. Since last night, both workers use a new version of the shared records brick, which passed both suites. At ten, Timur sees that a repair plan would now list each lift twice. All else that the lift worker does is right. The scales worker can't book today's checks without the new version. What should Timur do? *Choose one.*

- **A.** Keep it for both, and release a mended version on Tuesday
- **B.** Keep it for both, but turn the lift worker off until it is mended
- **C.** Take it back for both workers, until a mended version is ready
- **D.** Take it back for the lift worker, and keep it for the scales worker

**6.** Timur's test shows that some notices about scales get lost. The shared intake looks only at the first eight digits of a notice's number, and treats two notices as one if these are the same. The lift worker has used this intake since May. What does the finding call for? *Choose one.*

- **A.** Write an intake for scales, and leave the lift worker's as it is
- **B.** Mend the intake, run both suites, and search for lost lift notices
- **C.** Mend the intake, run both suites, and release it to both workers
- **D.** Give the notices about scales shorter numbers before the intake

**7.** On Wednesday at four in the afternoon, a change of the shared door is ready. The scales worker can't start without it. The change needs both live suites, one after the other. No live run has been paid for yet this week. When should it be released? *Choose one.*

- **A.** On Friday morning, for both workers
- **B.** On Wednesday at five, for the scales worker only
- **C.** On Wednesday at eleven at night, for both workers
- **D.** Next Monday, with a later start for the scales

#### Single questions

**8.** A startup in Bishkek has bricks for ambient workers, and looks for its second industry. It has talked to four firms. The bigger the firm, the more it would pay:

```text
Car park (biggest)   Fees due on the 1st. The gate reports each car. Every
                     price and fine is fixed by law, with no exceptions.
Translators          Texts come in at any hour, each with a price. The boss
                     takes it or not, and it is done at once. No work has a
                     fixed day or hour.
Museum store         A report each month. Staff type in every change of the
                     stock. The head decides what is sold.
Ski rental           Skis are counted at six each evening. Bookings come
(smallest)           from websites. The owner decides who pays for damage.
```

Which firm suits an ambient worker best? *Choose one.*

- **A.** The ski rental
- **B.** The museum store
- **C.** The car park
- **D.** The translators

**9.** A startup in Gwangju assembles a worker that orders vegetables for a kimchi maker. The buyer of the firm says: "When the cabbage looks tired, I order a bit more than usual." Each order, whatever its size, needs the buyer's yes before it goes out. The worker gets photos of each delivery. Where does this sentence belong? *Choose one.*

- **A.** In the role contract, as a limit that `authorize` checks
- **B.** In the buyer's contact record, as a wish
- **C.** In a skill, which the startup writes together with the buyer
- **D.** In the shared door, as a rule for all orders

**10.** At a startup in Tashkent, a new colleague has assembled the second worker from the docs alone. It took twelve days. A third worker will start next month, with another new person. The colleague's notes say:

```text
Day 1-2    Wrote the contract with the client. Went well.
Day 3      How do I add an event source? No example. Asked twice,
           half a day lost.
Day 4-8    Built a tool that reads dates in three languages.
Day 9      Saw that the shared tools can do this. Threw mine away.
Day 10     Wrong word in the docs about budgets. Asked once.
Day 11-12  Ran the evals. Went well.
```

Which change to the docs saves the next person the most time? *Choose one.*

- **A.** A guide to writing a contract with a client
- **B.** The right word in the part about budgets
- **C.** An example of a new event source, from start to end
- **D.** A list of the shared tools, with what each one does

**11.** A startup in Okayama assembles a worker for a dental laboratory. Orders come as a form with the tooth, the colour and the date, and with a photo of the patient's mouth. The worker plans the jobs, and a technician looks at the photo later. The law in this case forbids sending patients' photos to an outside company. The startup's model runs at one. How should the worker handle the orders? *Choose one.*

- **A.** Cover the patient's face and name, and then send both
- **B.** Ask each patient for a yes, before anything is sent
- **C.** Give the model the form only, and keep the photo for the technician
- **D.** Run a model inside the laboratory, which reads both the form and the photo

**12.** A startup in Sokcho assembles a worker for a fish auction. Its first worker, for a print shop, stays silent on days without news. The auction's owner says: "I get up at five. If I have heard nothing from the worker by then, I will think that it is broken, and drive to the hall." Now they write the answer key for the quiet day. What should the key expect? *Choose one.*

- **A.** No message to the owner at all on that day
- **B.** A message only if the owner writes first
- **C.** One message before five, and no other message on that day
- **D.** One message before five, and a second one at noon with all checks

**13.** A hotel group in Yeosu uses two workers of the same startup. One orders clean sheets, and the other, which is new, plans the airport bus. In March, the hotel's manager told the first worker: "No calls on Sundays, from any of you. Write instead." The first worker kept this in its own memory. The second one has now called on a Sunday. Where should the wish be kept? *Choose one.*

- **A.** In the second worker's memory too, once a person has approved it there
- **B.** In the second worker's role contract, as something that it must not do
- **C.** In the first worker's memory only, until the second one has learned it by itself
- **D.** In the manager's contact record, which every worker's messages are checked against

**14.** A startup in Gifu assembles a worker for a maker of paper lamps. Orders come by fax. The fax machine turns each one into a mail, and sends it to two mailboxes that the worker reads. The subject has the machine's own number for the fax. This number goes up by one with each fax, and never starts again. Intake uses company, duty and event ID to see what is new. What does this worker need? *Choose one.*

- **A.** An event source that gives intake the fax number as the ID
- **B.** A change in intake, so that it compares the pictures of the faxes
- **C.** An event source that gives intake the mail's ID, as for all mails
- **D.** A line in the skill that tells the model to skip repeated faxes

**15.** A startup in Namangan counts the hours that its workers took to build:

```text
                             Worker 1    Worker 2
                             (bakery)    (pottery)
Shared bricks, first version    620           -
Contract, duties, skills        110          90
Reference day and answer key     70          45
  of these two lines, the hours
  for the customer's own data     -          25
Changes in shared bricks          -          60
Better docs                       -          35
Total                           800         230
```

The next customer is another pottery. It wants the same duties, limits and skills as the first one. No brick is missing anything. How many hours should the startup plan for it? *Choose one.*

- **A.** About 135 hours
- **B.** About 25 hours
- **C.** About 230 hours
- **D.** About 180 hours

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. B.** The contract already answers this: a cheaper room is another price, so the move needs Reiko's yes (constraint 1). Nothing is missing in the contract or in the docs. (A) is right for a question about how a brick works. The docs of shared bricks shouldn't hold one inn's rules. (C) is right when a shared brick can't do what the new worker needs. Here no brick lacks anything, and Reiko may say yes to such a move. (D) is right when the contract doesn't cover the case. It covers every move at another price, and Reiko has signed it. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [Your design call: the industry and the role](#your-design-call-the-industry-and-the-role)

**2. B.** Code has to refuse such a move, and the shared door reads only the checked fields. So the brick has to change, and that is a brick finding, tested on both workers. (A) is the usual place for what only one worker needs, and it changes no brick. But the door never reads the details, so nothing would stop a wrong move. (C) makes two bricks that drift apart, and a later fix reaches only one of them. (D) is for lessons that help the worker. The door doesn't read them, and the hours are facts of the business. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.2 Measuring Reuse and Brick Findings). Read:* [The brick: the assembly](#the-brick-the-assembly)

**3. D.** The contract wants a check in code after each model call (constraint 2). Only Kitsutsuki's own runtime lets its code act there. It costs more than the hosted one, but the contract can't be kept there. (A) limits the loss, but the check still comes only when the session is over. (B) would break the contract for every duty that runs on the hosted one. (C) is cheaper, passed the same day and is well known. But there, code acts only between sessions. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [Your design call: the industry and the role](#your-design-call-the-industry-and-the-role)

**4. C.** Reiko keeps only the booking app open, and it can show a text with a link (constraint 3). The link leads to the shared page, so the approval itself works as always. (A) shows the most, and is right for people who work in an AI program that can open it. Reiko uses none. (B) is easy to build, but changes come all day, and a guest would wait until the evening. (D) adds one more place that Reiko would have to open and watch. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [The architecture](#the-architecture)

**5. A.** The lift worker makes its next plan on Thursday (constraint 2), so nobody gets a wrong one before that. A mended version on Tuesday can be tested on both workers, and it is out before Wednesday evening. (B) also stops the work that the lift worker does well. Its next plan is six days away. (C) is the usual first move, and right when the fault does harm now. Here it would stop today's checks of scales, and protect no plan. (D) would suit both, but a version reaches both workers at the same moment (constraint 1). *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.2 Measuring Reuse and Brick Findings). Read:* [The rails](#the-rails)

**6. C.** The numbers of lift notices have six digits, so the intake has always read them whole, and none was lost. What is left is the usual way to treat a brick finding: mend it, and test it on both workers. (A) makes a second intake, and each later fix would have to be made twice. (B) is right when the fault can have hit the lift worker too. With six digits, it never did. (D) hides the fault from this worker only. The numbers would no longer match those on the notices, and the next worker would find the same fault again. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.2 Measuring Reuse and Brick Findings). Read:* [Key concepts](#key-concepts)

**7. A.** The two suites take seven hours, so they end on Wednesday at eleven. Then nothing may change until Thursday at six in the evening (constraint 2). Friday morning is still before noon. (B) would be the quickest for Friday's start. But a new version reaches both workers at once (constraint 1), and the lift suite isn't done. (C) is the first moment when both suites are done. But the lift worker's protected time has begun by then. (D) is safe, but it gives up Friday's start without a need. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.2 Measuring Reuse and Brick Findings). Read:* [The rails](#the-rails)

**8. A.** Only the ski rental has all four: a daily duty, bookings from outside, a record that changes, and a decision that the owner keeps. (B) has a duty, a record and a decision. But nothing arrives from outside, because the staff type in everything. (C) pays the most, and has duties and events. But no person has anything to decide there, so ordinary software is enough. (D) come second in size, and have events and a decision. But nothing is due at a fixed time, so there is no duty on a calendar. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [Key concepts](#key-concepts)

**9. C.** "Tired" and "a bit more" need judgment, and code can't check them. The skill helps the model to propose, and the buyer still decides each order. (A) is the place for a limit with a number, such as 500 kg a day. This sentence gives `authorize` nothing to compare. (B) holds how and when a person may be reached. It is not read for the work itself. (D) would put one firm's know-how into a brick that every worker uses. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/)

**10. D.** Five days went into a tool that already existed. The colleague never asked about it, so only the notes show the loss. (A) helps with a part that went well. (B) fixes a real mistake in the docs, which cost very little time. (C) answers the question that was asked twice, and it should be written too. But it saves half a day. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [The work, in order](#the-work-in-order)

**11. C.** Planning needs only the tooth, the colour and the date. The photo is for the technician, so no model has to see it. (A) still sends a patient's photo to an outside company. (B) asks people for something that the job doesn't need, and the law in this case has no such exception. (D) is right when the model must look at the photo. Here it brings a second model to run for something that nobody needs. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [What you will build](#what-you-will-build)

**12. C.** The key comes from the person who owns the work. This owner takes silence for a fault, so the morning message is a duty, and every other message would be noise. (A) is right for the print shop, and for most owners. This one would drive to the hall. (B) leaves the owner without the sign of life that they rely on. (D) adds a second message that the owner didn't ask for. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [The rails](#the-rails)

**13. D.** The wish is about the person, whoever calls. The contact record is shared, and code reads it before each message, so a third worker will respect it as well. (A) would work for these two, but each new worker would first make the same mistake. (B) is for the limits of one job. The next change of the manager's mind would need a change in every contract. (C) leaves the manager with more calls on Sundays. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [Step 8, Inbox and contact](../step-08-the-ambient-contracts/README.md#inbox-and-contact)

**14. A.** One fax arrives as two mails with two IDs, but both carry the same fax number. With that as the event ID, the shared intake stops the second one before any model call. (B) changes a shared brick for something that a new event source can solve. (C) is the usual choice for a mailbox. Here every order would be handled twice. (D) spends a model call on each copy, and the model may still miss one. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry). Read:* [The architecture](#the-architecture)

**15. B.** The potteries' contract, duties, skills and cases exist. The new customer is one more tenant, with its own data, and that took 25 hours. (A) is 90 + 45, the whole industry part. It is right for a trade that is new to the startup. (C) counts the changes in the bricks and the docs once more. They are done, and every worker has them. (D) is the industry part of the first worker, 110 + 70. Nobody has to write that again. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.2 Measuring Reuse and Brick Findings). Read:* [40.8 The AI worker factory](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-ai-worker-factory/)

</details>

## Submission checklist

- [ ] `INDUSTRY.md` with the screen, or the fallback case pack named
- [ ] The second worker's Role Contract, manifest, duties, event sources, interruption, contact and model policies as data, signed by the work's owner (real or named stand-in)
- [ ] Its reference day, quiet day, look-alike customer and answer key, frozen before the first run
- [ ] `ASSEMBLY.md` written by the second person, and each of their questions turned into a doc fix or a brick finding
- [ ] The second worker's own [scorecard](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/meet-or-beat-scorecard.md) rows for its industry, and in `REUSE.md` what the second worker cost to build in hours and money against the first
- [ ] `REUSE.md` generated by a script, with every changed brick committed and tested on its own on both workers first
- [ ] The interface you chose, with an approval reaching the same `authorize` and approval as any other call
- [ ] **Tenant isolation:** the second worker's companies can't reach the first's data, memory or traces, and the cross-tenant suite passes for both workers on `bricks-step-15`
- [ ] **Evals:** both workers' reference days and quiet days pass, the new worker's safety cases pass on every run, and the gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows both design calls, committed before the code that builds them, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-15-done` and pushed

## References

- [Factory Case Pack: Shifa Physio's Billing Desk](../docs/factory-case-pack.md)
- [Worker Bricks](../docs/worker-bricks.md)
- Book: [Chapter 35, The Worker Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/), [Chapter 40, Composable AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/overview/)

---

[← Step 14: Prove It, Then Choose](../step-14-prove-and-choose/) · [Roadmap](../README.md#roadmap) · [Step 16: Workers That Work Together →](../step-16-workers-that-work-together/)
