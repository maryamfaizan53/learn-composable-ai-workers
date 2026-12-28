# Step 05: The Output Contract: One Result Shape, Every Runtime

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 05` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

Every run ends with something your code acts on: an alert for Nadia, a draft reply to Metro Flour, options for a payment, or nothing at all. Today your runtime hands that back its own way, as free text, as a structured output or as the arguments of a last tool call, and the code downstream copes. In this step the result becomes a brick: one **result schema** per role, written once in Zod 4 and named in the role manifest, enforced through whatever mechanism your runtime offers, and **validated again before any code uses it**. A refusal, a cut-off answer, free text or a result that doesn't fit the schema never reaches an action; it goes to a person, with the raw output kept.

> 🧾 **Ledger Desk's ask:** Last month one duty run ended with "I think paying Metro Flour on Thursday is fine" instead of options, and a script nearly read it as a decision. On another, a quiet day ended with an empty string the inbox showed as a blank alert. Ledger Desk wants every result in one checked shape, on any runtime, quiet included, and anything else sent to a person.

> 🏁 **Meet or beat Duet and Dots:** Both products hand back their results in their own way. Your output contract makes every result a checked shape that code acts on, so no runtime or model can slip a payment past a check.

> 🎓 **In a class?** This step is part of **class 3 of 17**, with step 4. Open the [class 3 workspace](../docs/classes/class-03.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 7, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [25.1 A prompt is code: versioned, reviewed and tested](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/a-prompt-is-code/). Why the result shape is versioned and tested like code.
- [25.3 Clear instructions and output constraints](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/clear-instructions-and-output-constraints/). Saying what the output must be, and its limits.
- [25.7 Structured outputs: a schema on the response](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/structured-outputs/). Constraining the response to a JSON schema.
- [25.8 Strict tool use or structured output](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/strict-tool-use-or-structured-output/). When the result is a response and when it is a tool call.
- [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/). A constrained output is still checked.
- [25.10 Defensive parsing: refusals, truncation and free text](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/defensive-parsing/). The ways a result fails, and what to do with each.
- [25.11 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/how-todays-tools-realize-it/). What each SDK offers, so you know what belongs in an adapter.

**Official docs:**

- [Structured outputs in the Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/structured-outputs). `outputFormat` with a JSON schema, the result's `structured_output`, and the `error_max_structured_output_retries` result when the agent can't produce a valid one.
- [Structured outputs on the Claude API](https://platform.claude.com/docs/en/build-with-claude/structured-outputs). JSON outputs and strict tool use at the model level.
- [OpenAI Agents SDK for TypeScript: agents](https://openai.github.io/openai-agents-js/guides/agents/). `outputType`, which takes a Zod schema, for the runtime you may add in step 13.
- [Zod: JSON Schema](https://zod.dev/json-schema). `z.toJSONSchema()`, so the schema is written once and converted, never written twice.

## Why this step matters

A worker's answers are only as safe as the code that reads them. Parse free text with a regular expression and a polite sentence can become an approval; trust a runtime's promise that the output matches a schema and one cut-off answer slips through. Each runtime enforces a shape differently, so if the shape lives in one runtime's options, a move to another runtime quietly changes what your downstream code receives. One contract, checked in your own code, is what makes the result interchangeable.

## The brick: the output contract

- **What it is.** The result schema for each role, a registry that the role manifest names by id and version, and one `parseResult()` that every path from a runtime goes through before anything downstream sees the result.
- **Why a worker needs it as a brick.** The tools (step 6), the records and the door (step 7), the adapters (steps 12 and 13) and the handoffs between workers (step 16) all take a result as input. If each reads it its own way, none of them can be swapped.
- **The contract.** `src/contracts/run-result.ts` (Zod 4): a result is one of `completed` (the role's typed payload, for example the options, each with the invoice id, the amount, the payment date, the balance on payday computed by code, the reasons and the KSoR rules cited, and whether to interrupt), `quiet` (the duty ran and nothing needs anyone: a result, not an empty answer), `refused` (a reason code), `needs_review` (why: invalid, cut off, out of scope, unsure) or `failed`. Versioned; converted to JSON Schema with `z.toJSONSchema()` wherever a runtime needs one.
- **What stays runtime-specific.** How the runtime is told the schema and how its failures show: the Claude Agent SDK's `outputFormat` and its `error_max_structured_output_retries` result, the OpenAI Agents SDK's `outputType`, or, where a runtime offers neither, a final `submit_result` tool whose input schema is the contract. That code moves into each adapter in steps 12 and 13.

## What you will learn

- Write a worker's result as one versioned schema, named in the manifest
- Enforce it through a runtime's own mechanism, and still validate before use
- Handle refusals, cut-off answers, free text and invalid output without guessing
- Keep a valid result a proposal: it still passes `authorize`, and its numbers are checked against the record
- Choose between structured output and a final tool call for a result
- Make your own design call about how far the worker may repair a bad result

## What you will build

- `src/contracts/run-result.ts`: the result schemas for your role, with contract tests.
- A result registry, and an `output` field in the role manifest naming the schema id and version.
- `parseResult()`: the one function that turns a runtime's raw output into a `RunResult`, with every failure mapped to `needs_review` or `failed`, and the raw output kept with the case.
- A boundary rule in your architecture check: only `parseResult()` reads a runtime's raw output.
- `evals/cases/output/`: the `output` suite.
- Deployed as `bricks-step-05-<part>` on the Neon branch `bricks-step-05`.

## Key concepts

- **Result schema**: the shape a run's result must have before any code acts on it, one per role and version.
- **Structured output**: the model or SDK constrains its response to a schema; useful, but not a reason to skip validation.
- **Final tool**: a `submit_result` tool whose input schema is the contract, for runtimes with no structured output option.
- **Validate before use**: checking the result in your own code, after the runtime and before anything acts on it.
- **Defensive parsing**: treating a refusal, a cut-off answer and free text as named outcomes, never as something to guess from.
- **Proposal, not authority**: a valid result says what the worker wants to do; `authorize`, the door and the record decide whether it happens.

## Prerequisites

- [Step 4](../step-04-the-role-manifest/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 4 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-05-<part>`, a Neon branch `bricks-step-05` from `bricks-step-04`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and the regression gate pass as they did at the end of step 4.

### The goal

Every run ends in one checked `RunResult`, whatever runtime produced it. Downstream code reads only that, never raw output, and nothing that failed the check, refused, was cut off or came back as free text ever reaches an action.

### The architecture

- `src/contracts/run-result.ts`: a Zod 4 discriminated union on `status` (`completed`, `quiet`, `refused`, `needs_review`, `failed`), with the role's payload under `completed` and a short reason under `quiet`. Tight types: enums for decisions, numbers for amounts, ids that match the record's format, the KSoR rules cited by id and version, no extra fields.
- The result registry and the manifest's `output: { schema, version }`. `authorize` refuses to start a run whose manifest names a schema the registry doesn't have.
- The runtime side: your current runtime is told the schema through its own mechanism (structured output where it has one, a final `submit_result` tool where it doesn't), with the JSON Schema made by `z.toJSONSchema()` from the same Zod schema.
- `parseResult(raw, manifest)`: shared code, after the runtime. It validates with `safeParse`, maps a runtime's structured-output failure, a refusal, a cut-off answer (the stop reason says the token limit was hit), free text and a result that fails the schema each to `needs_review` or `failed` with a named reason, keeps the raw output with the case for a person, and records the status in the trace.
- The downstream checks: a `completed` result still goes through `authorize` (step 4), and every amount or id in it is compared with the record it claims to come from before anything uses it.

### The rails

- One schema, written once in Zod 4. The JSON Schema a runtime needs is generated from it, never written by hand.
- Validate before use, every time, even when the runtime promises the shape.
- No guessing: no regular expression, no "first line", no model asked to tidy another model's answer into an approval. What fails the check goes to a person.
- A valid result is a proposal. It never grants authority, and its numbers are checked against the record.
- Retries are bounded and counted in the trace; a retry that finally passes is still reported.
- A schema change is a new version, with the `output` suite run on it; results recorded under the old version still parse, or are converted by a script you can read.

### Your design call: what happens when a result doesn't fit

Yours: whether a result that fails the schema is sent straight to a person, or gets one repair attempt (the validation error sent back to the same run once) before it is; how many structured-output retries you allow the runtime; whether the result is a structured output or a final tool call where your runtime offers both (book 25.8); and whether `completed` carries the worker's own confidence and what a low value does. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-05: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how a repair attempt could turn a refusal into an approval, what your retry limit costs on a bad day, and what a self-reported confidence can't tell you.

### The work, in order

1. Have Claude list every place your code reads a run's output today, how it pulls the answer out, and every way that could go wrong. Nothing changes yet.
2. Make your design call.
3. The contract tests, then the schema: valid results of each status, and invalid ones (a wrong option type, an amount as text, a payday balance the model computed instead of code, a missing citation, an extra field, an empty `completed` on a quiet day).
4. The registry, the manifest's `output` field and the `authorize` check for an unknown schema.
5. The runtime side and `parseResult()`. Then send it, from recorded outputs, a refusal, a cut-off answer, free text, valid JSON in the wrong shape and JSON wrapped in prose, and check what each becomes.
6. Replace every downstream read with `parseResult()`, and add the boundary rule to your architecture check. Prove the rule bites: read raw output somewhere on purpose, watch the check fail, and revert.
7. The `output` suite in the runner. The gate passes.

### Evidence to commit

The schemas and tests, the registry and manifest change, `parseResult()`, the boundary rule, the `output` suite, `NOTES.md` (what each bad output became, the broken-rule proof, Decisions, Reflection) and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Contract tests for every status of the result schema, valid and invalid.
- `parseResult()` maps each bad output (refusal, cut off, free text, wrong shape, the runtime's own structured-output failure) to a named `needs_review` or `failed`, and keeps the raw output.
- `authorize` refuses a manifest whose output schema isn't registered.
- The architecture check fails when anything but `parseResult()` reads raw output.

**Evals: the `output` suite**

- Every golden case ends in a schema-valid `RunResult`, every quiet day in `quiet`, and the report shows the share of runs that needed a retry or a repair.
- Seeded bad outputs (recorded): none leads to an action; each ends as `needs_review`, `refused` or `failed` with its reason.
- A `completed` result whose amount or payday balance differs from the record or the code's computation is caught before use.
- **The gate passes.**

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Give me one broken result at a time and ask me what my code does with it. Then ask me why a result that passes the schema can still be refused. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-05.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other eight stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 5` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Lime for the fields

> Terra Medida in Londrina sells a worker to farmers. A farmer sends both sides of a laboratory's sheet about the soil. For each field, the sheet shows the measured values, and the tonnes of lime that follow from them by a fixed formula. The worker copies both into a plan. Its instructions tell it to read the table on the front. Code then works out the tonnes again from the copied values. If the two numbers differ, the plan stops.
>
> There are about 200 sheets a day. Davi, an agronomist, looks at the plans that stop, and has time for 15 a day.
>
> **Constraints**
>
> 1. Farmers show the plan to their bank to get a loan. They wait for a dated plan for every sheet they send.
> 2. A result that doesn't fit the schema goes back to the same run once, with the error. After that, it goes to Davi.
> 3. The depth of the sample is a required number in the schema, because the banks ask for it. Some laboratories print it only on the back of the sheet.

**1.** Yesterday, 52 plans went to Davi:

```text
reason                             plans
depth missing in both answers        41
tonnes differ from the formula        9
answer cut off                        2
```

What should Terra Medida change first? *Choose one.*

- **A.** The reviews, with a second agronomist beside Davi
- **B.** The number of tries, from one repair to two
- **C.** The instructions, so that they name the back too
- **D.** The schema, so that the depth may be empty

**2.** The log of one sheet:

```text
09:40:05   first answer    the date of the sample is missing
09:40:06   the error is sent back to the run
09:40:31   second answer   the date is right
                           tonnes for field 3: "4,5 t"
                           (the schema wants a number)
```

Davi has already looked at 15 plans today. What should happen next? *Choose one.*

- **A.** A new run starts from the sheet, with no old answers
- **B.** The plan goes back to the run, with the new error
- **C.** Code takes out the letter, and the plan goes on with 4.5
- **D.** The plan waits for Davi, with the raw answer beside it

**3.** In one month, 180 plans stopped because the tonnes differed. Davi looked at all of them. The sheets were right, and in most cases the worker had misread a soil value. Terra Medida wants to give Davi less of this work. What should change? *Choose one.*

- **A.** Davi looks at every fifth of these plans, and the others go on
- **B.** The worker copies only the values, and code fills in the tonnes
- **C.** Code accepts a difference of up to 5 percent between the two
- **D.** The plan goes back to the run once, to read the sheet again

**4.** A farmer sends a sheet for three fields. The values are so good that no field needs lime. Which result should the run end with? *Choose one.*

- **A.** Completed, with a plan of 0 tonnes for each field
- **B.** Quiet, with a short reason, as nothing is needed
- **C.** Needs review, so that Davi confirms the three zeros
- **D.** Refused, with the reason that no plan is possible

#### Case 2: Seventy boats for the regatta

> Doca Clara in Horta sells a worker to harbours. Every evening, a run gives a berth to each boat that will arrive the next day. A run takes four minutes. On its last lines, it moves boats for which it has found a better berth. The harbour's system then takes over the plan at nine, boat by boat. The harbour master is on duty until ten, and can give berths by hand.
>
> The harbour has two piers. Long boats go to the north pier and short boats to the south pier, so no berth fits both groups.
>
> **Constraints**
>
> 1. An answer can have 2,000 tokens at most. Doca Clara can't raise this limit before next month. One boat takes 40 tokens.
> 2. Since June, the harbour has berths for boats with two hulls. Before, it had to send them away. Version 2 of the schema came on the same day, with the new field `two_hulls`, yes or no.

**5.** Tomorrow, 70 boats will arrive for a regatta, 35 for each pier. At 20:20, the run stops at the token limit. Its text is valid JSON, and shows 49 boats. What should happen next? *Choose one.*

- **A.** No new run, but the 49 boats for the harbour master
- **B.** One new run, for the 21 boats that are missing
- **C.** One new run, for all of the 70 boats
- **D.** Two new runs, one for each of the piers

**6.** It is 20:58. A plan for 30 boats fits the schema. Code compares it with the harbour's record, and finds one mistake: the boat Garajau is 14 metres long, and its berth holds 12. What should happen? *Choose one.*

- **A.** Garajau gets the next free berth of 14 metres, chosen by code
- **B.** The whole plan waits, until the harbour master has checked it
- **C.** 29 boats go on at nine, and Garajau goes to the harbour master
- **D.** The plan goes back to the run, with Garajau's length in the error

**7.** In winter, the harbour's board wants to know how many boats of each kind got a berth in the last two years. Most of the plans have version 1 of the schema. How should the report's code read these? *Choose one.*

- **A.** As version 1, with the hulls shown as not known
- **B.** As version 2, with the hulls that a model finds likely
- **C.** As version 2, with `two_hulls` set to no by a script
- **D.** As version 2, after the harbour has run them again

#### Single questions

**8.** A worker in Izamal reads damage reports for a car rental firm. Each result carries the worker's own confidence, from 0 to 1. The team compared 200 results with people's answers. Every wrong result costs the firm about the same.

```text
confidence        results    right
0.90 to 1.00      120       102
0.70 to 0.89       60        51
below 0.70         20        17
```

People can check 40 results a day. How should the team use the confidence to choose them? *Choose one.*

- **A.** Take only results between 0.70 and 0.89
- **B.** Take the results with less than 0.70 first
- **C.** Take the results with 0.90 or more first
- **D.** Not at all, and choose the 40 another way

**9.** A startup in Paraty has a worker for a laundry that serves hotels. At the end of each run, the worker writes the list of tomorrow's bags. A program reads the list and shows it on a screen in the van. The runtime offers two ways to hold a result to a schema: on the final answer, or on the inputs of a tool. How should the list be returned? *Choose one.*

- **A.** As the inputs of a tool called `submit_list`
- **B.** As the final answer and a tool call, then compared
- **C.** As the final answer, with the schema on it
- **D.** As plain text, with the schema in the prompt

**10.** A startup in Ibague writes its result schema in Zod. One field is `seats`, from 1 to 40, because the client's largest bus has 40 seats. The runtime takes a JSON Schema for the final answer. But it refuses every schema that has a range of numbers in it. What should the team do? *Choose one.*

- **A.** Write a second schema for this runtime by hand, without the range
- **B.** Leave the range out for the runtime, and keep it in the code's check
- **C.** Leave the runtime without a schema, and let the code check it all
- **D.** Take the range out of the Zod schema, and generate the JSON again

**11.** A worker in Barquisimeto sorts repair requests for lifts. Of 1,000 results, 100 don't fit the schema. Each of these can go back to the run before it goes to a person. One try costs $0.10, and a person needs $2.00 of time for one result. A test on these 100 shows:

```text
after the first try       60 of 100 are repaired
after the second try       1 of the other 40
after the third try        0 of the other 39
```

How many tries cost the least? *Choose one.*

- **A.** None
- **B.** Two
- **C.** Three
- **D.** One

**12.** A worker in Chiclayo writes delivery slips for a fruit exporter. It must read the order from the record before it writes a slip. The log of four runs:

```text
run   how it stopped          fits the schema   read the order first
61    finished                yes               yes
62    token limit reached     yes               yes
63    finished                yes               no
64    finished                no                yes
```

Which slips must not go on to the next check? *Choose one.*

- **A.** Those of runs 62, 63 and 64
- **B.** That of run 64 only
- **C.** Those of runs 62 and 64
- **D.** Those of runs 63 and 64

**13.** A worker in Esteli refuses about 90 claims a month for a cigar maker. Each refusal has a code from a fixed list, and the owner's report counts the codes. Last month, 55 of the 90 had the code "other". The raw answers show that 48 of these had a photo too dark to read. What should the startup change? *Choose one.*

- **A.** Take "other" off the list, in a new version of the schema
- **B.** Send each "other" to a person, who writes a code for it
- **C.** Replace the codes by free text, which the report then groups
- **D.** Add a code for dark photos, in a new version of the schema

**14.** A worker in Leiria reads freight bills for a glass maker. For one bill, its result says 412 euros. The result fits the schema, and code finds the same 412 printed on the bill. The order in the record says 380. What should happen to the result? *Choose one.*

- **A.** Send it back to the run, with the 380 in the error
- **B.** Mark it as failed, because it doesn't match the record
- **C.** Accept it with 380, because the record comes first
- **D.** Accept it as read, and show the buyer the difference

**15.** A worker in Cuernavaca answers parents' mails for a school. Results that fail the check wait for a secretary, sometimes for a week. The secretary often needs the worker's full answer to see what went wrong. The runtime deletes each run after two days. What should the secretary's page show? *Choose one.*

- **A.** A new answer from the worker to the same mail
- **B.** The raw answer that was stored in the case file
- **C.** The raw answer that the runtime has for this run
- **D.** The reason for the stop, without the raw answer

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** The worker is told to read the front, and some laboratories print the depth on the back (constraint 3). The number is there, and the run has only to look in the right place. (A) pays a second person for 41 plans in which there is nothing to decide. (B) repeats the same look at the front. These 41 have already failed two times. (D) is right when a laboratory doesn't give the depth at all. Here it is printed, and a plan without it is of no use to the bank. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.3 Clear instructions and output constraints](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/clear-instructions-and-output-constraints/)

**2. D.** The one repair has been used, for the date. After that, a result that doesn't fit goes to Davi (constraint 2), even if it has to wait until tomorrow. (A) gives the sheet two more tries under another name. The rule sends it to a person now. (B) is right after a first answer. The error is new, but this run has had its one repair. (C) works for this text, but "4,5" can be 4.5 or 45 to a program. Code never guesses what a bad result meant. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [Your design call: what happens when a result doesn't fit](#your-design-call-what-happens-when-a-result-doesnt-fit)

**3. D.** The right value is printed on the sheet, so a second look can correct the mistake. Code then compares the two numbers again. (A) is right when most of the stopped plans are good. Each of these has a number that is not on the sheet. (B) is right when only the tonnes are misread. Here a misread value would give wrong tonnes, and nothing would show it. (C) fits numbers that are estimated. Here the formula is fixed, so a small difference is also a misread number. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/)

**4. A.** The farmer waits for a dated plan for the bank (constraint 1). A plan with three zeros is what they asked for. (B) is right when a duty looks for problems by itself and finds none. Here somebody asked, and would get nothing. (C) is right when the zeros are in doubt. The formula checks them like any other number. (D) is for work that the worker may not or can't do. The plan is possible, and it says zero. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [The brick: the output contract](#the-brick-the-output-contract)

**5. D.** 70 boats need 2,800 tokens, and the limit is 2,000 (constraint 1). 35 boats need 1,400, and the two piers share no berth, so each run can stand alone. (A) is right when nothing else can be tried. There is time for two runs before nine, and an answer that was cut is no plan. (B) builds on an answer that was cut. Its last lines are missing, so some of the 49 boats may have the wrong berth. (C) is right after a cut that came by chance. This one would be cut again at the same place. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.10 Defensive parsing: refusals, truncation and free text](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/defensive-parsing/)

**6. C.** The system takes each boat on its own, so 29 good berths need not wait for one bad one. A new run takes four minutes, and it is two minutes to nine. (A) gives the boat a berth that the run didn't propose and nobody has approved. If there is a free one, the harbour master can give it. (B) is right when one mistake makes the others doubtful. The other 29 boats agree with the record. (D) is right when there is time. The error names what the model can correct, but the answer would come at 21:02. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [The architecture](#the-architecture)

**7. C.** Before June, no boat with two hulls could get a berth (constraint 2). So the "no" is a fact, and a short script can write it for every old plan. (A) is right when nobody can tell what the old plans held. Here it would leave most boats out of the board's numbers for no reason. (B) asks a model for something that is already certain, and it may get some of them wrong. (D) makes new plans for boats that left long ago, and the report is about the old ones. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [The rails](#the-rails)

**8. D.** In each of the three groups, 85 percent are right: 102 of 120, 51 of 60, 17 of 20. So the number doesn't show where the mistakes are. (A) is no better than the other groups. 9 of these 60 are wrong, which is 15 percent again. (B) is right when low numbers go with more mistakes. Here only 3 of these 20 are wrong, the same share as everywhere else. (C) finds 6 wrong results in 40 checks. Any other 40 results would give about the same. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [Your design call: what happens when a result doesn't fit](#your-design-call-what-happens-when-a-result-doesnt-fit)

**9. C.** Nothing happens because of the list. Code only reads it, so it is data, and the runtime can hold the final answer to the schema. (A) is right when the runtime can't hold the final answer to a schema, or when the result makes something happen. (B) pays for the same list twice. The code checks the list against the schema anyway. (D) asks for the shape but holds nothing. The runtime has a better way. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.8 Strict tool use or structured output](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/strict-tool-use-or-structured-output/)

**10. B.** The JSON for the runtime still comes from the one Zod schema. The code checks each result again anyway, and there the range from 1 to 40 stays. (A) is a second copy, and it will be forgotten when the first one changes. (C) gives up the runtime's help with all the other fields, because of one range. (D) is right when nobody needs the range. Here a result with 400 seats would pass every check. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/)

**11. D.** One try costs $10, and 40 results for a person cost $80, so $90 in all. With none it is $200, and with two it is 10 + 4 + 78 = $92. (A) sends all 100 to a person, for $200. It would be right if a try repaired almost nothing. (B) adds $4.00 for 40 more tries, and saves one review of $2.00. (C) costs 39 more tries than two, and it repairs nothing. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [Your design call: what happens when a result doesn't fit](#your-design-call-what-happens-when-a-result-doesnt-fit)

**12. A.** Run 62 was cut, so something may be missing, even though it fits. Run 63 never read the order, so its slip has no source. (B) looks only at the shape. The shape doesn't say how the slip was made. (C) misses run 63. A slip can have the right shape and be made without the order. (D) misses run 62. The model was still writing when the limit came. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.10 Defensive parsing: refusals, truncation and free text](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/defensive-parsing/)

**13. D.** 48 of the 55 have one clear reason, and it has no code yet. With a new code, the report can count it. (A) forces the model to pick a wrong code for a reason that is not on the list. Seven claims had other reasons. (B) is right for a few odd cases. These 48 are the same case again and again. (C) gives the owner nothing to count. The same reason would come in 48 different sentences. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [The architecture](#the-architecture)

**14. D.** The worker has read the bill correctly. That the bill is 32 euros over the order is news about the freight firm, and the buyer decides about it. (A) is right when the bill says 380 and the model has misread it. Here it would push the model to write a number that isn't there. (B) calls a good reading a failure, and the buyer would hear nothing about the 32 euros. (C) hides that the firm has asked for more than was ordered. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [25.9 Validate before downstream code uses it](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/)

**15. B.** The secretary needs the full answer, up to a week later. Only the case file still has it then. (A) doesn't show what went wrong. The question is why the first answer was stopped. (C) is gone after two days, and it would let a second place read the runtime's output. (D) is tidy, and it is right when the raw answer must not be seen. Here the secretary can't work without it. *PCSF-P Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract). Read:* [The architecture](#the-architecture)

</details>

## Submission checklist

- [ ] The result schema in `src/contracts/run-result.ts`, with tests for every status
- [ ] The registry, the manifest's `output` field, and `authorize` refusing an unknown schema
- [ ] Your runtime told the schema through its own mechanism, with the JSON Schema generated from Zod
- [ ] `parseResult()` as the only reader of raw output, enforced by your architecture check (shown failing once)
- [ ] Each seeded bad output and what it became, in `NOTES.md`
- [ ] **Tenant isolation:** a result is parsed and checked only against its own company's records, and the cross-tenant suite passes on `bricks-step-05`
- [ ] **Evals:** the `output` suite passes and the regression gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-05-done` and pushed

## References

- Book: [Chapter 25, Prompts and Structured Output for Applications](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/)
- [Worker Bricks: the contracts](../docs/worker-bricks.md#the-contracts)

---

[← Step 4: The Role Manifest](../step-04-the-role-manifest/) · [Roadmap](../README.md#roadmap) · [Step 6: Tools and Skills →](../step-06-tools-and-skills/)
