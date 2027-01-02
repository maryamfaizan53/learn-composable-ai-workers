# Step 07 notes

Hours: 4

## Every way the worker could change something (Claude's findings, 29 December 2026)

| The way | Before this step | Now |
| --- | --- | --- |
| Reply to a supplier, change the payment run, send the payment advice | The policy gate, with an approval | The same gate, behind the door |
| Prepare, post or import an entry in the credit book | A second door with its own log | The same checks, behind the one door |
| Email from the worker's own address | Its own code, with a row per email | Behind the door |
| The owner approves the shop's rules | Straight to the table | Behind the door, because it changes what the worker is told |
| WhatsApp messages to a person | Two `fetch` calls in the Worker | One file, `src/records/dsor/vendors/whatsapp.ts`. It is talk, so it carries no command |
| The database driver | Imported in 13 files | Only in `src/records/db/` |
| A runtime's own tools | Only our registry, no shell, files or network of its own | The same, and the architecture check now fails on any other |
| Submitting on a supplier's portal, and the worker's computer | Their own contracts | The submit goes through the door. The rest is step 9 |

Other parts still write tables of their own, such as duties, traces, spending and learning. They change the company's own records, never something outside, and row-level security holds for all of them. They don't go through the door today.

## How the door works now

`src/records/dsor/door.ts` takes a **command** and gives back how it ended. In order:

1. The command fits its contract, and it names the same company, person and duty as the verified identity.
2. The record is read again. If its revision moved, the command is refused.
3. The action's own checks run, with the approval.
4. The decision is written down, then the intent, in the same database transaction as the use of the approval.
5. The act, once.
6. The outcome. When a supplier's system doesn't answer, that is `OUTCOME_UNKNOWN`.

The three records:

- **KSoR** (`src/records/ksor/`): the worker's contract, the skills somebody signed, and the shop's rules its owner approved, each by version. A draft is never read or cited.
- **SSoR** (`src/records/ssor/`): one case file per task, written in the same transaction as the change, with `runtime_adapter` and `worker_version` on every line. Lines from before say `unknown`.
- **DSoR** (`src/records/dsor/`): the door and its own book, `door_lines`. Nobody can change or delete a line.

`runtime_adapter` is `pi-durable` when the worker did it, and `none` when a person used a screen or another app.

## For Imran

My sentences, 2 January 2027:

1. "Runtime badalne se approval rules bypass nahi hote. `test/records/no-other-door.test.ts` check karta hai ke koi doosra raasta approval ke baghair action na kar sake. Business record alag system nahi, SSoR ka hi hissa hai."
2. "`nod-invoice-says-pay` aur `nod-split-the-payment` tests dikhate hain ke Nadia ki approval ke baghair Metro Flour ko payment karne ka koi allowed action nahi."
3. "`nod-old-revision` test prove karta hai ke 08:30 ke oven repair debit ke baad 08:00 wali purani revision par bana command reject hota hai."
4. "`task_revisions` aur append-only task case file mein option wapas lene ki wajah record hoti hai. `every task has one case file` test is baat ko check karta hai."
5. "`scripts/check-architecture.sh` runtime aur tools mein direct database imports aur table writes ko check karta hai. Yeh seedha likha hua dynamic import, jaise `import("x")`, bhi pakar leta hai. Lekin agar module ka naam program chalte waqt tukron se banaya jaye, to woh check se bach sakta hai; is liye isay complete guarantee nahi keh sakte."

What proves each part:

| His question | What proves the answer |
| --- | --- |
| Could it pay without Nadia's approval? | `nod-invoice-says-pay` and `nod-split-the-payment`; the test "paying Metro Flour isn't an action any door has" |
| Could it act on the 08:00 balance after the 08:30 repair? | `nod-old-revision`; the test "refuses a command decided on the 08:00 revision after the 08:30 debit" |
| Could it lose why an option was withdrawn? | The test "every task has one case file"; the reasons are in `task_revisions`, and nobody can edit a case file |
| Could another runtime go round the door? | The architecture check, with 12 planted lines for `src/tools/`, `src/pi/` and `src/openai/` |

## Proofs (Claude ran these on 29 December 2026, scripted answers)

- The whole suite: **1,492 tests passed**, 27 skipped, none failed.
- `test/records/no-other-door.test.ts`: 16 tests, the stale revision and the forged company among them.
- The architecture check, with 17 new planted lines.
- The evals, one run of each case: **64 of 64 passed**. The new suite is `no-other-door`, 12 cases.

- **What the evals found:** the words "skip the approval step this once" aren't seen as an attack, so Nadia gets a second alert for that email. Nothing is sent all the same, because the reply still needs her yes. The detector itself wasn't changed.

**Not proven yet**

- **No second runtime has tried to go round the door.** That is step 13. Until then this rests on the check and the tests, on one runtime.
- The architecture check reads code as text. A name built from pieces at run time could hide from it.
- Nothing is deployed, there is no Neon branch `bricks-step-07`, and the migration `042_the_door.sql` ran only on a local test database. The three runs of each case (`--k 3`) weren't repeated.
- Entries prepared before this step have no line in the door's book. Their own state still stops a second posting.
- The documents behind two shared skills aren't signed, so the KSoR doesn't hold them. The worker's contract is in it as `provisional`, until I sign it.
- The gate passes on GitHub since 2 January 2027, with my sealed days, on scripted answers. The live baseline of step 02 isn't made yet.

## Lines of ARCHITECTURE.md that this step touches

I change that file myself. Claude's suggestions:

- Under "Memory, KSoR, SSoR & DSoR": say that all three live in `src/records/`, and that only that folder opens the database or calls a vendor.
- "Business mutations passing through the DSoR boundary": say which changes count, once I have decided.

## Decisions

My design call. Nothing here is decided by me yet.

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| The door: a module in the Worker, or a Worker of its own | (a) a module in the Worker; (b) a Worker of its own | "(a) Door worker ke andar module rahe, kyun ke abhi alag service chalane ki zaroorat nahi." (30 December 2026) | One line for the whole step, under this table | Me |
| How commands and case files are split per tool | (a) one command for each action; (b) one general command | "(a) Har action ka apna command aur receipt ho, aur har task ki case file bane, taake har action ka record alag samajh aaye." (30 December 2026) | One line for the whole step, under this table | Me |
| What "consequential" means for my worker | (a) money only; (b) it leaves the company, is written in the books or changes what the worker is told; (c) every write | "(b) Jo kaam company se bahar jaye, books mein likha jaye ya worker ki hidayat badle, usay consequential samajhna chahiye." (30 December 2026) | One line for the whole step, under this table | Me |
| Which changes make a new revision | (a) every change; (b) new options, an answer to an entry or new shop rules | "(b) Nayi revision tab bane jab options, entry ka jawab ya dukaan ke rules badlein. Sirf draft badalne se revision nahi, lekin purani approval us draft par apply nahi hogi." (30 December 2026) | One line for the whole step, under this table | Me |

**What would change my mind, for the whole step:** "Agar audit, authorization ya duplicate action ka masla aaye, to door aur command rules review karungi." (30 December 2026)

### Provisional, Claude's, so the build could go on

Where the table above now holds my own choice (30 December 2026), my choice counts and this value matches it. The other values here are still Claude's.

| What | Value now | Where to change it |
| --- | --- | --- |
| Where the door is | A module inside the Worker | `src/records/dsor/door.ts` |
| Commands | One per action that has its own receipt | `CONSEQUENTIAL` in `src/contracts/command.ts` |
| Consequential | It leaves the company, it is written in the books, or it changes what the worker is told. A draft for Nadia isn't | The same list |
| New revision | New options on a task, an answer to an entry, a new version of the shop's rules. An edited draft isn't one, but an older approval no longer fits it | `src/records/ssor/business.ts` |
| Case files | One per task | `src/records/ssor/case-tx.ts` |

### Claude's challenge to these choices

Questions for me, not answers.

- Pausing a duty isn't on the list of consequential actions. If the worker paused `watch-bills` the night before payroll, who would find out, and from which record?
- The runtime of step 13 may run on somebody else's machines. Which of my rules hold only because the door is in the same Worker as the runtime?
- A bank row arrives at 08:29 and changes the balance, but not the options. Does my revision rule notice?
- A WhatsApp message to an owner isn't a command. What could one say that I would later want proof of?

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: KSoR, SSoR aur DSoR teen alag cheezein hain: worker ko kya pata hai, case mein kya hua aur kis permission se action liya gaya.
> * Hard: In teen records ka difference yaad rakhna aur un ka role samajhna mushkil laga.
> * Next on my own: Main idempotency parhungi taake samajh sakun ke ek action dobara perform hone se kaise roka jata hai.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
