# Step 01 notes: Take Inventory

Route: On my own
Hours: 3

## Decisions

The options were listed for me by Claude on 28 December 2026, without a recommendation. The choices are mine. The words in quotes are the ones I sent, and I gave the reasons later the same day, after Claude had challenged the choices.

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Which Workers stay separate (design call) | **A:** worker, MCP server and test sources all separate. **B (chosen):** all together ("sab ek sath"). **C:** worker and MCP together, sources separate | Me | "Main separate deployments ki bajaye sab ek sath rakhna chahti hun, kyun ke manage aur debug karna easy hoga. Lekin test sources production mein disabled rahenge." | "Agar future mein test data production mein jane ka risk ho ya MCP ki wajah se worker slow hone lage, to main components ko separate karne ka decision lungi. Mere liye system ki safety aur performance zyada important hai." |
| Where the wake sources (cron, queue, alarm) belong (design call) | **A (chosen):** outside the runtime, in shared code ("runtime se bahar"). **B:** inside the runtime | Me | "Wake sources runtime se bahar rakhungi taake runtime change hone par duties affect na hon." | "Abhi main wake sources ko runtime se bahar hi rakhna chahti hun. Lekin agar future mein koi runtime apna reliable scheduling mechanism provide kare, jo proper records bhi maintain kare, to main is decision ko dobara consider kar sakti hun." |
| Which leaks are fixed first (design call) | **A (chosen):** tests and scripts ("Tests aur scripts pehle"). **B:** the WhatsApp memory. **C:** the morning brief's loop | Me | "Tests aur scripts pehle fix karungi taake aage changes karte waqt errors easily detect ho sakein." | "Abhi meri priority tests aur scripts ki dependencies fix karna hai. Lekin agar kisi customer ko urgently runtime change karna ho, to main pehle zaroori production parts migrate karungi. Haan, security aur safety tests ko skip nahi karungi." |
| How the test sources stay out of production (design call) | **A:** a config switch. **B:** left out of the production build. **C (chosen):** a switch with a check before each deploy | Me | "Test sources config switch aur pre-deployment check ke through production mein disabled rahenge. Fake credentials production mein nahi honge aur browser sirf approved hosts access karega." | "Agar future mein test sources aur production ke darmiyan leakage ka risk aaye to components ko alag deploy karne ka faisla dobara review hoga." |

## My architecture, checked against the code

`ARCHITECTURE.md` holds my own six parts and six rules. Claude copied them in from my message and changed no word. Below is Claude's check, not my words. `npm run check:architecture` prints the lines behind each number.

| My rule | Today in the code | Where it gets fixed |
| --- | --- | --- |
| 1. Runtime packages only in `src/runtime/` | 18 imports outside it | Step 12, tests and scripts first |
| 2. Models only through `src/models/` | Holds: 0 calls outside it | - |
| 3. Channels don't write to the database; intake comes first | 2 writes in `src/channels/whatsapp/links.ts` (sign-in codes and links). WhatsApp messages also go straight to the conversation, not through event intake, which this script can't see | Step 8 |
| 4. No business action without `authorize()` | `authorize()` guards supplier replies, payment-run changes and remittance advice. Udhaar entries are posted by the udhaar door on its own check of the owner's yes: 2 places in `src/dsor/door.ts` | Step 4 |
| 5. Duties don't depend on a runtime | 3 lines in one file, `src/duties/level0.ts` | Step 12 |
| 6. Test sources off in production, no fake credentials, approved hosts only | Production's config names no test source. Both companies' browser lists hold only the test portal's host, so production has no real approved host yet. The switch and the deploy check aren't built | When the Workers are joined, step 2 on |

**Claude's challenge, and my answers.** Claude asked which part may call which, whether an owner's approval enters through event intake, what a deploy check would look at, and where output, inbox and contact, browser, computer and observability belong. My answers of 28 December 2026 are in `ARCHITECTURE.md`, in my own words.

What the code does today against them (Claude's check):

| My answer | Today in the code | Where it gets fixed |
| --- | --- | --- |
| Channels call event intake only | 13 imports in `src/api`, `src/mcp` and `src/inbox` go past intake, to the udhaar door, the tools, the policy, the duties and the records. No channel calls a model | Step 8 |
| The owner's approval enters through event intake | 4 places take an approval directly: the inbox page, the inbox in the chat, the link for one entry and the month-end link | Step 8 |
| Duplicate approvals never make duplicate entries | Holds in tests: two approvals of one revision, two clicks at once and two "yes" answers at once each act once (`test/evals/approval.test.ts`, `test/dsor/answer-race.test.ts`) | Keep it when approvals move |
| A deploy check, then a smoke test that signs in to the real services | Not built | Before anything is deployed as production |
| Placement of output, inbox, browser, computer, observability | Matches the bricks in `INVENTORY.md`; no conflict found | - |

**Two things still open in my rules (for step 8 and step 12):**

1. A question such as "kis ka kitna baaki hai?" from ChatGPT needs its answer in the same call, and event intake is a queue that answers later. Do reads get a door of their own, or does intake also answer at once?
2. The runtime may call duties, and duties must not know the runtime. Which part starts the runtime when a duty is due?

## The copy and its config

- The three Wrangler files are now one `cloudflare.config.ts` with five modes: dev, `staging`, `production`, `free` and `sources`. Cloudflare's own migration tool was run on the old files, and the results match, except the computer's container, which the tool can't convert and which was written by hand.
- `production`, `staging`, `free` and `sources` build. The dev mode wasn't built here, because its container needs Docker. Nothing is deployed.
- `wrangler` stays as the bundler that `cf` uses, and for the helper scripts.
- **First deploy, 2 January 2027, not finished.** I deployed `bricks-step-01-sources` (https://bricks-step-01-sources.kiryana-ai.workers.dev) and `bricks-step-01-free` (https://bricks-step-01-free.kiryana-ai.workers.dev), on the Neon branch `bricks-step-01`. Cloudflare refused the schedule (error 10072): the free plan allows 5 Crons for the account, and they are in use. So this worker answers its queue but doesn't wake on a schedule. Its dead-letter queue, its secrets and `free:check` are still to do. It is one bakery and one morning, not the whole reference day: see `RUN-IT.md`.

## Scores (28 December 2026, scripted answers, no model called)

| What | Result |
| --- | --- |
| Full test suite | 1,350 tests: 1,322 passed, 27 skipped, 1 failed. The failure was a temporary file left by an interrupted run; alone and without that file, the test passed |
| Reference day | Report: `evals/reports/reference-day-stand-in-2026-12-28.md` |
| Alerts (quiet days) and cross-tenant suites | 30 passed, 2 skipped |
| Typecheck, architecture check, gate | Pass. The first commit of `cloudflare.config.ts` had a type error in its `sources` mode; fixed the same day |

## My answer to Crescent Sweets

My words, 28 December 2026.

> Agar kal ko mujhe Pi runtime replace karna pare to main duties, approvals, permissions, policies aur data ko same rakhungi, kyun ke ye worker ka apna hissa hain, kisi specific runtime ka nahi.
>
> Morning brief ka loop aur WhatsApp conversation ke jo parts Pi se connected hain, unko naye runtime ke hisaab se dobara likhna parega.
>
> Payroll day ka schedule Cron aur Neon mein hai, is liye worker ke jagne ka mechanism same reh sakta hai. Bas jagne ke baad jo kaam worker perform karega, usko naye runtime ke saath connect aur test karna parega.
>
> Inventory ke mutabiq total 17 leak rows hain, jin mein se 9 scripts ki hain. Is liye mujhe lagta hai ke poora worker dobara banane ki zaroorat nahi hogi. Sirf runtime-dependent parts par kaam karna hoga. Lekin exact kitna waqt lagega, ye implementation ke baad hi pata chalega.
>
> Abhi main ye claim nahi karungi ke mera worker poori tarah runtime-independent hai, kyun ke abhi naye runtime par complete migration aur live model ke saath poore din ki working prove nahi hui hai.

## Inventory rows: my review

Five clean rows and two leaks rows, reviewed on 28 December 2026 with AI help. My words, as I sent them:

> 1. src/models/ — Isko main completely clean nahi kahungi. `index.ts` ki lines 5, 18 aur 27 mein Pi ka Models type import, export aur return ho raha hai. Provider library ka import allowed hai, lekin public type abhi bhi Pi se coupled hai. Isliye main isko clean with qualification rakhungi.
> 2. src/dsor/ — Is folder mein direct runtime imports nahi mile. `door.ts` ki line 42 par har call ke liye authority dobara check hoti hai. Main isko clean rakhungi, lekin Step 7 mein single door wali requirement address karungi.
> 3. src/policy/ — `authorize.ts` ki lines 54 aur 75–97 mein authorization aur approval checks code level par ho rahe hain. Ye directly Pi runtime par dependent nahi hain, isliye main isko clean rakhungi.
> 4. src/browser/ — `session.ts` ki line 4 mein agents/browser import ho raha hai, jo Cloudflare ki browser library hai, AI runtime nahi. `runner.ts` ki line 27 mein browser ka apna alarm bhi hai. Isliye main isko clean rakhungi.
> 5. src/duties/ — `store.ts` ki lines 76, 84 aur 96 se confirm hota hai ke duties aur unki versions Neon mein store hoti hain. Main folder ko clean rakhungi, lekin level0.ts ko separate leak hi rakhungi.
> 6. src/worker/index.ts — Lines 10–11, 469 aur 475 mein Pi ka Wake, SQLite storage aur onWake mechanism use ho raha hai. Ye actual runtime leak hai. Main conversation dependency Step 10 aur runtime host Step 12 mein address karungi.
> 7. src/triggers/approval-wait.ts — Lines 6, 22 aur 35–39 mein Pi ka Harness, signals aur sleeping state use ho rahi hai. Is file ke import references do scripts aur do test files mein mile hain, production worker ke source mein nahi. Isliye ye code-level leak hai, lekin main isko active production leak claim nahi karungi. Isko Step 8 aur Step 12 mein address karungi.
>
> Meri understanding ye hai ke sirf runtime import check karna kaafi nahi hai. Public types, storage, pending decisions aur wake mechanism bhi check karne chahiye, kyun ke runtime replace karte waqt ye dependencies bhi problem ban sakti hain.
> Ye static code review hai. Maine abhi runtime replacement ya live deployment test ka claim nahi kiya hai.

**Claude's check (not my words).** Every line I named holds what I say it holds, in this step's code. The import count for `approval-wait.ts` is right too: two scripts and two test files.

## Reflection

I wrote this once for steps 00 and 01 together, on 28 December 2026. My words, as I sent them.

**What I learned**

> Pehle mujhe worker aur runtime ka difference itna clear nahi tha, lekin ab mujhe samajh aa raha hai ke runtime sirf worker ko chalane ka ek zariya hai. Worker ki asal identity uski duties, permissions, policies aur responsibilities hain.
>
> Mujhe ye bhi samajh aaya ke runtime dependency sirf main code mein nahi hoti, balki scripts, tests aur triggers mein bhi ho sakti hai. Is liye sirf main files dekh kar ye kehna sahi nahi hoga ke worker runtime-independent hai.

**What was hard, and how I got past it**

> Mere liye sabse mushkil ye decide karna tha ke architecture ke kaunse parts ek doosre ko call kar sakte hain aur owner ka approval kis raaste se jana chahiye.
>
> Maine kaafi sochne ke baad decide kiya ke approval bhi Event Intake se jana chahiye, kyun ke main chahti hun ke har action ka proper record ho aur koi bhi security check bypass na ho.

**What I will learn next on my own**

> Main evals aur runtime adapters ko aur achi tarah samajhna chahti hun. Main practically dekhna chahti hun ke ek runtime ko doosre runtime se replace karne ke baad bhi worker apna kaam pehle ki tarah kar sakta hai ya nahi.

**My overall understanding**

> Ab mujhe samajh aa raha hai ke mera goal sirf Pi par chalne wala agent banana nahi hai. Main aisa AI worker banana chahti hun jo runtime change hone ke baad bhi apni responsibilities perform kar sake.
>
> Runtime change ho sakta hai, lekin worker ki duties, permissions, business rules aur owner ka control same rehna chahiye. Aur jo cheez abhi practically prove nahi hui hai, main usko completed ya proven claim nahi karungi.

### Step 01 alone

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Mujhe laga tha worker runtime par zyada depend karta hai, lekin 17 leak rows mein se 9 sirf scripts ki thin. Is se samajh aaya ke har dependency runtime ki nahi hoti.
> * Hard: Runtime, wake source aur bricks ka difference samajhna thora mushkil tha.
> * Next on my own: Main Cloudflare Durable Objects aur Cron Triggers ki documentation parhungi.

Corrected the same day, after Claude's questions. This replaces "Learned" above:

> Maine seekha ke runtime ki dependency sirf ek jagah nahi hoti. Kuch dependencies customer ke rozana kaam mein hoti hain aur kuch development aur maintenance mein. Runtime badalne par dono ko check karna zaroori hai, lekin pehle un dependencies ko identify karna hai jinke tootne se Nadia ka kaam ruk sakta hai. Isi liye sirf code chal jana runtime independence ka proof nahi hai.

My answer on which leaks Nadia would notice:

> Nadia ko foran pata chalne wali leaks: Jo 9 scripts aur src/ ke 8 runtime-dependent parts mein se rozana customer ka kaam chalate hain—khaas taur par morning brief ka loop, WhatsApp conversation, scheduled wake aur incoming events ko process karna. In mein se koi tootay to Nadia ka brief nahi banega, WhatsApp par kaam rukega ya pending task process nahi hoga.
>
> Sirf mujhe pata chalne wali leaks: Jo runtime ko configure, start, test, debug ya monitor karne ke liye hain, lekin Nadia ke rozana workflow ka direct hissa nahi. In ke tootne se development, deployment ya maintenance ruk sakti hai, magar zaroori nahi ke Nadia ko foran koi farq nazar aaye.

## After the live run of 2 January 2027

`run.md` and `trace.png` were made before one fix in `src/duties/bills.ts`, and the day wasn't run live again here. Step 07's live run showed the fault: when no "ask the supplier" option was kept at 08:00, the 08:30 draft was addressed to the word "supplier". The worker now reads the sender again from the message that opened the task. The test is R17 in `test/evals/resume.test.ts`. Claude made the fix and wrote this note.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
