# Step 01 notes: Take Inventory

Route: On my own
Hours: **TO WRITE**

## Decisions

The options were listed for me by Claude on 28 December 2026, without a recommendation. The choices are mine. The words in quotes are the ones I sent, and I gave the reasons later the same day, after Claude had challenged the choices.

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Which Workers stay separate (design call) | **A:** worker, MCP server and test sources all separate. **B (chosen):** all together ("sab ek sath"). **C:** worker and MCP together, sources separate | Me | "Main separate deployments ki bajaye sab ek sath rakhna chahti hun, kyun ke manage aur debug karna easy hoga. Lekin test sources production mein disabled rahenge." | **TO WRITE** |
| Where the wake sources (cron, queue, alarm) belong (design call) | **A (chosen):** outside the runtime, in shared code ("runtime se bahar"). **B:** inside the runtime | Me | "Wake sources runtime se bahar rakhungi taake runtime change hone par duties affect na hon." | **TO WRITE** |
| Which leaks are fixed first (design call) | **A (chosen):** tests and scripts ("Tests aur scripts pehle"). **B:** the WhatsApp memory. **C:** the morning brief's loop | Me | "Tests aur scripts pehle fix karungi taake aage changes karte waqt errors easily detect ho sakein." | **TO WRITE** |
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
