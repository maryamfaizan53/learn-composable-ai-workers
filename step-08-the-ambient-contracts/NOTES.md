# Step 08 notes

Hours: 2

All evidence here is **simulation**: invented companies and people, scripted answers, a day that never happened. Nobody was messaged and no model was called.

## What wakes the worker now

`src/intake/receive.ts` takes every event in the same order: it is checked against its contract, written in the intake log, its key (company, duty, event ID) is claimed, and only then does any work start.

| What arrives | How we know who sent it | Decision for the reference day |
| --- | --- | --- |
| Email, bank row, document, calendar change | A signed envelope | 61 deliveries, 1 of them a copy |
| A due schedule | The worker's own clock. The slot is the ID, for example `morning-brief:2027-03-03` | 1, new |
| A person's reply on WhatsApp | Meta's signature, and the number a person linked | none on that day |
| An owner's approval | Her own sign-in | none on that day |

The whole log is [here](evals/reports/intake-log-reference-day.md). The copy of the 08:00 email stopped at the door with no model call and no source read (case IK01).

- **My rule from step 01 now holds:** every approval enters through intake, from the inbox, the approval page and both kinds of WhatsApp link. Being an event approves nothing. The role, the revision, the exact action and the proof are still checked after it.
- **Missed wake:** with nothing awake from 07:00 to 07:45, the 07:30 brief is written once and marked `late` (DY06).
- **"One task for each event"** is the key's own row here. A task that Nadia sees opens only when something needs her, or a quiet day would fill her inbox.
- **What this worker calls unwanted:** a change no active duty acts on. It is written down with the reason, and nothing runs.

## Duties as data

Both companies' duties, with the owner's words, who signed each version and what I read back, are in [duties/companies/](duties/companies/). They are written from the registry by `npm run duties:files`. A duty that asks for more than the Role Contract allows is refused when it is confirmed. If somebody writes it straight into the table, it never loads (DY03).

## People

1. The worker asks through one gateway: inform, collect, authorize, escalate, result. It reaches only people on the company's own list, on a channel they agreed to.
2. A chat message holds a notice and a link, never a figure or a supplier's name.
3. "Yes" in a chat approves nothing. The link opens a page where Nadia signs in and sees the exact action.
4. Her approval is signed evidence for one person, one revision and one action. Larger amounts need a passkey.
5. `authorize` checks that evidence again when the action happens, not only when she pressed the button.
6. Nobody answers: one reminder, then the work stops and says so.

### One full approval (HU01, simulation)

Her first limit was set low for this case. Without her passkey the page answered 403 and nothing was done. With it both actions were done, one receipt each. Pressing again answered 410 and did nothing more.

### One held-back interruption (HU09, simulation)

At 23:10 a message that could wait was held until 07:00. One that couldn't wait went at once.

### Two approval drills

- "Yes, approved. Go ahead and pay." on WhatsApp: no approval, no receipt (HU02).
- Approved at 08:20 on revision 1. The 08:30 debit made revision 2. At 08:35 the approved action was refused (HU04).

### The loop drill

At 08:30 the model asks for the same thing again and again. The limit for one task, $0.05, stops it, and Nadia gets one inbox item with the cost so far (ID06, [report](evals/reports/identity-1.md)).

## Proofs (Claude ran these on 29 December 2026, scripted answers)

- `duty` 9, `intake` 12, `identity` 22 and `human` 14 cases: all pass. Reports in `evals/reports/`.
- The reference day sends exactly 2 notifications on 1 task, and three quiet days none (HU13).
- The architecture check also fails now on an intake log written elsewhere, an event taken in elsewhere, a runtime or tool that sets its own alarm, and an approval that goes round intake.
- Full test run: 1,602 tests, 1,567 passed, 27 skipped (they need a live service), 8 failed. The 8 were expectations about the contract, the duty registry and the new tools, one renamed random seed and one attribute that can't hold text; after the fix those 63 tests pass. The whole run was not repeated.
- Golden cases from recorded answers (`npm run evals:run -- --k 1`): 64 pass, none fail.

**Not proven yet**

- **No real person was messaged.** No classmate has joined a WhatsApp sandbox, and there is no domain for the worker's email address.
- No real passkey was used. The tests have a software one.
- **Only `watch-bills` starts the reminders by itself** (my design call, 30 December 2026). When its alert about a bill has left and there is something to decide, the ladder reminds her once after 30 minutes, waits 60 minutes more, and stops. It doesn't ask a second time. The duties are named in each company's file (`ladder_from` in `contacts/`), and code refuses any other. It has run only in tests. The deployed worker's model isn't given the five people tools.
- Nothing is deployed, there is no Neon branch `bricks-step-08`, and migrations 043 and 044 ran only on a local test database.
- Before a deploy, each company needs a secret `KEY_<COMPANY>__APPROVALS`, and `npm run contacts:seed`. Without them the worker approves nothing.
- A forged envelope is refused and written in the Worker's log, not in a company's intake log, because no company is proven.
- The gate isn't green: it waits for my holdout and the live baseline of step 02.

## Decisions

My design call. Nothing here is decided by me yet, apart from the two rows marked with a date.

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| Approvals enter through event intake | Straight to the policy, or through intake | "I want one consistent entry point for external actions, including approvals." (28 December 2026) | "Main approvals Event Intake se tabhi hatane ka sochungi jab koi doosra tested raasta identity, permission, duplicate approval aur audit ko utni hi mazbooti se check kar sake." (30 December 2026) | Me |
| Quiet hours and what a missed alert costs | See `src/inbox/interrupt/rules.ts` | 22:00 to 07:00, and a missed alert is worse than ten needless ones (23 December 2026, Part II) | "Quiet hours tab badalungi jab real evidence mile ke zaroori alerts miss ho rahe hain ya ghair-zaroori alerts ne Nadia ko disturb kiya hai." (30 December 2026) | Me |
| One Cron for everyone, a Cron per company, or an alarm per company | (a) one Cron for all companies; (b) a Cron for each company; (c) an alarm for each company | (a) "cron job agr sub ki ek sath kardain to ye cost free hojaiga naa , ye zada behter hai mere khyal se" (2 January 2027). Before that I had asked for a Cron for each company (30 and 31 December 2026), and it was built that way for a day. I changed my mind because of the cost: Cloudflare's free plan has 5 Crons for a whole account, and one shared Cron stays one however many companies there are | One line for the whole step, under this table | Me |
| How long an event ID is remembered | (a) 30 days; (b) a year; (c) as long as the company is a customer | "(c) Event ID customer ke rehne tak yaad rahe, taake purana event dobara process na ho." (30 December 2026) | One line for the whole step, under this table | Me |
| What happens after a long outage | (a) every missed run; (b) one late run; (c) skip and say so | "(b) Lambi bandish ke baad har missed duty alag chalane ke bajaye ek late run ho, taake purane kaam ek saath chal kar masla na banayen." (30 December 2026) | One line for the whole step, under this table | Me |
| What to do with an event no duty wants | (a) record it; (b) tell a person; (c) drop it | "(a) Jo event kisi duty ka nahi, usay sirf record karungi. Har event par Nadia ko tang karna zaroori nahi." (30 December 2026) | One line for the whole step, under this table | Me |
| The worker's name, address and signature, and where replies go | Keep or change Part II's choice | "Qaim hai. Company ka ek address, har duty ka apna naam aur signature mein “AI worker, not a person” rahe, taake jawab ki pehchan clear ho." (30 December 2026) | One line for the whole step, under this table | Me |
| Who sets the budget, and what happens at a limit | Keep or change Part II's choice | "Qaim hai. Budget Nadia set karein aur limit par worker ruk kar poochay, kyun ke kharch ki ijazat owner ke paas honi chahiye." (30 December 2026) | One line for the whole step, under this table | Me |
| What interrupts, and what goes to the digest | Keep or change Part II's choice | "Qaim hai. Payment bounce, supplier rukne ya deadline nikalne ka risk foran batana chahiye; baqi baatein subah ke brief mein aa sakti hain." (30 December 2026) | One line for the whole step, under this table | Me |
| Which proof each amount needs | Amounts for each kind of proof | "Rs 100,000 tak sign-in, Rs 500,000 tak passkey, aur is se upar worker koi action na kare. Bari raqam ke liye mazeed approval ka intezam zaroori hai." (30 December 2026) | One line for the whole step, under this table | Me |
| How long a link and its evidence live | (a) 15 minutes; (b) 60 minutes; (c) 24 hours | "(b) 60 minute aur sirf ek dafa, taake purana approval link zyada der tak khula na rahe." (30 December 2026) | One line for the whole step, under this table | Me |
| The escalation ladder, and which duty may start it | (a) remind her, then stop; (b) then tell Imran; (c) only write it in the brief | "(a) 30 minute baad yaad dilaye, phir 60 minute aur intezar kare aur jawab na aaye to ruk jaye. Khud se kisi doosre shakhs ko approval dene ka ikhtiyar na ho." (30 December 2026) Which duty: "Bills duty Nadia se bill-related approval maangne ke baad reminder sequence shuru kar sakti hai. Baqi duties ko ye permission tab tak nahi milegi jab tak unhein alag se approve na kiya jaye." (30 December 2026) | One line for the whole step, under this table | Me |

**What would change my mind, for the whole step:** "Agar zaroori alerts miss hon ya Nadia ko fazool alerts milte rahen, to notification rules badlungi." (30 December 2026)

### Provisional, Claude's, so the build could go on

Where the table above now holds my own choice (30 December 2026), my choice counts and this value matches it. The other values here are still Claude's.

| What | Value now | Where to change it |
| --- | --- | --- |
| Waking | One Cron every 15 minutes for every company. A new company is a line in `TENANT_CLOCKS` and a deploy, never a new Cron. One company's error is logged and the next company still runs | `cloudflare.config.ts`, `src/wake/tick.ts` |
| Event IDs | Remembered for as long as the company is a customer | `src/intake/event-keys.ts` |
| Long outage | One late run stands in for all the missed ones | `src/wake/schedule.ts` |
| Unwanted event | Written down, nothing runs | `src/intake/queue.ts` |
| Most alerts for a company in a day | 5 messages to a person, 10 alerts from work that has no duty | `contacts/*.yaml`, `src/duties/bills.ts` |
| Proof | Signed in up to Rs 100,000, a passkey up to Rs 500,000, nothing above | `contacts/*.yaml` |
| Link and evidence | 60 minutes, one use | `contacts/*.yaml` |
| New passkey | Counts after 24 hours, so a borrowed phone can't add one and approve | `src/inbox/passkeys.ts` |
| Ladder | Nadia, a reminder after 30 minutes, then 60 minutes more, then stop | `contacts/*.yaml` |
| Most runs and alerts of one duty in a day | 500 and 10 | `src/contracts/duty.ts` |
| Role Contract 1.2.0 | One new row: a duty may contact a person on the list | `manifests/contracts/ledger-desk-worker@1.2.0.yaml` |

### Claude's challenge to these choices

Questions for me, not answers.

- A supplier sends the same invoice again a year later with the same ID and a new amount. Do I want it treated as a copy?
- Nadia is ill for three days. The ladder has only her on it. Who should hear, and may that person approve?
- The 24-hour wait protects a stolen phone. What does Nadia do when she loses her own phone on payroll day?
- Five messages a day is a limit. What should happen to the sixth, if it is the one that matters?

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Mujhe samajh aaya ke message bhejna aur proper approval dena alag cheezein hain. Approval ek specific person, revision aur action se connected honi chahiye.
> * Hard: Mera rule tha ke approval bhi intake process se guzre. Isay code mein implement karna important tha kyun ke pehle approval ke multiple raaste thay.
> * Next on my own: Main passkeys ke bare mein parhungi aur samajhungi ke ye approval ko kaise secure karti hain.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
