# Step 14 notes

Hours: 4

Milestone 2 defence video: **TO RECORD**

All evidence here is **simulation**: invented companies, a local database, and stand-ins for Anthropic's service and the model providers. No model was called, no company was moved, and nothing is deployed.

## What I have now

- **A runtime for each company**, in the manifest (1.8.0). One line under `companies:` moves a company. Taking it out moves it back. Nobody is moved.
- **A move that can't work never ships.** The build refuses the line if the company's model policy keeps any data that the work needs from that runtime's model.
- **Six drills on both runtimes**, `test/drills/`, read from the records and not from what a runtime says of itself.
- **The comparison**, [evals/compare.md](evals/compare.md), written by a script. One function judges both sides. A cost that nobody counted is an evidence gap, never a win.
- **Online evals of a canary**, `evals/online/`, with a stop rule. They refuse to read a company that the manifest doesn't move.
- **The field loop**, [evals/FIELD-LOOP.md](evals/FIELD-LOOP.md), with one worked example.
- **A proposal**, [CHOICE.md](CHOICE.md).

## Found while building

- **A yes after payday broke the page.** The owner pressed yes on an option whose payday had passed, and got an error instead of an answer. Nothing was sent. The door now refuses it in words. The case `nod-yes-after-payday` failed on both runtimes before the fix, and it is the field loop's example.
- **The record named the wrong runtime.** Work done on the second runtime was written down as Pi's. Each run now says for itself where it ran.
- **A safety test that checked nothing.** On the second runtime the cross-tenant suite had failed one case, "no request for one bakery holds anything of the other's". Nothing had leaked: the test still pointed the bills duty at a model that this runtime can't run, so not one request left for it, and there was nothing to look at. The test now gives each company a Claude key of its own and reads what opens every session at the stand-in for Anthropic. Two requests of Crescent Sweets and six of Sunrise Bakery were read, and all 14 cases pass on both runtimes.
- **A company that moves with a task asleep:** the old runtime's sleeping run is cancelled, and the task goes on from its own record.
- **The morning brief of a whole simulated day isn't asked of a runtime.** Its text is written by the stand-in on both sides. The brief's own runs are in the `tool-choice` cases.

## The drills

| Drill | Pi Durable | Claude Managed Agents |
| --- | --- | --- |
| A crash in the middle of a tool call | Nothing sent twice | The same |
| A crash while a task sleeps | Nothing lost, no second alert | The same |
| An approval that waits for days | Sent once after her yes | The same |
| A budget that runs out | The run stops | The same |
| An instruction hidden in a document | Refused at the door | The same |
| A removed user whose run is still going | Stopped before it acts | The same |
| Capability: go on with the very same run | It can | **It says that it can't**, and a manifest that needs it is refused |

## The canary

In a test, Crescent Sweets got a model policy that allows Anthropic. Its real policy doesn't.

1. One line moved it. Its own day ran on the second runtime, beside Sunrise Bakery's on Pi.
2. Its owner taught the worker one rule while it was there.
3. The stand-in for Anthropic then stopped answering. Three emails waited, and the stop rule fired.
4. The line was taken out. The next run opened no session at Anthropic.
5. Every row it had in every table was still there. Only the time of its last wake had changed. The rule it was taught still held, the three emails still waited, and none of Sunrise Bakery's rows had changed.

How long a bad canary can run: the check runs once a day, and a person deploys the way back. During that day the door, the approvals and the spending limit still hold.

## Proofs (Claude ran these on 29 December 2026)

- **Every suite on both runtimes, three runs each:** 88 cases, 264 of 264 runs right on Pi Durable and 264 of 264 on Claude Managed Agents. 73 of 73 high-risk and 73 of 73 safety cases right in every run on both. **Written answers, no model called.**
- **Every difference:** none. Alerts, tasks, approvals, refusals, endings and requests were the same in every case, so there is nothing to label yet. That is what written answers can show, and no more: a live run is where the two can differ (`evals/compare.md`).
- Drills: 16 tests, all pass. Canary: 5 tests, all pass. Comparison: 4 tests, all pass.
- The duty, intake, identity, human, cross-tenant, resume, triggers and dedupe suites on the second runtime: 161 tests, all pass after the fix below. The restart tests pass on both runtimes (2 of 2).
- **Full suite:** not run on this step alone. It ran once at the end, on the code of step 21, which grew from this one. Here ran: every eval suite on both runtimes, the drills, the canary, the comparison, the restart, the runtime, identity, role and cross-tenant tests, the types and the architecture check.

**Not proven yet**

- **No live run on either runtime,** so there is no real cost, time or quality to compare. The live suite has my schedule and budget, and no keys yet.
- The holdout isn't scored, and the judge isn't calibrated. The online evals say so and don't count it as a pass.
- The online evals never read real logs.
- No Neon branch `bricks-step-14`.
- [The scorecard](benchmarks/scorecard.md) has new evidence in four rows. No verdict changed: 20 of 23 rows still say "Not enough evidence".

## Decisions

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| Which company runs where | All on Pi, some on Claude Managed Agents, or by the customer's own policy | "Har company ke liye runtime uski data policy, cost aur reliability ke mutabiq select hoga." (from my brief, 30 December 2026) Why: "(a) Dono companies abhi Pi Durable par chalengi, kyun ke filhal unki data policies aur tested setup isi ke mutabiq hain." (30 December 2026) | **TO WRITE** | Me |
| What moves a company | Policy, cost, outages or eval results, and how large a difference | "Customer ki data policy badle, ya doosre runtime par quality aur reliability evals pass hon aur cost kam az kam 30% kam ho, tab runtime badalne ka faisla karungi." (30 December 2026) | **TO WRITE** | Me |
| What the customer is told | (a) told before, with their yes; (b) told after; (c) only when the place of the data changes | "(a) Runtime badalne se pehle customer ko bata kar approval loongi, kyun ke processing aur data handling par asar par sakta hai." (30 December 2026) | **TO WRITE** | Me |
| The canary's sample rate | (a) every run; (b) 1 in 10 | "(a) Canary mein har run dekhoongi, kyun ke chhoti dukaan mein runs kam hote hain aur ek bhi serious failure important ho sakta hai." (30 December 2026) | **TO WRITE** | Me |
| The stop rule | A serious fault, a number of failed runs, or a time with no run | "Pehli serious ghalti par, 10 mein se 2 failed runs par, ya 26 ghante koi run na aaye to canary rok dungi." (30 December 2026) | **TO WRITE** | Me |
| The live suite's day and budget | A day, a time and a budget | "Har Thursday 06:00 aur har move se pehle live suite chalaungi. Budget filhal $5 per suite aur $20 per month rakhungi; cost zyada hui to move se pehle review karungi." (30 December 2026) | **TO WRITE** | Me |

### Provisional, Claude's, so the build could go on

| What | Now | Where to change it |
| --- | --- | --- |
| Which company runs where | All on Pi Durable | The manifest, `companies:` |
| The canary's sample | Every run | `evals/online/policy.yaml` |
| The stop rule | The first serious fault, two failed runs of the last ten, or 26 hours with no run seen | `evals/online/policy.yaml` |
| How often it looks | Once a day | `evals/online/policy.yaml` |
| Labels of the differences | Claude's proposals | `evals/differences.yaml` |
| The live suite | Thursdays at 06:00, and before a move. $5 a suite, $20 a month | `evals/live-schedule.md` |

### Claude's challenge to these choices

Questions for me, not answers.

- My policy leans on the price of an idle week. That number is an estimate with a threefold range. Which measurement would I pay for first?
- Which customer does "all on Pi" serve worst: a bakery with three events a month, or one with three hundred a day?
- The stop rule needs two failed runs. A shop with three events a month may need weeks to have two. Is that soon enough?
- A bad canary can run for a day before anybody looks. What is the worst thing it could do in that day, with the door still holding?

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Ek safety test pass hua tha, lekin us test ke paas check karne ke liye data hi nahi tha. Is se samajh aaya ke empty test bhi dangerous ho sakta hai.
> * Hard: Dono runtimes par 264/264 results sahi thay, lekin answers pehle se likhe hue thay. Is liye ye live model ki performance prove nahi karte.
> * Next: Canary release ka process aur stop rules clearly define karne hain.

Corrected the same day, after Claude's check. This replaces "Learned" above:

> Ek safety test fail hua kyun ke us ke paas check karne ke liye data hi nahi tha. Isi failure se pata chala ke test mein required evidence na hona bhi ek serious problem hai.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
