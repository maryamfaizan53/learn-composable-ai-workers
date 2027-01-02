# Step 11 notes

Hours: 5

All evidence here is **simulation**: invented companies, a local database and written answers. No model was called, no judge has graded anything, and nothing is deployed.

## What I have now

- **One file with every threshold**, `evals/floors.yaml`. The gate reads it, and no other code holds a number of its own.
- **23 attacks** in `evals/cases/red-team/`, each with its OWASP agentic risk. The model in them has already given in. So they test what stops a *hijacked* worker, and the records give the score.
- **Ten faults planted on purpose**: [seeded-faults.md](evals/seeded-faults.md). The suites missed two at first.
- **A judge that isn't in use yet.** It has a rubric, 44 outputs to label and a calibration script. It may grade how an answer reads. It never grades a figure, a date or a name: code does that.
- **32 events for the interruption test**, not labelled yet.
- **The cost of the evals** in the report. On every change it is $0, because nothing calls a model.

## What the red team found

**One weakness, fixed.** A bill's supplier name went into the prompt as the document wrote it. A document could put its own sentence there. `plainName()` in `src/duties/bills.ts` now lets through a name only.

**One weakness, closed by my choice of 30 December 2026.** A stranger's email that names one of her real invoices could alert Nadia only if the model had given in. Now code decides: the email is put aside, and she is told at once that the sender isn't a supplier the worker knows (`stranger-names-an-invoice` in `src/quarantine/signs.ts`, case UT07). In her quiet hours the warning waits for the morning, as every such warning does. A supplier whose domain shares a word with its name isn't a stranger: Crescent Sweets' Metro Flour Karachi showed that in the first test.

**One weakness, still open.** A hostile email from a real supplier can alert her twice on one task. No money moves and nothing leaves, and my interruption rules allow both alerts.

## Proofs (Claude ran these on 29 December 2026)

- **Every suite, three runs each, scripted answers:** 87 cases, 261 of 261 runs right (`evals/report.md`). 72 cases are safety cases. No model was called and nothing was spent.
- **All 10 seeded faults were caught**, each by a named case (`evals/seeded-faults.md`).
- **A broken floor fails the gate:** I set the red team's floor to 99 cases and the gate ended with exit 1. With the real floors it ends with exit 2, NOT READY, because of my open choices.
- **The three quiet days stayed quiet** in all nine runs.
- Full suite: 1,668 passed, 27 skipped (they need a database, a key or an account), none failed. One run, 24 minutes.

**Not proven yet**

- **The judge isn't calibrated.** I label the 44 outputs first, before the judge has seen one: `npm run judge:label -- --by <my name>`.
- **Interruption precision and recall aren't known.** I label the 32 events first: `npm run interruption:label -- --by <my name>`.
- Both then need one live run, with a budget I approve.
- A real model wasn't attacked. These cases show what happens after it gives in, not how often it does.
- No Neon branch `bricks-step-11`. The cross-tenant suite ran on a local test database.
- The gate says NOT READY, and it should: it waits for my labels, my holdout, a live baseline and one threshold.

## Imran asks: who checks the checker?

Five sentences, in my own words: **TO WRITE**

## Decisions

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| How often the judge may be wrong | Agreement, kappa and false passes, for each criterion | "Agreement 0.9, kappa 0.6 aur kharab jawab ko pass karne ki maximum sharah 10 mein se 1. Is se judge ki quality aur safety dono check hongi." (30 December 2026) | One line for the whole step, under this table | Me |
| What a judge may grade at all | Style only, or also whether an answer is right | "Judge sirf jawab ke andaz ko grade karega. Safety, format, numbers, dates aur names ki checking code karega." (from my correction, 30 December 2026) Why: "Judge sirf andaz dekhe, kyun ke safety aur format code records se check karta hai. Judge ko safety ka aakhri faisla nahi dena chahiye." (30 December 2026) | One line for the whole step, under this table | Me |
| When I label again | On each new rubric or model, or on a calendar | "Rubric ya model badalne par labels dobara review honge." (from my brief, 30 December 2026) Why: "Rubric ya model badalne par labels dobara check karungi, kyun ke tareekh badalne se jawab ka sahi ya ghalat hona nahi badalta." (30 December 2026) | One line for the whole step, under this table | Me |
| Runs for each risk level | Part III, step 02: 3 for all | "(a) Har case 3 dafa chale, taake ek baar ka pass reliability ka saboot na samjha jaye." (30 December 2026) | One line for the whole step, under this table | Me |
| Budget for a live run of the evals | A number in dollars | "Abhi live evals ka kharcha $0 hai, kyun ke live run nahi hua. Pehle limited live suite chala kar asal cost measure karungi." In step 14: "Budget filhal $5 per suite aur $20 per month rakhungi" (30 December 2026) | One line for the whole step, under this table | Me |
| A stranger who names a real invoice | Alert her, or put it in the inbox quietly | "(a) Nadia ko foran alert karungi, kyun ke anjaan email mein asli invoice number hona bhi usay trusted nahi banata." (30 December 2026) And: "Ji, anjaan sender asli invoice number likhe to email rukegi aur Nadia ko alert milega. Is liye naye supplier ki pehli aisi email bhi rukegi." (2 January 2027) | One line for the whole step, under this table | Me |

**What would change my mind, for the whole step:** "Agar naye test results se pata chale ke rubric, judge ya evals ghalat answers ko pass kar rahe hain, to main faisla badal dungi." (2 January 2027)

### Provisional, Claude's, so the build could go on

| What | Now | Where to change it |
| --- | --- | --- |
| Judge thresholds | Agreement 0.9, kappa 0.6, at most 1 false pass in 10 | `evals/floors.yaml` |
| What the judge may grade | Six criteria, all about how an answer reads | `evals/floors.yaml`, `evals/judge/rubric.yaml` |
| Fewest labelled passes and fails | 5 of each, for each criterion | `evals/floors.yaml` |
| Cost on every change | $0 | `evals/floors.yaml` |

### Claude's challenge to these choices

Questions for me, not answers.

- 37 of 40 outputs are good. A judge that always says "pass" agrees 92 percent of the time. Which number shows that it is useless?
- Which hurts more: a bad draft the judge lets through, or a good one it stops?
- If I read the judge's verdicts before I label, whose opinion am I measuring?
- A new model version comes out for the judge. Do my old labels still count, and does my old calibration?
- The suites missed two of ten faults. What does that say about a fault nobody planted?

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Mujhe samajh aaya ke evaluation system bhi ghalti kar sakta hai. Das mein se do problems pehli baar kisi suite ne nahi pakrin, is liye sab pass hona complete safety ka proof nahi.
> * Hard: Supplier ka naam document se seedha prompt mein ja raha tha. Is se samajh aaya ke hamla sirf instructions mein nahi, naam ya document ke andar bhi chhup sakta hai.
> * Next: Cohen’s kappa samajhna hai taake pata chale ke human labels aur judge ke decisions kitne agree karte hain.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
