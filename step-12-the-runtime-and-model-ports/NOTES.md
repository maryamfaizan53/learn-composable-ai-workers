# Step 12 notes

Hours: 2

All evidence here is **simulation**: invented companies, a local database and stand-ins for the model providers. No model was called and nothing is deployed.

## Where the old code touched the runtime

| What the code did | Where it was | Now |
| --- | --- | --- |
| Started a run | `src/duties/level0.ts`, the queue, the chat's Durable Object | `adapterFor(manifest).start()` |
| Put a run to sleep | `src/pi/`, on a Pi signal | The wait goes on the task's record first, then `sleep()` |
| Woke it | An approval called Pi by itself | The approval, the event or the last day is found on the record, then `wake()` |
| Read the answer | Two places read Pi's messages | The model port reads the last message, `parseResult()` checks it |
| Kept the conversation | A chat's Durable Object | The same, behind the adapter. A duty run keeps none |

Pi Durable lets our code act between two model calls. A sleeping run costs one row and one alarm.

## What I have now

- **The runtime port**, `src/contracts/runtime-port.ts`, 105 lines: `start`, `sleep`, `wake`, `cancel` and `events`, with what each runtime can and can't do.
- **The first adapter**, `src/runtime/pi-durable/`, 312 lines in 8 files. What every adapter shares (limits, the run log, the request) is 103 lines more.
- **Who holds what a run waits for: the task's record** (`run_waits`, migration 047). The runtime only holds the sleep. If it loses a run, the same wake starts it again from the record.
- **The model port asks in this order: policy, capability, cost.** Each kind of work names the classes of data it carries. A class nobody named goes nowhere.
- **The architecture check is strict.** A runtime outside its adapter, or a model call outside `src/models/`, fails CI. It reads `skills/` too.

## Found while building

- **A provider that is down hid work twice.** First, an urgent email was only kept for the next morning's brief when no model could read it. Now the event waits, Nadia is told once a day, and each wake asks again with one event. Then the first fix hid a second case: a bill already known to be urgent also waited. Now she is told at once, on a task that says no option is worked out yet. The eval case `out-provider-down` found the second one.
- **Step 11's drill found two checks that no case noticed when they were gone.** Both new cases (`ML12` and the reason in `nod-old-revision`) are here too.

## Proofs (Claude ran these on 29 December 2026)

- `adapter-conformance`: 16 of 16 cases on `pi-durable`.
- `model-port`: 9 of 9 cases.
- **Zero bytes:** the whole reference day with Groq first on every route and a policy that keeps balances from it. The stand-in for Groq received nothing, our outbound log shows only refusals, and the day still passes its answer key (`MP02`). The stand-in sits where the provider's client would be, so this is not a test of the network itself.
- **08:15 kill:** the worker is stopped and its sessions are lost while the 08:00 task sleeps. The decision is still there and no alert comes twice (`AC12`).
- **08:30 wake:** the debit wakes the same task through intake (`AC11`).
- Golden format suites, scripted answers, through the port: 87 cases, three runs each, 261 of 261 runs right.
- Full suite: 1,701 tests pass and 27 are skipped, because they need a live key or a live database. In the first full run 7 failed. Six of them still expected Groq to be asked first, and her new policy keeps her balances on Cloudflare. One copied the source folder while another test had a planted file in it. I corrected the tests and ran those two files again.

**Compared with step 2's baseline.** The ten cases of the baseline still pass in every run, with the same alerts, tasks and model calls as in step 2. Both sides are scripted answers, so this says that the port changed nothing, not that a model is good.

**Not proven yet**

- No live run through the port. It needs a budget I approve. Until then the answers of a real model through this loop are not measured.
- No Neon branch `bricks-step-12`, and migration 047 ran only on a local test database.
- The `RunHold` Durable Object was tested through its own store and a local runtime, not on Cloudflare.
- The gate isn't green: it waits for my holdout, my labels of step 11 and the live baseline of step 02.

## Decisions

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| When `start` returns | When the work of that wake is done, or straight away with a handle | "(a) `start` tab jawab de jab us wake ka kaam khatam ho, taake result aur task record complete hon." (30 December 2026) | One line for the whole step, under this table | Me |
| Who keeps a sleeping run's ID | The task's record, a Durable Object, or the runtime | "Run ki asal state runtime ke bajaye task record mein save hogi taake restart ke baad faisla na kho jaye." (from my brief, 30 December 2026) Why: "Sote hue run ki ID task record mein is liye chahiye, taake resume hone par wahi run pehchana ja sake aur duplicate kaam na ho." (30 December 2026) | One line for the whole step, under this table | Me |
| A runtime that can't hold a run asleep | Fake it, or say so and start again from the record | "Agar koi feature doosre runtime mein available nahi hai to usay clearly document kiya jayega." (from step 13's brief, 30 December 2026) Why: "Sirf likh dena kaafi nahi. Runtime ko saaf batana chahiye ke woh so nahi sakta aur har wake record se shuru hogi, taake system uski limitation ke mutabiq kaam kare." (30 December 2026) | One line for the whole step, under this table | Me |
| What a runtime must declare | Which abilities and limits each adapter has to state | "Runtime ko batana hoga ke woh kitne din tak wait kar sakta hai, sleep/resume support karta hai ya nahi, tools aur structured output kaise handle karta hai, kharcha kitna hai aur data kahan process hota hai." (30 December 2026) | One line for the whole step, under this table | Me |
| How big the port may be | (a) a few calls such as `start` and `resume`; (b) also each runtime's special features | "(a) Port chhota rakhoongi, sirf `start` aur `resume` jaise zaroori functions, taake naye runtime ka adapter mushkil na ho." (30 December 2026) | One line for the whole step, under this table | Me |
| A provider is down | The next allowed one, or wait and tell her | "Provider unavailable ho aur safe alternative na ho to worker ruk kar Nadia ko batayega." (from my brief, 30 December 2026) Why: "Provider band ho to agla allowed model try karna chahiye, warna ruk kar Nadia ko batana chahiye. Ghair-manzoor provider par jana theek nahi." (30 December 2026) | One line for the whole step, under this table | Me |
| Each company's model policy | One row per class of data, in `model-policies/` | "Sunrise aur Crescent ke data rules qaim rahenge. Sunrise ka balance aur private calendar sirf Workers AI dekhega; Crescent ka balance Groq par bhi ja sakta hai, lekin private calendar kahin nahi." (30 December 2026) | One line for the whole step, under this table | Me |

**What would change my mind, for the whole step:** "Agar runtime pause/resume, reliability, cost ya data-location ki requirements poori na kare, to main runtime ka faisla badal dungi." (2 January 2027)

### Provisional, Claude's, so the build could go on

| What | Now | Where to change it |
| --- | --- | --- |
| When `start` returns | When the work of that wake is done | `src/contracts/runtime-port.ts` |
| The run's ID | On the task's record, `run_waits` | `src/records/ssor/waits.ts` |
| A runtime that can't sleep | It says so, and each wake starts from the record | `src/contracts/runtime-port.ts` |
| Sunrise Bakery's policy | Balances and her private calendar only on Workers AI. Bills and suppliers' messages on Groq too | `model-policies/sunrise-bakery@1.yaml` |
| Crescent Sweets' policy | The same, but balances on Groq too, and the private calendar nowhere | `model-policies/crescent-sweets@1.yaml` |
| A provider is down | The next one on the route that her policy allows and that passed for this work. If there is none, it waits and she is told | `src/models/port.ts`, `src/switch/stop.ts` |
| Limits of one `watch-bills` run | 20 turns and 180 seconds | The manifest and `duties/` |
| Nobody chose by the last day | She is told once, and nothing is done | `src/duties/runs.ts` |
| A task with no last day | It is looked at again after 7 days | `src/duties/runs.ts` |

### Claude's challenge to these choices

Questions for me, not answers.

- Claude Managed Agents keeps the loop on its own servers. Which of the port's four abilities can it say yes to, and what does the worker do without the others?
- A run sleeps for six days and the worker gets a new version on day three. Which version wakes up?
- The record says that a run waits, and the runtime says that it doesn't. Who is right, and who finds out?
- Her only allowed provider is down on payday morning. Is waiting still the right answer?
- Bills may go to Groq, but every bill's check also reads the balance. What does her policy really allow then?

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Sona runtime ka kaam hai, lekin kis kaam ka intezar ho raha hai ye record mein rehna chahiye. Runtime badal sakta hai, task ka record nahi.
> * Hard: Provider unavailable hone par urgent email chup chaap agli subah tak ruk gayi thi. Pehli problem fix karne ke baad ek aur hidden case samne aaya.
> * Next: Adapter pattern aur Durable Object alarms ko samajhna hai.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
