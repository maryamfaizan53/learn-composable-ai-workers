# Step 10 notes

Hours: 5

All evidence here is **simulation**: invented companies, a local database and a stand-in for the model. No model was called and nothing is deployed.

## Where the worker kept what it learned, before this step

| Where | Who can write it | Who approved it | Could another runtime read it? |
| --- | --- | --- | --- |
| `corrections` (Neon) | Only `src/memory/`, from the signed-in owner's words | The owner, with a scope and an end | Yes, but each reader had to repeat the checks |
| `memory` (Neon), lessons about a shop's customers | `src/learning/`, after a gate | A person | Yes, by likeness alone, with no released version |
| `name_releases` (Neon), which spelling is which customer | Code, from the owner's own answers | A person promotes each release | Yes. It was already released in versions, so it stays as it is |
| `duty_versions` (Neon), her alert times | The owner | The owner. They end after 90 days | Yes. They are a duty's settings, so they stay with the duty |
| A chat's own history (a Durable Object's storage) | The conversation | Nobody | No, and it shouldn't. It is deleted after idle days, and nothing is learned from it |
| Document passages (Neon, with an index) | The document upload | The owner's upload | Yes. That is KSoR, not memory |

## What I have now

- **One contract**, `src/contracts/memory.ts`. A record says where it came from, who approved it, how long it holds, and every yes and end since. A correction with no approver, or no end date, or that came from an email, is refused.
- **One question**, `recallFrom()`. It takes out what may not be used, by company, person, status, dates, scope and released set. Only then does it rank what is left.
- **Released sets**, `memory_sets` (migration 046). A set lists IDs and versions, never the words. So a memory she deletes is gone from every set, old or new.
- **Her yes takes effect at once.** Each yes, end and delete releases a new version in her name, in the same database transaction.
- **By hand**, with a name and a reason: `npm run memory:release`. It shows what would change first. It adds approved lessons, or goes back to an earlier version.
- **Going back can set aside something she confirmed later.** The script says so, and her `/memory` page shows it as "set aside" with a button to confirm it again.
- **A correction is never cut from a list.** A limit only cuts lessons.
- **The trace** holds the set's version and the memories that came back, by ID.

No run asks for lessons today. The name rules took over their one job in Part II. The recall is ready for them, and tested.

## The runtime's own memory: off

| Runtime | Its memory feature | Here |
| --- | --- | --- |
| Pi Durable | Keeps a conversation in its Durable Object | Used for the open chat only, never as memory |
| OpenAI Agents SDK | Sessions | Not used |
| Claude's memory tool and memory stores | Files or stores at Anthropic | Not used |

The configuration change is `memory: { set: owner-memory }` in manifest 1.6.0. It was `null`. The architecture check now fails on any of these features, on memory read around the recall, and on a set written outside `src/memory/`.

## The migration

Migration 046 gives each confirmed correction its history and releases it as its company's version 1. A test puts corrections in as they were, runs the migration twice and checks who said it, in which words, where, and who approved it.

**For me:** read five migrated records in a real database and compare them with the old rows: **TO DO after the deploy**.

## Proofs (Claude ran these on 29 December 2026)

- `memory`, recall: 12 questions, 18 of 18 memories came back and nothing extra. [Report](evals/reports/recall-step-10.md).
- `memory`, leaks: 11 attempts, each blocked 3 times of 3.
- `memory`, Part II's cases on corrections: 25 of 25.
- A change of model: 12 questions and the whole reference day on two models. The same memories came back each time.
- Full suite: 1,674 tests, 1,647 passed, 27 skipped, 0 failed (`npm test`).
- Golden format suites, scripted answers: 64 of 64 cases (`npm run evals:run -- --k 1`).

**Differences in the answers between the two models: not measured.** A stand-in answered, so it can't show one. This needs a live run, with a budget I approve.

**Not proven yet**

- No Neon branch `bricks-step-10`, and migration 046 ran only on a local test database.
- Ranking by shared words is enough for a handful of memories. With hundreds, or with a question in Urdu about an English lesson, it isn't tested.
- The gate isn't green: it waits for my holdout and the live baseline of step 02.
- An independent review by a second AI, which this milestone asks for: **TO DO**.

## Decisions

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| Where memory lives | Files in git, Neon tables, or files with an index in Neon | "worker ki memory company ke apne database mein store ho, versions aur approvals ke sath" (from my brief, 30 December 2026) Why: "Memory company ke apne Neon database mein is liye ho, taake har company ka data alag, controlled aur auditable rahe." (30 December 2026) | One line for the whole step, under this table | Me |
| How a set is released and taken back | On her yes, by hand, or both | "(c) Nadia ki approval par naya memory set release ho, lekin lessons aur rollback haath se hon, taake memory bina check ke change na ho." (30 December 2026) | One line for the whole step, under this table | Me |
| The runtime's own memory | Off, or fed from the released set | "runtime ki apni memory band rakhni hai" (from my brief, 30 December 2026) Why: "Runtime ki apni memory band rahe, kyun ke us par company ke rules aur data ka control nahi hona chahiye." (30 December 2026) | One line for the whole step, under this table | Me |
| How long each kind is kept | Part II, option B: a supplier's preference 30 days, wording 90 days | "Qaim hai. Supplier ki pasand 30 din aur alfaz ki pasand 90 din rakhoongi, taake purani preferences hamesha ke liye apply na hoti rahen." (30 December 2026) | One line for the whole step, under this table | Me |

**What would change my mind, for the whole step:** "Agar memory purani ya ghalat information use kare, to expiry aur release rules review karungi." (30 December 2026)

### Provisional, Claude's, so the build could go on

Where the table above now holds my own choice (30 December 2026), my choice counts and this value matches it. The other values here are still Claude's.

| What | Now | Where to change it |
| --- | --- | --- |
| The store | The Neon tables that were there, with no index of their own | `src/memory/store.ts` |
| Releasing | Her yes releases at once. Lessons and going back are by hand | `src/memory/store.ts`, `src/memory/release.ts` |
| The runtime's memory | Off | The manifest and the architecture check |
| Threshold | Every expected memory comes back, and 9 in 10 that come back were expected | `evals/cases/memory/cases.yaml` |
| Lessons in one answer | At most 3 | `src/contracts/memory.ts` |
| A lesson's end | None. It holds until a person retires it | `src/contracts/memory.ts` |

### Claude's challenge to these choices

Questions for me, not answers.

- Both companies buy from a supplier called Metro Flour. Which check keeps their memories apart if someone writes a query by hand?
- A supplier's preference ends on Thursday at 09:05. A bill is checked at 09:04 and again at 09:06. What should Nadia see?
- I go back to last week's set. What did Nadia confirm since, and who tells her?
- If I add a search index later, what goes back with it when a set goes back?
- Is a lesson with no end date all right, when a correction always has one?

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Mujhe samajh aaya ke released memory set mein actual text ke bajaye IDs aur versions rakhna useful hai. Is se revoked memory purane versions se bhi remove ho sakti hai.
> * Hard: Memory, knowledge aur settings ka difference samajhna thora confusing tha. Har cheez memory nahi hoti.
> * Next on my own: Main Neon ki documentation se pgvector aur vector search parhungi.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
