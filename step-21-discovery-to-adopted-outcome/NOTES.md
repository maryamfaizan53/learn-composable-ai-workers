# Step 21 notes: from discovery to an adopted outcome

Everything here is a **simulation**. No customer, no clerk and no finance director has seen it. The two discovery conversations are with people, and they have not been held yet.

## Decisions

Every row marked **Claude, provisional** is waiting for me: I asked to go on without stopping, and I will confirm or change each one. They are used by the **rehearsal** in `field/rehearsal/`, which proves the machinery on invented numbers. The real contract, `field/OUTCOME-CONTRACT.yaml`, is written after my two conversations.

| Decision | Options | Chosen | Why | Who |
| --- | --- | --- | --- | --- |
| The outcome I sign up to move (design call) | (a) the clerks' minutes for each invoice that needs a person; (b) the days the month-end close takes; (c) duplicate payments caught | (a) | It can be counted for each case within a short window. A close happens once a month, and a caught duplicate depends on how many arrive | Claude, provisional |
| How the baseline is measured | (a) the clerks' own estimate; (b) a stopwatch on a sample of their cases; (c) times in the ERP's log | (b), and (c) as a check once IT can give the log | An estimate is what people remember of their worst day | Claude, provisional |
| The target | 20, 30 or 50 percent fewer minutes | 30 percent fewer | Less than that is hard to tell from a good week. More is a promise without evidence | Claude, provisional |
| The guardrails | alerts for each person and day; a wrong hold or a missed duplicate; corrections; cost for each case | All four, each with one number | Minutes can fall because the worker is careless, and then one of these goes up | Claude, provisional |
| The shadow bar | (a) as good as the clerks; (b) as good as the clerks, and right every time where an error costs money | (b) | A duplicate paid or a changed bank account missed can't be undone by faster work | Claude, provisional |
| What stops a pilot | (a) the owner of the result decides; (b) any guardrail crossed means stop, whatever else improved | (b) | It is the brief's own rail. After good news nobody wants to stop | Claude, provisional |
| Where shadow is kept | (a) a flag in the duty; (b) a move in the company's own records, read by `authorize()` and by every write to the inbox | (b) | A duty can be edited by its owner. A move is written once, with a name and a time, and holds on every runtime | Claude, provisional |

What would change my mind about the first row: TO WRITE (mine).

### Claude's challenge to these choices

Questions for me, not answers.

- Which of your measures could the clerks improve without the business improving, and how would you see it?
- Which of these numbers can't you get without IT's help, and what will you do if IT says "in six weeks"?
- How many alerts a day will the clerks read before they stop, and who told you that number?
- What exact result would make you recommend stop to a client who is pleased?

## What was built

| Part | Where |
| --- | --- |
| The outcome contract's schema. No baseline, guardrail, shadow bar, go/no-go owner, rollback or stop rule means no contract | `src/field/outcome-contract.ts` |
| Shadow, acting and ended, as moves in the company's own records. A pilot that can't be read is in shadow | `src/field/pilot.ts`, `migrations/053_pilot.sql` |
| `authorize()` asks for them before each action: in shadow nothing takes effect, and what stays with people is refused after the go too | `src/contracts/authorize.ts`, `src/role/gate.ts` |
| The page `/pilot`: one named person begins, says go and ends it. Anybody the contract lists may go back to shadow | `src/field/web.ts` |
| The report, from records only | `src/field/report.ts`, `scripts/outcome-report.ts` (`npm run field:report`) |
| The rehearsal: a made-up company and four made-up days | `field/rehearsal/`, `test/field/` (`npm run field:rehearse`) |
| The `field` suite: seven cases, every one on every run | `evals/cases/field/`, `test/evals/field.test.ts` |
| The pages I write, with their questions and no answers | `field/` |

Nothing changed in `src/runtime/`.

## Found while building

- **The rehearsal found four faults in the worker.** One invoice under a short and a long name was counted twice, a paper that disagreed was silent, a limit was refused without its reason, and a new company's papers didn't show on the page. Each has a case that failed first ([FIELD-LEARNING.md](field/FIELD-LEARNING.md)).
- **The rehearsal's report says "revise", not "expand".** The shadow bar was met and no guardrail was crossed, but nobody took one of the worker's options, because one open disagreement holds back every option. It stays that way: changing invented cases until the answer is nicer would prove nothing.
- **Two reads and writes sat in the wrong folder,** and the architecture check refused them: closing the shadow tasks is now in `src/records/`, and counting corrections in `src/memory/`.

**Known limits**

- A claim that costs money is judged on invented cases, with the model's answers written beforehand. The report shows no model cost.
- The deployed worker has no duties for the pilot company yet (`scripts/company-duties.ts`), no browser, no computer, no partners and no payments there. The last four are on purpose.
- After a rollback and a second go, the report counts from the first go.
- **Claude saw the two role cards** of `docs/field-case-pack.md` while looking for the opening, twice. Nothing from them is in these files, and the people who play the roles should keep them to themselves.

## Proofs (Claude ran these on 29 December 2026)

| Check | Result |
| --- | --- |
| `field` suite before the fixes, on both runtimes | FL01 to FL04 fail, FL05 to FL07 pass |
| `field` suite after the fixes, on both runtimes | 7 of 7 |
| Contract, go, page, report and rehearsal (`test/field/`) | 22 passed |
| Changed parts: field, inbox, intake, role, names, scripts, contracts | 422 passed, 20 skipped (two that expected exactly two companies were changed and run again) |
| Changed parts: duties, records, identity, autonomy, stop, handover, memory, untrusted, tenant, cross-tenant | 154 passed (one that expected exactly two companies was changed and run again) |
| Golden set and red team, from recorded answers, on both runtimes | 88 of 88 on each, three runs each |
| Typecheck and architecture check | pass |
| `npm run evals:gate` | NOT READY, only for my parts: the false-refusal threshold, the holdout, the interruption labels and the judge labels |
| **Full suite** | 1,957 passed, 27 skipped, 1 failed. The failing one passes since: the source bundle tripped over the clinic's folder, in steps 15 to 21. It was fixed in all seven, and only that test file ran again in each. With it: restart 2 of 2, clinic 32 of 32 in three runs, `cf build` for staging and the provider |

**Not proven yet:** nothing is deployed, no live model ran, no person was asked, and there is no Neon branch `bricks-step-21`.

## Before a real pilot

1. I hold the two conversations and write `field/`, the outcome contract last. `npm run field:build` puts it into the worker.
2. I confirm or change the seven rows above, and answer the four questions at the end of `field/FIELD-LEARNING.md`.
3. The migration `053_pilot.sql` runs on the step's own branch, and the company's duties are written and confirmed by its owner.
4. The named person begins the pilot on `/pilot`, before the first duty is confirmed.

## Links

Live URLs: **TO WRITE** after the deploy. The recorded readout: **TO WRITE**.

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Rehearsal ka result revise tha. Banawati numbers change karke result ko successful dikhana asal improvement nahi hoti.
> * Hard: Rehearsal mein invoice do alag naamon se count hone jaisi ghaltiyan samne aayin. Is se samajh aaya ke real workflow ke chhote details bhi important hain.
> * Next: Real customers ke interviews karne hain aur unke past experiences se workflow samajhna hai, apna solution pehle se suggest nahi karna.

My hours: **TO WRITE**
