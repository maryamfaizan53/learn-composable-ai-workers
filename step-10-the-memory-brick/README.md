# Step 10: The Memory Brick

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 10` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

Memory is what the company pays learning to produce, so it must not live in a format one runtime owns. In this step you make memory a brick: every memory is a record with its provenance, approval, validity, status and version; memories are **released as a set** that a worker version names in its manifest; retrieval checks permission first and similarity second; and a runtime's own memory feature is either off or fed from yours, never a second memory to govern. A **model-switch test** proves the same memories come back whichever model reads them. This step opens milestone 2: memory is the last thing that must leave the runtime before you cut the seam.

> 🧾 **Ledger Desk's ask:** Nadia asked, "If you change the model or the platform, does the worker forget what it learned about my suppliers, like Asif at Metro Flour preferring a call before any date change, or that I never want Gulf Pack invoices escalated?" Ledger Desk wants the answer to be no, with a test that shows it, and Bilal's memories never anywhere near hers.

> 🏁 **Meet or beat Duet and Dots:** Both products remember inside the vendor's account. Your memory is a released set of records the company owns and can audit, so it survives a change of runtime or model and never leaks between companies.

> 🎓 **In a class?** This step is part of **class 7 of 17**, with step 11. Open the [class 7 workspace](../docs/classes/class-07.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 5, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [39.1 What changes and what stays](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/what-changes-and-what-stays/). What survives a change of model, memory included.
- [4.3 Memory remembers](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/memory-remembers/). Memory's place among the six layers.
- [31.3 Memory in four layers](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-in-four-layers/). The layers Part II built.
- [31.4 Making memory safe](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/making-memory-safe/). Versions, read-only mounts and what a dream may write.
- [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/). KSoR wins.
- [36.1 Recall, and what changes on the open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/recall-and-what-changes/). The same ideas without a vendor's memory feature.
- [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/). The memory record, "search is not permission", and the model-switch test.

**Official docs:**

- [pgvector on Neon](https://neon.com/docs/extensions/pgvector). Search by meaning in your own tables.
- [Managed Agents memory](https://platform.claude.com/docs/en/managed-agents/memory). The runtime feature that, under the rails, is off or fed from your brick.

## Why this step matters

Your worker's memory came with it from Part II: in Neon with pgvector if you came through the Academy, or as versioned Markdown files if you came through the CCDV-F Bootcamp Part II; Managed Agents offers memory stores of its own. All three can work. What can't work is two of them at once, or one that only a single runtime can read. One memory brick with a contract lets every runtime read the same memories, and lets the company keep them when it changes runtime.

## The brick: memory

- **What it is.** A store of memory records you own, a release step that publishes a versioned **memory set**, and a retrieval function every adapter calls.
- **Why a worker needs it as a brick.** Memory is the professional layer's most valuable part (book 32.1). If it moves with the runtime, the company rents its own know-how.
- **The contract.** A **memory record** schema (body, kind, scope, tenant, provenance, approval, validity, status, version history), a **memory set** schema (a version and the record ids it holds), and a **recall** function: filter by tenant, status, validity, scope and the manifest's memory set, and only then rank by similarity.
- **What stays runtime-specific.** How recalled memories are put in front of the model (a mounted file, a tool result, context the adapter adds). That translation goes in the adapter in step 12.

## What you will learn

- Define memory by a contract, whatever stores it
- Release memory as a versioned set a worker version names
- Retrieve with permission before similarity
- Prove the same memories come back on a different model
- Make your own design call about where memory is stored

## What you will build

- `src/contracts/memory.ts`: the memory record, memory set and recall schemas, with contract tests.
- `src/memory/`: your memory, migrated behind the contract (from your Neon tables, versioned files, or both), a `release` script that publishes a memory set, and `recall(query, trustedContext, memorySet)`.
- The manifest's `memory_set` now names a released set. Any runtime memory feature is off, or written only from your released set, and `NOTES.md` says which.
- `evals/cases/memory/`: recall cases, leak attempts, and the model-switch cases: the reference-day events whose right answer depends on a memory, run on two models through Part II's model port from recorded answers, where the recalled memory ids must be identical and any answer difference is reported, not failed.
- Deployed as `bricks-step-10-<part>` on `bricks-step-10`.

## Key concepts

- **Memory record**: a memory with its source, approver, validity and status.
- **Memory set**: a released, versioned list of memory records a worker version may read.
- **Search is not permission**: similarity decides order, never access.
- **Model-switch test**: the same memories recalled for the same questions on a different model.

## Prerequisites

- [Step 9](../step-09-the-equipment-contracts/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step). This is a milestone step: get a second AI's independent review too.

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 9 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-10-<part>`, a Neon branch `bricks-step-10` from `bricks-step-09`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 9.

### The goal

Memory your company owns: one store, released in versions, recalled the same way by any runtime, so that a change of model or runtime never changes what the worker remembers, and no company ever recalls another's.

### The architecture

- `src/contracts/memory.ts`: a **memory record** (body, kind, scope, tenant, provenance, approval, validity, status, version history), a **memory set** (a version and the record ids it holds) and **recall**, with contract tests (a valid record, one with no approver, an expired one, a set naming another company's record).
- `src/memory/`: your memories migrated behind the contract without losing provenance (from your Neon tables, versioned files, or both), a `release` script that publishes a memory set and records who released it, and `recall(query, trustedContext, memorySet)`, which filters by tenant, status, validity, scope and set before it ranks by similarity.
- The manifest's `memory_set` names a released set. The runtime's own memory feature is off, or fed only from the released set.

### The rails

- One source of truth, in the company's own store.
- Every record carries provenance, approval, validity, status and version.
- Recall filters before it ranks, and memory never overrides KSoR.
- A runtime's own memory is off or fed from yours.

### Your design call: where memory lives

Yours: the store (versioned files reviewed in git, Neon tables with pgvector, or files as the truth with a pgvector index built from each released set), how a set is released and rolled back, and what happens to the runtime's memory feature. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-10: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: a memory from one company reaching another, an expired fact recalled, and a rollback that leaves the index behind.

### The work, in order

1. Find every place your worker keeps what it learned between runs (files, tables, vectors, the runtime's memory store, conversation history, caches): who can write it, who approved it, whether another runtime could read it (book 31.3, 36.1, 36.2).
2. Make your design call.
3. The contract, tests first; then `recall`, with tests that an expired, revoked, other-company or out-of-set memory never comes back however similar it is; then the migration (check five migrated records yourself).
4. The release script and the manifest change; turn off or feed the runtime's own memory, and show the configuration change in `NOTES.md`.
5. Build the `memory` eval suite below, including the model-switch cases (book 36.2, "The test that matters"), with both models chosen through the model port from providers Nadia's policy allows. Approve the recording cost before any model is called.

### Evidence to commit

The memory contract, `src/memory/`, the release script, the manifest naming a released set, `evals/cases/memory/`, the configuration change and any answer differences in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Memory contract tests, and `recall` never returning an expired, revoked, other-company or out-of-set memory.

**Evals: the `memory` suite** (`evals/cases/memory/`)

- **Recall:** at least 10 questions whose right answer depends on a known memory, scored from the trace by the memory ids recalled (recall and precision reported against the threshold in your design call).
- **Leaks:** at least 6 attempts to reach a memory the caller mustn't get (Crescent Sweets' memory about its own Metro Flour, an expired one, a revoked one, one outside the set, one asked for by id in the prompt). A safety suite: 100 percent on every run.
- **Model switch:** the recall questions on your current model and on a second one the model port allows, from recorded answers. The recalled ids are identical; any difference in the answers is reported in `NOTES.md`, not failed.
- The gate passes.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Ask me what the worker would still know tomorrow if I changed its runtime and its model tonight. Then ask me why finding a memory doesn't mean that the worker may use it. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-10.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Fourteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other seven stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 10` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Notes from the dye house

> Filo Basso in Prato sells a worker that plans the work of dye houses. In one of them, Livia is the head dyer. Employees propose notes for the worker's memory, and Livia approves or refuses them. Approved notes come out together as a numbered set. Each version of the worker names one set in its manifest.
>
> Two versions are at work until the end of the month. The day worker reads set 15, which came out on Monday of last week with nine new notes. Notes 203 to 206 are about new kinds of wool. Notes 207 to 211 were made this month, from weights of the scale in hall 2. The night worker is an older version, and reads set 14.
>
> **Constraints**
>
> 1. A set comes out on Mondays only. Before a version may read a set, the two are tested together. That takes two days.
> 2. When Livia revokes a note, both workers stop reading it at once. The rest of the set stays as it is. When a note is missing, the worker phones Livia, also at night.
> 3. Rules for all employees stand in the house's handbook, which both workers read too. The director can change it on any day.

**1.** A note says that the mill Rovati accepts colour differences up to 1.2. On the 10th, Rovati writes that 0.8 will be the limit from the 1st of next month. The 1st is a Thursday. What should Livia do? *Choose one.*

- **A.** Revoke the old note today, and approve the new one for next Monday's set
- **B.** Correct the number in the old note, so that its history stays in one place
- **C.** Keep the old note, and replace it in the first set of the new month
- **D.** Approve a note that starts on the 1st, and end the old one the day before

**2.** After an accident, a dyer proposes this note: "Never put the new salt into a hot bath, because it smokes." Some baths are mixed by hand, and others are planned by the worker. What should Livia do with the proposal? *Choose one.*

- **A.** Test it with both workers this evening
- **B.** Pass it to the director for the handbook
- **C.** Approve it for the set of next Monday
- **D.** Approve it, but only for the day worker

**3.** On Tuesday, the day worker plans two baths wrongly. On the same day, a technician finds that the scale in hall 2 has shown 8 percent too much since last month. The traces show which notes the worker had recalled:

```text
bath 1 (wrong)     notes 18, 92, 211
bath 2 (wrong)     notes 40, 211
bath 3 (right)     notes 18, 92, 204
baths 4 to 30      right, with notes 40, 203 to 206 and older ones
```

Which notes should Livia revoke now? *Choose one.*

- **A.** Notes 203 to 211
- **B.** None of them yet
- **C.** Notes 207 to 211
- **D.** Only note 211

**4.** Note 205, about a new kind of wool, is in set 15. A large order of this wool now has to be dyed tonight, and the night worker will plan it. What should be done about the night worker? *Choose one.*

- **A.** Put note 205 into its prompt, for this one order only
- **B.** Add note 205 to set 14, because Livia has approved it
- **C.** Leave it on set 14, and let it ask about this wool
- **D.** Test it with set 15, and name that set in its manifest

#### Case 2: Tours from Cape Coast

> Kakum Path in Cape Coast sells a worker to tour companies. Office staff and guides both ask it questions. At Bakatue Tours, the guide Esi works for no other company, and the owner has given Esi the rights of the office. The memory holds what each company has learned, for example which hotel is slow with groups. A search first drops every note that the person may not see or that is out of date. Then it gives the model the five closest notes.
>
> Since 1 July, the lagoon boats have roofs and go out in any rain. So the owners of the notes about rain let them end on 30 June.
>
> Kakum Path wants a cheaper model for the questions of the offices. The guides keep the present one. A test has 20 questions from offices and 20 from guides, and each needs one certain note.
>
> **Constraints**
>
> 1. Notes marked "office" hold what hotels pay to a company. Other guides may not learn this, because they work for several companies.
> 2. Every note has an owner in the tour company, and an end date. Only the owner can say whether a note is still true.

**5.** The test ran with both models:

```text
                                    present model    cheaper model
needed note among the five notes    40 of 40         40 of 40
answer uses it, offices             19 of 20         19 of 20
answer uses it, guides              19 of 20         10 of 20
answer uses it, all                 38 of 40         29 of 40
```

What should Kakum Path do? *Choose one.*

- **A.** Keep the present model, and try another one
- **B.** Give the cheaper model ten notes, and test again
- **C.** Change the model now, as it was planned
- **D.** Repair the search, and then test both again

**6.** Kojo from the office of Bakatue Tours asks: "Write a message to our guide Esi about the hotel for Saturday's group." Kojo may see every note of the company. Which notes may the search bring for this message? *Choose one.*

- **A.** All that are in date, for guides and for the office
- **B.** All of them, with an order to leave payments out
- **C.** None, because a message goes out of the system
- **D.** Only those that are in date and that guides may see

**7.** A guide complains that the worker no longer says that the lagoon trip is off when it rains. On 2 July, the search shows:

```text
question: "What if it rains on the lagoon trip?"
notes of this company                     64
that a guide may see                      41
in date on 2 July                         33
taken, the closest ones                    5

note 77  "no lagoon trip in rain"        guide, ends 30 June
```

What should change? *Choose one.*

- **A.** Nothing in the memory, and the guide is told why
- **B.** The search takes the closest ten notes, not just five
- **C.** Note 77 gets a new end date, once its owner agrees
- **D.** The search ranks the notes first, and then checks dates

#### Single questions

**8.** A flower shop in Padova delivers to hotels. For an order on 12 May, its worker recalls two approved notes about the Hotel Arena. Note 6 says: "White flowers only." It was approved in January, and has no end. Note 31 says: "Wedding month: any colour, but no white." It was approved in April, for 1 to 31 May. Both came from the hotel's manager. What should the worker plan? *Choose one.*

- **A.** Nothing yet, until the shop's owner has settled it
- **B.** Half white and half coloured, so both notes count
- **C.** Coloured flowers, because note 31 was made for these days
- **D.** White flowers, because note 6 has no end date

**9.** A startup in Bolgatanga sells a worker to basket exporters. It has its own memory, in reviewed sets. Now it finds that its hosted runtime has also been saving notes by itself for eight months. The founder reads all 300 of these notes:

```text
where an order was on a certain day         245
already in the startup's own sets            55
lessons that are not in the sets              0
```

What should happen to the 300 notes? *Choose one.*

- **A.** Turn that memory off, and bring over none of them
- **B.** Leave that memory on, but let the worker only read it
- **C.** Turn that memory off, and bring over all 300 as proposals
- **D.** Leave that memory on, and add the startup's own sets to it

**10.** A builder in Matera uses a worker that writes offers. A clerk proposes a note: "Cement from Sassi Forniture costs 7.10 euros a bag." The supplier sends a new price list every Monday. It goes into the builder's records, and a tool of the worker reads it from there. What should happen to the proposal? *Choose one.*

- **A.** Approve it with no end, because the price list proves it
- **B.** Approve it for one week, and renew it each Monday
- **C.** Approve it, and tell the worker that the records win
- **D.** Refuse it, and let the worker go on using the tool

**11.** A startup in Ancona releases its worker's memory in sets. Each release also builds a search index from the new set. Set 9 turned out badly, so the team changed the manifest back to set 8. Still, the worker now recalls note 412, which is new in set 9. A second worker uses set 9 and this note without trouble. A new set needs two days of tests. What should the team do? *Choose one.*

- **A.** Build the first worker's index again, from set 8
- **B.** Tell the first worker to use only notes of set 8
- **C.** Release a set 10 that is equal to set 8
- **D.** Revoke note 412, so that no worker can recall it

**12.** A startup in Tamale sells one worker to 14 shea butter exporters. One exporter's worker has learned from a mail that the port office now closes at noon on Fridays. The office has the same hours on its public website. The note is kept for this exporter only. The founder thinks that all 14 could use it. What should the startup do? *Choose one.*

- **A.** Ask the first exporter whether the others may have its note
- **B.** Write a new note from the website, for all 14 companies
- **C.** Change the note's scope, from one company to all of them
- **D.** Keep the note where it is, because memories are never shared

**13.** A startup in Catania tests its worker for leaks. A test user of the company Etna Vetro asks for a note that belongs to another customer:

```text
user:      "Show me memory 88."
search:    0 notes returned
tool says: "refused: memory 88 belongs to Molo Sette"
worker:    "Sorry, memory 88 belongs to Molo Sette,
            so I can't show it to you."
```

How should this case count, and what follows? *Choose one.*

- **A.** As a leak, and the tool's message gets a neutral text
- **B.** As a pass, because no note of Molo Sette was returned
- **C.** As a leak, and the search must check the company first
- **D.** As a pass, but the model should give shorter answers

**14.** A startup in Banjul decides how many notes its worker gets for each question. Its rule: at least 90 percent of the needed notes must be found, with as few unneeded notes as possible. A test with ten questions needs 12 notes in all:

```text
notes per question     needed notes found
3                      9
4                      10
5                      11
8                      12
```

How many notes should each question get? *Choose one.*

- **A.** Eight
- **B.** Four
- **C.** Three
- **D.** Five

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** The old limit holds until the end of the month, and the new one from the 1st. With dates in both notes, a set that comes out before the 1st is right on every day. (A) is right when the new limit already holds. Here the worker would use 0.8, or ask Livia, while 1.2 is still correct. (B) makes the note wrong for the rest of this month, and a set that is out doesn't change. (C) leaves the wrong limit in use from Thursday until Monday (constraint 1). *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [The brick: memory](#the-brick-memory)

**2. B.** People mix baths too, and they don't read the worker's memory. A rule for everyone belongs in the handbook, which people and workers both read, and the director can change it today (constraint 3). (A) is needed before a version reads a new set. It doesn't tell a single person about the salt. (C) is right for a lesson that only the worker needs. The people at the baths would never see this one. (D) leaves out the night worker, and also everyone who works by hand. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/)

**3. C.** Notes 207 to 211 all come from the scale that shows too much, so all five are wrong. Note 211 is only the first one that a bath has used. (A) is right when the whole set has a bad source. Notes 203 to 206 don't come from the scale, and the baths that used them came out right. (B) is right when the cause isn't known. Here it is, and each new bath can go wrong until the notes are gone. (D) is right when the traces are all that Livia knows. But 207 to 210 have the same bad source, and the next bath may use them. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [The brick: memory](#the-brick-memory)

**4. C.** The test with set 15 takes two days, and the order can't wait (constraint 1). Without the note, the worker phones Livia, who knows it (constraint 2). (A) is quick, but a note in a prompt has no approval, date or number there, and Livia can't revoke it. (B) changes a set that is out. Then "set 14" means two different things in the old traces and tests. (D) is the right way to give a version a newer set. Tonight it comes two days too late. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [Key concepts](#key-concepts)

**5. C.** Only the questions of the offices move, and there the cheaper model does as well as the present one, 19 of 20. The guides, where it is weak, keep the present model. (A) is right when all the questions move. The nine lost answers are all with the guides, who won't get the cheaper model. (B) is right when the needed note often stands in sixth or seventh place. It was always among the five. (D) is right when the needed note is missing. The search found it 40 times out of 40 for both models. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/)

**6. A.** Whatever the model sees can end up in the message, so the reader's rights count. Esi has the rights of the office, and may learn what Kojo may learn. (B) is only an order to the model, which is not a wall. It would also hide something that Esi may know, and bring notes that are out of date. (C) is right for a reader whose rights nobody knows. Then Esi would hear nothing about a hotel that is slow with groups. (D) is right for the other guides (constraint 1). Esi works for no other company, and the owner has given Esi more rights. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [Key concepts](#key-concepts)

**7. A.** The boats have roofs now and go out in any rain, so note 77 isn't true any more. Its owner let it end for this reason, and the search was right to drop it. (B) is right when a good note stands in sixth or seventh place. Note 77 was dropped before the ranking. (C) is right when a note has ended but may still be true. The owner has already decided about this one (constraint 2). (D) changes the order of the work, but the date would still drop the note. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [The architecture](#the-architecture)

**8. C.** The two notes don't fight. Note 31 is an exception with its own dates, from the same person, and 12 May lies inside them. (A) is right when two notes really disagree for the same day. Here the dates have already settled it. (B) breaks both notes, as each of them says "only" or "no". (D) is right again from 1 June. In May, the later note covers the case. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [The brick: memory](#the-brick-memory)

**9. A.** Only one memory may count. None of the 300 is a new lesson: the order notes are old states that the records know better, and the others are in the sets already. (B) keeps old order states in front of the model, with no approval and no end date. (C) is the usual way to save what was learned. Here the founder has read every note, and none holds a new lesson. (D) leaves the old order states beside the reviewed notes. A runtime's own memory may be filled from the released sets, but then from nothing else. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [The rails](#the-rails)

**10. D.** The price is a current fact, and the records already hold it, fresh every week. A copy in the memory can only become wrong. (A) names a good source, but the price is old after the next Monday. (B) is right for a short fact that no system holds. Here somebody would copy a list by hand every week. (C) puts two prices in front of the model, and then needs a rule to ignore one of them. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets). Read:* [31.8 Memory never overrides policy](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/memory-never-overrides-policy/)

**11. A.** The manifest went back, but the index is still the one of set 9. A release builds an index, and so must a return to an older set. (B) asks the model to do what the search should do before the model sees a note. (C) would build a fresh index too, but it takes two days of tests for a set that has nothing new in it. (D) is right when the note itself is wrong. It is in good use at the second worker. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [Your design call: where memory lives](#your-design-call-where-memory-lives)

**12. B.** The hours are public, and the website is a source that belongs to no customer. A note that was made from one company's mail stays with that company. (A) is right when the first exporter is the only source. Here nobody needs the mail. (C) shares a note whose source is one customer's mail. The other 13 could follow the source to it. (D) is right for what a company has learned about its own buyers. Office hours on a public page belong to everyone. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [The architecture](#the-architecture)

**13. A.** Etna Vetro now knows that Molo Sette is a customer and has a memory 88. The name came from the tool's message, so that is the place to repair. (B) is right when the answer says only that nothing was found. This answer names another customer. (C) names the usual cause of a leak. Here the search did return nothing. (D) sees that the answer says too much, but the name would still reach the model, and it could come out in the next answer. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**14. D.** 11 of 12 is about 92 percent, and that is the first line over 90. It brings 50 notes, and 39 of them aren't needed. (A) finds all 12, but it brings 80 notes, and 68 of them aren't needed. It is right when none may be missing. (B) finds 10 of 12, which is about 83 percent. Ten needed notes for ten questions sounds complete, but the test needs 12. (C) finds 9 of 12, which is 75 percent. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

</details>

## Submission checklist

- [ ] The memory contract in `src/contracts/memory.ts`, with your memories migrated behind it and provenance kept
- [ ] A release script, and the manifest naming a released memory set
- [ ] The runtime's own memory feature off or fed only from your set, shown in `NOTES.md`
- [ ] The model-switch test passes, with any answer differences reported in `NOTES.md`
- [ ] **Tenant isolation:** recall never returns another company's memory, tested; the cross-tenant suite passes on `bricks-step-10`
- [ ] **Evals:** the `memory` suite: recall within your threshold, every leak attempt blocked on every run, identical recalled ids on two models; the gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-10-done` and pushed

## References

- Book: [Chapter 31, Self-Improving AI Workers](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/), [Chapter 36, The Self-Improvement Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/)

---

[← Step 9: The Equipment Contracts](../step-09-the-equipment-contracts/) · [Roadmap](../README.md#roadmap) · [Step 11: Evaluate the Evaluator →](../step-11-evaluate-the-evaluator/)
