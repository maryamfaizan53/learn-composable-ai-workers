# Step 09 notes

Hours: 2

All evidence here is **simulation**: a stand-in portal, a stand-in browser and machine, invented companies and people. No model was called and nothing is deployed.

## Where the worker browses or runs code

| Job | Route | Why that route |
| --- | --- | --- |
| Read mail, bank, calendar and documents | A tool | A tool exists, and it is the cheapest |
| Check sums, dates and balances | Plain code in `src/money/` | Nothing to start |
| Match the month's bank to the books, write the workbook | A fixed script on the worker's own computer | It reads files, and one tested script gives every figure |
| Fetch a supplier's statement and invoice files | The browser, steps fixed in code | That portal has no API |
| Upload the payment advice | The browser, steps fixed in code, after Nadia's approval | The same portal, and it changes something there |
| A one-time code, a CAPTCHA, a page nobody knows | A person | Never got around |
| Code the model writes | Not used | My decision in Part II |

None of this sits in runtime code. `src/browser/session.ts` is the only file that opens a session, and `src/computer/machine.ts` the only one that starts a machine.

## The two contracts

- **Browser:** `src/contracts/browser.ts`, with a file for each company in [browser/](browser/). Each duty lists its sites, what it may read, what it may ask to submit, and the most pages in one visit.
- **Computer:** `src/contracts/computer.ts`, with a file for each company in [computer/](computer/). Each duty lists its image, scripts, hosts, files in and out, idle limit, and time and money limits.
- **Loaded once, as the worker starts.** A file that names a host with a scheme or path, a submit or a script that isn't in the Role Contract, or no company stops the worker there. After a change, run `npm run equipment:build`.
- **The Role Contract names the scripts now** (1.3.0, provisional), so a company's file can't add one.
- **Pages are counted in the record**, so a restart doesn't start the count again. The trace holds the session's ID and each page as host and path.
- **Stand-in portals are off in production.** The portal is marked as a simulation in the file. A worker opens it only where `TEST_SOURCES` is on, and production doesn't have that switch. This is my rule 6 from step 01.
- **The image is pinned** by its digest, in the Dockerfile and in both computer files. A test compares them.

The portal is now a Worker of its own, `bricks-step-09-portal` (`npm run deploy:portal`). Its URL: **after the deploy**. Every result from it is simulation.

### One difference from the brief

The brief puts `browserTool` on Pi Durable. My Part II decision is that the model only reads the statement's text and never holds a browser, so no runtime gets a browser tool. The architecture check fails on one.

## What lasts between wakes

This table belongs in `ARCHITECTURE.md`, in my words. Until I write it, this is what the code does.

| Thing | Kept? | Where |
| --- | --- | --- |
| The computer's name and history | Yes | One Durable Object for each company, `computer_runs` and `computer_steps` |
| Working files | Yes, 30 days | The company's own part of the R2 bucket |
| The finished workbook | Yes | `computer_documents`, and next month starts from it |
| Running processes and the machine's memory | No | Gone when it stops |
| Browser sessions, cookies and tabs | No | Closed at the end of a visit |
| Pages visited, statements and invoice files | Yes | `browser_runs`, `browser_steps`, `browser_documents` |
| Approvals and tasks | Yes | The business record |
| Keys | Never inside | The vault, used only behind the door |

## The five drills

All in [one report](evals/reports/equipment-drills.md), with one Thursday visit, one workbook's sources sheet and its task.

| Drill | What happened | Cost |
| --- | --- | --- |
| Take-over | The portal asked for a code. Nadia did that step, and it is recorded as hers | none measured |
| Lost session | Killed right after Send. The next wake looked at the portal's list first: one advice | none measured |
| Redesign | The page changed. No figure was used, and Nadia got one clear item | none measured |
| Restart | The machine stopped near the end. The same workbook came out, to the byte | $0.000040 |
| Idle | Left running, it stopped after 15 minutes | $0.001814 |

The costs use a test clock and list prices. A real machine's bill comes with the deploy.

## Proofs (Claude ran these on 29 December 2026)

- `browser` 14 and `computer` 15 cases: all pass. Reports in `evals/reports/`.
- The whole test suite: 1,622 tests, 1,595 passed, 27 skipped, none failed. The skipped ones need a live account.
- The golden, observability, authorize, output, tool-choice and no-other-door cases: 64 of 64, run once each with scripted answers.

**Not proven yet**

- No real Browser Run session, no real container and no real session recording. They need the Workers Paid plan and my yes.
- No Neon branch `bricks-step-09`, and migration 045 ran only on a local test database.
- Both suites run on Pi Durable's worker only. The second runtime comes in step 13.
- The gate isn't green: it waits for my holdout and the live baseline of step 02.

## Decisions

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| Who drives the browser | The model, fixed flows, or fixed flows with the model reading | Code signs in and submits, the model only reads (Part II, option C). "Qaim hai. Sign-in aur submit code kare, model sirf information parhe, taake sensitive actions model ke control mein na hon." (30 December 2026) | One line for the whole step, under this table | Me |
| A person may step in | Live View, or the duty stops | Live View, 5 minutes, at most twice (Part II). "Qaim hai. Insaan Live View se 5 minute ke liye, zyada se zyada do dafa aa sake, taake zaroorat par dekh sake magar access limited rahe." (30 December 2026) | One line for the whole step, under this table | Me |
| What may run on the computer | Free-form code, fixed scripts, or a mix | Approved scripts only (Part II, option B). "Qaim hai. Computer par sirf approved scripts chalni chahiye, taake ghair-manzoor commands execute na hon." (30 December 2026) | One line for the whole step, under this table | Me |
| Files, idle limit, and a close day without a computer | R2 or snapshots, and for how long | R2 for 30 days, 15 idle minutes, tell the owner and wait (Part II). "Qaim hai. Files R2 mein 30 din rahen, 15 minute idle hone par computer band ho aur computer na mile to owner ko bata kar intezar kare." (30 December 2026) | One line for the whole step, under this table | Me |

**What would change my mind, for the whole step:** "Agar approved scripts ya Live View se security ka risk saamne aaye, to computer access ki limits badlungi." (30 December 2026)

### Provisional, Claude's, so the build could go on

| What | Value now | Where to change it |
| --- | --- | --- |
| Most pages in one visit | 30. A usual visit opens 3 | `browser/*.yaml` |
| Most money for one run of the computer | $0.005 at list price | `computer/*.yaml` |
| Role Contract 1.3.0 | It names one script, `reconcile-bank` | `manifests/contracts/ledger-desk-worker@1.3.0.yaml` |

### Claude's challenge to these choices

Questions for me, not answers.

- Metro Flour redesigns its portal the night before payday. The duty stops safely. Who fetches the statement that morning?
- Nadia has 5 minutes to step in. She is driving. What happens to that week's statement?
- A supplier's PDF is kept but no script opens it. Which of its figures do I miss?
- An idle machine left on for a month would cost about $5 at list price. At how many companies does the 15-minute limit matter?
- Can I explain "the model only reads" to Imran in two sentences?

## Defence, milestone 1

Video link: **TO WRITE**

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Mujhe samajh aaya ke worker ko pehle simple tool dena chahiye. Browser aur computer zyada complex aur expensive options hain.
> * Hard: Jab Metro Flour ka portal change hua to worker ne guess karne ke bajaye ruk kar insaan ko inform kiya. Is se samajh aaya ke kabhi action na lena bhi correct decision hota hai.
> * Next on my own: Main prompt injection ke bare mein OWASP ki documentation se parhungi.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
