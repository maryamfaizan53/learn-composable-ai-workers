# Writing new questions

Use this when the learner asks for more practice questions or a new mock. You write the whole set and its key **before** the learner sees any of it, save both, and run `validate` until it passes. The verdicts then come from the saved key, never from a judgement made after the learner answers.

## Where to save

- **More questions for a step:** `step-NN-<name>/work/extra/set-N/questions.md` and `answers.md` (the next free N).
- **A new mock:** `step-22-prepare-for-pcsf-p/work/mock-c/` (then `mock-d/`, and so on), with `questions.md` and `answers.md`. Its sitting answers go in the same folder (`my-answers.md`), never in step 22's `work/sittings.md`, which holds only Mock A and Mock B.

## What to write about

**Never ask the learner what to cover.** The scope is already set:

- **A step's set** covers only that step's topics: its **What you will learn** and **Key concepts**, and the lessons its **Learn first** section names, tagged with the PCSF-P domains and objectives the step's own answers use. Take each right answer from what those say, and link the lesson in the answer's **Read:** link. Test the ideas the existing questions cover least, and never copy or lightly reword an existing question.
- **A mock** is the whole PCSF-P exam: 70 questions in the guide's domain counts (Domain 1: 10, Domain 2: 11, Domain 3: 10, Domain 4: 10, Domain 5: 8, Domain 6: 12, Domain 7: 9), every objective covered, in mixed order, no domain three times in a row. Take the objectives from `docs/pcsf-p-exam-guide.md`, and link each answer to the step it comes from, as Mock A and Mock B do (`Read: [Step 8, Key concepts](../../../step-08-the-ambient-contracts/README.md#key-concepts)`; a new mock's folder is one level deeper than theirs).
- **The ask (number of questions):** 10 by default for a step, or what the learner asks for, up to 20 a set.

The domains' and objectives' names are word for word as the exam guide and the bootcamp's own answers write them, for example *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.2 One Door for Every Event)*: copy them from an existing answer or the guide.

## The questions file

Open with these lines, then the questions:

```markdown
# Extra practice questions: step NN, set N        (or: # Generated Mock C)

> 🤖 Claude-written on <date> for extra practice. Its keys haven't been checked by an expert: if one looks wrong, check the lesson it names.
```

Each question:

```markdown
**N.** <a short scenario about a worker, a brick or a contract at a moment of decision, then the question> *Choose one.*

- **A.** <option>
- **B.** <option>
- **C.** <option>
- **D.** <option>
```

Like the bootcamp's own questions, a few may show an exhibit (a small table: a run log, a list of approvals, a bill, a scorer's report), ask for a calculation (a cost per duty, a share of runs, a deadline), or ask for the right order (options such as `3, 1, 2, 4`). Each still has four options and *Choose one.* or *Choose two.*

### Questions that share a case

Exams in this style can also ask several questions on one longer case. Write about half of a set this way when it has eight questions or more, and the rest as single questions. Put the cases first:

```markdown
#### Case 1: <a short title>

> <the case: who it is about, what they have built, what is going on, in 80 to 210 words>
>
> **Constraints**
>
> 1. <a limit that holds for every question>
> 2. <another>

**1.** <this question's own facts, then what it asks> *Choose one.*

- **A.** ...

**2.** ...

#### Single questions

**5.** ...
```

- **The case must decide the answer.** For each question, name the one fact or constraint *in the case* that decides it, and the option that would be right if that fact were different. If no option would, the question doesn't need its case: rewrite it, or make it a single question.
- **Hide the case and read the question again.** If you can still pick the right answer with confidence, move the deciding fact out of the question and into the case.
- **Don't print the deciding fact twice.** The question doesn't repeat it, and neither does another question's text.
- **Three to five questions on a case,** each on a different decision, and never one whose answer gives away the next.
- **The answer names the fact:** "The case says the report is due within the hour (constraint 2), so ...".

## The answers file

```markdown
**N. B.** <why B is right, in one or two sentences>. <why each other option is wrong, naming it: (A) ..., (C) ..., (D) ...>. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract). Read:* [24.3 Behavioral checks and regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/)
```

A choose-two answer is written `**N. A, D.**`. The **Read:** link goes to a book lesson linked in a step README (copied, never invented), or a step section.

## The style rules (the same as the bootcamp's own questions)

- **Scenarios from many kinds of businesses** (a clinic's scheduling worker, a distributor's order worker, a school's fees worker), as well as Ledger Desk, so the idea transfers.
- **Four options, one right** (two for *Choose two*), and every wrong option a mistake a builder could really make: a runtime imported outside its adapter, a model called outside the model port, a rule in a prompt instead of a contract, a model call before dedupe, a company taken from tool input or a partner's message, a partner agent's "approved" taken as an approval, a payment without a mandate, an eval tuned to one runtime, a difference between runtimes blamed on the model without evidence, success defined after the pilot. No joke options, and none that argue against themselves.
- **No giveaways.** The right answer is the longest option in no more than about a quarter of the questions, and not the shortest much more often. "Always", "never", "because", "since" or a two-part "X, and Y" shape must not mark the right or wrong options. Spread the right letters across A to D.
- **Plain English,** short sentences, for learners who may read English as a second language.
- **Never invent a URL.** Every book link is copied from a step README or a mock.
- **Never copy** a question from the steps, the two mocks, or another program's questions.

## Before the first question

Run `validate` on the folder (`--mock` for a mock). If it says NOT READY, fix every problem in the files and run it again. Then tell the learner: how many questions, that they are Claude-written with keys not checked by an expert, and that a key they doubt is worth checking against the lesson it names.
