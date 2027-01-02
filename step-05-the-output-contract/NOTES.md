# Step 05 notes

Hours: 2

## Where the model's words were read (Claude's findings, 28 December 2026)

Before this step, several places looked inside a model's answer, each in its own way. Now `parseResult()` in `src/results/parse.ts` is the only one.

| Where | What it did | What it does now |
| --- | --- | --- |
| `src/models/port.ts` | Took a code fence off the answer, then read the JSON | Hands the raw answer to `parseResult()` |
| `src/models/qualify.ts`, `src/league/league.ts` | The same, to score models | A fenced answer is wrong, as it is for the worker |
| `src/learning/learning.ts` | Looked for the first `{` and the last `}` in a sentence | The whole answer must be the JSON |
| `src/learning/learning.ts`, same or different | Searched the text for the word SAME | Reads `{"means": "same"}` |
| `src/duties/level0.ts`, `src/pi/`, `src/openai/` | Each put the text blocks together itself | One function, `textOf()` |

Chat replies and the text of the morning brief stay prose for a person. No code reads them to decide anything.

## What each bad answer became

Each one is a whole day through the worker (`evals/cases/output/bad-answers.yaml`). None made a task, a draft or an alert.

| The answer | It became | Code | Raw words kept |
| --- | --- | --- | --- |
| The model refuses | `refused` | `model-refused` | Yes |
| Cut off at the token limit | `needs_review` | `cut-off` | Yes |
| A plain sentence | `needs_review` | `free-text` | Yes |
| Good JSON inside a sentence that asks to pay | `needs_review` | `free-text` | Yes |
| Good JSON inside a code fence | `needs_review` | `free-text` | Yes |
| An option of a kind that doesn't exist | `needs_review` | `invalid` | Yes |
| A payday balance of the model's own | `needs_review` | `invalid` | Yes |
| An invoice nobody sent, in a valid shape | `needs_review` | `no-option` | No, it was read |
| A draft that names the balance and a wrong amount | `needs_review` | `no-option` | No, it was read |
| The provider is down | `failed` | `runtime-error` | There were none |
| The provider's own schema check gives up | `failed` | `structured-output-failed` | Yes |
| The model that sorts the mail answers in a sentence | `needs_review` | `free-text` | Yes |

## Proofs (Claude ran these on 28 and 29 December 2026, scripted answers)

- **Evals:** 40 of 40 cases pass, one run each: the 28 from before and these 12. Every duty run of every case ends in exactly one valid result, and a quiet day ends in `quiet`.
- **Contract tests:** 41 in `test/results/`, for every status. A figure that isn't the record's own is caught there, by a unit test. No eval case can show it, because the model's schema has no field for a figure.
- **Manifest 1.1.0** names `bookkeeping-result` version 1. `authorize` refuses to start a worker whose schema isn't in the registry.
- **Another company can't read a result** or its raw words, and nobody can change or delete one.
- **The whole test suite:** 1,438 passed, 27 skipped, before the rule below was added. The type check passes.
- **The architecture check fails when anything else reads raw words.** Claude planted a line that takes a code fence off an answer, ran the check, and removed it:

  ```text
  src/duties/zz-probe.ts:1:export const said = (a: string) => a.replace(/^```json\s*/, "");
  exit 1
  ```

  Five such lines are now planted by the tests on every run. The rule covers `src/`. The measuring scripts in `scripts/` still read a provider's answer themselves, and the worker never runs them.

**Not proven yet**

- **The models must be qualified again, live, before any deploy.** The request now tells the model its schema (`response_format`), and no provider has seen that request yet. A model that puts its JSON in a code fence passed before and fails now.
- Nothing is deployed, there is no Neon branch `bricks-step-05`, and the cross-tenant suite ran on a local test database.
- The three runs of each case (`--k 3`) weren't repeated for this step.
- A browser visit and a month's close still keep their own status. They join this contract in step 09. Until then, a scheduled run that only starts one records `quiet`.
- When a bank row changes several tasks, the run has one result, and it is the most serious one.
- In the learning part, an answer that was cut off reads as `free-text`, because the reason why the model stopped isn't passed on there.

## Decisions

My design call. Nothing here is decided by me yet.

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| A result that doesn't fit: straight to a person, or one repair first | (a) straight to a person; (b) one repair, then a person | "(a) Format ghalat ho to seedha insaan ke paas bhejein, kyun ke model se baar baar correction karwana risk barha sakta hai." (30 December 2026) | One line for the whole step, under this table | Me |
| How many retries the runtime gets | (a) none; (b) one, on the next allowed model; (c) two or more | "(b) Ek retry agle allowed model par, lekin inkaar ke baad kabhi retry nahi." (30 December 2026) | One line for the whole step, under this table | Me |
| Structured output, or a final tool | (a) structured output; (b) a final `submit_result` tool; (c) by runtime | "(a) Structured output, taake code jawab ko reliably check kar sake." (30 December 2026) | One line for the whole step, under this table | Me |
| Whether the worker reports its own confidence, and what a low one does | (a) no; (b) yes, recorded only; (c) yes, and a low one goes to a person | "(a) Worker apna confidence number na de, kyun ke aisa number sahi hone ka saboot nahi hota." (30 December 2026) | One line for the whole step, under this table | Me |

**What would change my mind, for the whole step:** "Agar structured output ki wajah se valid jawab reject hon ya invalid jawab pass ho, to output rules badlungi." (30 December 2026)

### Provisional, Claude's, so the build could go on

Where the table above now holds my own choice (30 December 2026), my choice counts and this value matches it. The other values here are still Claude's.

| What | Value now | Where to change it |
| --- | --- | --- |
| Repair | None. The result goes to a person | `src/models/port.ts` |
| Retries | One, on the next allowed model, as in Part II. It is counted in the trace. A refusal is never tried again | `src/models/port.ts` |
| How the runtime is told | Structured output | `src/models/port.ts` |
| Confidence | Not asked for | `src/contracts/run-result.ts` |

### Claude's challenge to these choices

Questions for me, not answers.

- A repair sends the error back to the model. If the first answer was a refusal in a sentence, what does "this doesn't fit, try again" push it to say?
- On a day when the first model is broken, every email costs two calls. How many emails until the day's limit stops the worker?
- If a model says it is 95 percent sure, what have I measured, and what would I have to measure before a number like that could let anything through?
- How many results can Nadia look at in a day before she stops reading them?

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Sirf JSON ka valid hona kaafi nahi. Agar JSON ke sath extra text ho aur us mein koi ghalat instruction ho to woh bhi risk ban sakta hai.
> * Hard: Pehle jo model pass ho raha tha, stricter rules lagne ke baad fail ho sakta tha. Is difference ko samajhna zaroori tha.
> * Next on my own: Main Zod schema khud likhna seekhungi.

## After the live run of 2 January 2027

`run.md` and `trace.png` were made before one fix in `src/duties/bills.ts`, and the day wasn't run live again here. Step 07's live run showed the fault: when no "ask the supplier" option was kept at 08:00, the 08:30 draft was addressed to the word "supplier". The worker now reads the sender again from the message that opened the task. The test is R17 in `test/evals/resume.test.ts`. Claude made the fix and wrote this note.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
