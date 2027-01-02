# Step 20 notes: hand it over

Everything here is a **simulation**: Roshan Bakers, its people and every number about a real customer are made up.

## Decisions

I asked to go on without stopping, so Claude built every row with a choice of its own first. I confirmed or changed each one on the date in its last column.

| Decision | Options | Chosen | Why | Who |
| --- | --- | --- | --- | --- |
| How fast an operator can stop the worker | (a) at the next 15-minute tick; (b) at the next action, one click by anybody I name, no signature | (b): nothing new starts from that moment, and a run on its way stops before its next action that matters. I promise one minute | A stop that needs a passkey at 2 a.m. isn't a stop. One minute covers opening the page and reading what it says. My words: "Stop switch activate hone par naya kaam start nahi hoga aur running task agle important action se pehle ruk jayega." And: "(a), worker ko 1 minute ke andar rokne ka wada hoga. Agar testing mein yeh waqt consistently achieve na ho to promise badlega." | Me, 30 December 2026 and 1 January 2027 |
| Who may stop, and who may start | (a) the owner for both; (b) the owner or the accountant stops, only the owner starts | (b) | "(b), owner ya accountant worker rok sakte hain, lekin dobara sirf owner chala sakta hai. Restart se pehle stop ki wajah resolve honi chahiye; approval stop ko override nahi karegi." | Me, 1 January 2027 |
| What happens to what arrived meanwhile | (a) it runs when the worker starts; (b) it is dropped; (c) it is listed, and a person says yes or no to each | (c) | "(c), bandish ke dauran aane wale har task ki list banegi aur har task par alag haan ya nahi hogi. Sab tasks automatically run nahi honge." | Me, 1 January 2027 |
| What an approval from before the stop is worth | (a) it still counts; (b) it is asked again | (b), for approvals and for signed payments | "(b), bandish se pehle wali manzoori dobara leni hogi, kyun ke purani approval ko restart ke baad automatically use nahi karna chahiye." | Me, 1 January 2027 |
| How fast I answer an incident | 1, 4 or 24 hours | 4 hours on a working day from 09:00 to 18:00 in Karachi, and by 10:00 the next morning otherwise. The client's stop doesn't wait for me | "Din mein 09:00 se 18:00 ke darmiyan 4 ghante mein jawab dungi. Is waqt ke ilawa, aur 22:00 se 07:00 ke quiet hours mein, agli subah 10:00 tak jawab dungi." | Me, 1 January 2027 |
| How often the evals run, and who reads them | each change; each night; each week | On each change to the code, by the gate, and once a week from live runs. I read the weekly one, and the client's IT person gets a copy | "Har code change par evals chalengi aur hafte mein ek live run hoga. Main results parhungi aur client ke IT ko copy milegi. Thursday 06:00 wala pehle ka schedule isi weekly live run ka fixed waqt hoga." | Me, 1 January 2027 |
| Who runs the worker after go-live | (a) their team runs it and I support them; (b) I keep running it | (a), after two weeks side by side | "(a), do haftay sath chalne ke baad client ki team worker operate karegi aur main support dungi. Agar team independently handle na kar sake to handover aage nahi barhega." | Me, 1 January 2027 |
| The price | (a) a fee for each month; (b) for each accepted close; (c) a small fee and a price for each accepted close | (b): Rs 15,000 for each accepted close and no monthly fee, 2 percent off when paid within five days. Claude had proposed (c), with Rs 5,000 a month for each branch | My answer in step 19: "har accepted close par Rs 15,000. Step 19 ka maqsad accepted close par payment lena hai, is liye monthly fee se behtar hai ke payment actual accepted result ke saath linked ho. Agar Imran us mahine koi close accept nahi karta to us mahine close fee nahi milegi. Is se customer ko bhi us kaam ki payment karni hogi jo us ne accept kiya hai." The 2 percent (1 January 2027): "(a), 5 din mein payment par 2% discount ki shart rakhein, agar supplier isay confirm kare." And whose it is: "Ledger Desk ka apna discount" (2 January 2027) | Me, 30 December 2026 and 1 January 2027 |

What would change my mind about the first row: TO WRITE (mine).

### Claude's challenge to these choices

Questions for me, not answers.

- Which of these promises would the client's lawyer test first, and what would you show them on that day?
- You promise a stop within one minute. Which part of that minute have you never measured on a deployed worker?
- If accepted closes fall from 95 to 90 in a hundred, what is left of your margin for a client with one branch?
- The accountant can stop the worker. What if the accountant is the person the worker's evidence speaks against?

## What was built

| Part | Where |
| --- | --- |
| The stop switch, one for each worker of each company. When it can't be read, the worker counts as stopped | `src/stop/switch.ts`, `migrations/052_stop_switch.sql` |
| It is asked by `authorize()` before each action, and by intake and the clock before each wake | `src/contracts/authorize.ts`, `src/role/gate.ts`, `src/intake/`, `src/wake/tick.ts` |
| The page `/stop`: who may stop, who may start, and what waits for a yes or a no | `src/stop/web.ts` |
| An operator's stop when the page is down. It can't start anything | `scripts/worker-stop.ts`, `npm run worker:stop` |
| The evidence pack, and the check of every link in `handover/` | `scripts/build-evidence-pack.ts`, `scripts/check-evidence-links.sh`, both in CI |
| Answers for a client's review, a risk reading, a runbook, a price and the handover page | `handover/` |
| Two drills that a script plays | `handover/drills/`, `test/stop/drills.test.ts` |
| Online evals may also watch a company that nobody moved, once it is handed over. The list is empty | `evals/online/` |

Nothing changed in `src/runtime/`, and no runtime knows that there is a switch.

## Found while building

- **The bills duty wrote its task although the worker had been stopped while the model was thinking.** The switch is now asked again after the model's answer and before anything is written.
- **The accountant could read the owner's private calendar entry** in the first version of the list. The list is now the owner's, a calendar entry is named only as "a change in the calendar", and the accountant sees a number.
- **A partner's agent got "wrong key" when the worker was stopped.** It now gets a clear no: the worker is stopped at the moment.
- **A released bill was lost at first.** Its signed envelope was kept as JSON, the database put the keys in another order, and the signature no longer matched. It is kept as text now.
- **An event that was only held was written down as a failed run.** Nothing ran, so there is no result.
- **`CHOICE.md` had a placeholder where two numbers belong,** in steps 15 to 19 as well. They are filled in from step 14's measurements.

**Known limits.** The clinic worker isn't on the `/stop` page yet, and what is held for it has no release. The page `/stop` shows no time in Karachi's zone, only UTC.

## The drills and the handover test

- **An incident at 02:00** ([record](handover/drills/incident.md)) and **a deletion** ([record](handover/drills/deletion.md)) were played by a script on this machine. Nobody was timed.
- **On staging, with a person and a watch: TO DO.** Time to stop: **TO MEASURE**. Which steps were unclear: **TO WRITE**.
- **The handover test, by someone who didn't build the worker: TO DO.** Who ran it, where they got stuck and what was changed: **TO WRITE**.

## Proofs (Claude ran these on 29 December 2026)

| Check | Result |
| --- | --- |
| Stop suite, 14 cases, all of them safety, on Pi Durable | 17 of 17 tests |
| The same suite on Claude Managed Agents | 17 of 17 tests |
| Changed parts: contracts, role, duties, policy, inbox, intake, stop, autonomy | 164 passed |
| Changed parts: case files, cross-tenant, records, runtime, canary, handoff, partners, results, commerce, browser, computer, clinic | 294 passed, 20 skipped |
| Suites: partner, handoff, commerce, autonomy, duty, intake, human, browser, portability | 162 passed |
| Changed parts: identity, interruption, screens, triggers, memory, privacy, observability, conformance, computer | 160 passed |
| Reports for the evidence pack, on both runtimes: partner 24, handoff 16, commerce 28, autonomy 23, equipment, clinic; the other suites 118 on Pi Durable and 161 on Claude Managed Agents | all passed (the autonomy suite failed once, for a missing folder, and passes since) |
| The evidence pack twice, a planted broken link, no secret and no certificate claimed in `handover/`, the price page | 8 passed |
| The two drills | 2 passed |
| Golden set and red team, from recorded answers, on both runtimes | 88 of 88 on each, three runs each |
| `npm run evals:gate` | NOT READY, only for my parts: the holdout, the interruption labels and the judge labels |
| Typecheck, architecture check, `cf build --mode staging`, `cf build --mode provider` | pass. The main mode also builds a container image, which needs Docker; this machine has none |

**Which tests ran:** the parts that changed. The full suite ran once at the end, on step 21's code, which holds all of this step's tests.

**Not proven yet**

- Nothing is deployed: no live URL, no staging drill and no Neon branch `bricks-step-20`.
- The promise of a stop within one minute hasn't been measured on this version.
- No lawyer and no security reviewer has read `handover/`.
- **Full suite:** not run on this step alone. It ran once at the end, on step 21's code.

## Before this can go live

1. I confirm or change the eight rows above, and the price.
2. I read `handover/TRUST.md` and `handover/risk.md` and sign them as mine, or correct them.
3. The migration `052_stop_switch.sql` runs on the step's own branch.
4. Both drills are done on staging, and somebody else does the handover test.
5. `evals/online/policy.yaml` gets the company's name under `watched`, and a shorter time than 24 hours if I want one.

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Worker ko model ke sochte waqt bhi roka ja sakta hai, lekin task ka record phir bhi save rehna chahiye.
> * Hard: Pehle version mein accountant ko Nadia ka private calendar nazar aa raha tha. Is se samajh aaya ke permissions ko har data source par alag check karna zaroori hai.
> * Next: OWASP Agentic Top 10 mein se ek risk choose karke apne worker mein uske against evidence check karna hai.

Corrected the same day, after Claude's check. This replaces "Learned" above:

> Worker ko stop karne ke baad bhi task record ho raha tha. Ab stop ke baad koi naya task record nahi hoga.

My hours: 4

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
