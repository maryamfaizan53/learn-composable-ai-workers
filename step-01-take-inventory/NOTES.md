# Step 01 notes: Take Inventory

Route: On my own
Hours: 2

## Decisions

The options were listed for me by Claude on 28 December 2026, without a recommendation. The choices are mine. The words in quotes are the ones I sent, and I gave the reasons later the same day, after Claude had challenged the choices.

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Which Workers stay separate (design call) | **A:** worker, MCP server and test sources all separate. **B (chosen):** all together ("sab ek sath"). **C:** worker and MCP together, sources separate | Me | "Main separate deployments ki bajaye sab ek sath rakhna chahti hun, kyun ke manage aur debug karna easy hoga. Lekin test sources production mein disabled rahenge." | "Agar future mein test data production mein jane ka risk ho ya MCP ki wajah se worker slow hone lage, to main components ko separate karne ka decision lungi. Mere liye system ki safety aur performance zyada important hai." |
| Where the wake sources (cron, queue, alarm) belong (design call) | **A (chosen):** outside the runtime, in shared code ("runtime se bahar"). **B:** inside the runtime | Me | "Wake sources runtime se bahar rakhungi taake runtime change hone par duties affect na hon." | "Abhi main wake sources ko runtime se bahar hi rakhna chahti hun. Lekin agar future mein koi runtime apna reliable scheduling mechanism provide kare, jo proper records bhi maintain kare, to main is decision ko dobara consider kar sakti hun." |
| Which leaks are fixed first (design call) | **A (chosen):** tests and scripts ("Tests aur scripts pehle"). **B:** the WhatsApp memory. **C:** the morning brief's loop | Me | "Tests aur scripts pehle fix karungi taake aage changes karte waqt errors easily detect ho sakein." | "Abhi meri priority tests aur scripts ki dependencies fix karna hai. Lekin agar kisi customer ko urgently runtime change karna ho, to main pehle zaroori production parts migrate karungi. Haan, security aur safety tests ko skip nahi karungi." |
| How the test sources stay out of production (design call) | **A:** a config switch. **B:** left out of the production build. **C (chosen):** a switch with a check before each deploy | Me | "Test sources config switch aur pre-deployment check ke through production mein disabled rahenge. Fake credentials production mein nahi honge aur browser sirf approved hosts access karega." | **TO WRITE** |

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
- Don't run `npm run free:database` from this folder yet: it still points at Part II's trial database (Neon branch `ambient-step-04`), and `-- --fresh` empties it.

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

## Inventory rows: not verified yet

What I expect of each row, in my words. I haven't matched them with the source code yet, so none of them is verified.

- `src/models/`: "Ye clean hona chahiye, kyun ke model interface kisi specific runtime par dependent nahi hona chahiye."
- `src/dsor/`: "Ye clean hona chahiye, kyun ke business records mein changes runtime se independent hone chahiye."
- `src/policy/`: "Business policies runtime change hone se change nahi honi chahiye."
- `src/browser/`: "Browser capability ko kisi specific runtime ke saath tightly connect nahi hona chahiye."
- `src/duties/`: "Duties independent honi chahiye, lekin `level0.ts` ki separate leak row hai."
- `src/duties/level0.ts`: "Iski runtime dependency ko remove karna hoga."
- `src/worker/index.ts`: "Ismein identified runtime dependency ko isolate karna hoga."
- `src/triggers/approval-wait.ts`: "Approval ka mechanism kisi ek runtime par dependent nahi hona chahiye."

> Main actual imports aur inventory mein mentioned fixing steps ko source code ke saath match karungi. Jab tak verify nahi kar leti, main in rows ko verified mark nahi karungi.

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
