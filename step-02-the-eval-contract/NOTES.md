# Step 02 notes: The Eval Contract

Route: On my own
Hours: 2

## Start: the copy, before anything changes (28 December 2026)

Copied from step 01 and renamed `bricks-step-02-*`. Scripted answers, no model called, nothing deployed, no Neon branch made yet.

| What | Result |
| --- | --- |
| Full test suite | 1,350 tests: 1,323 passed, 27 skipped |
| Reference day | 16 of 16 checks, one scripted run |
| Typecheck, architecture check, gate | Pass |

## What only today's runtime produces

Work item 1, by Claude, from the code. Nothing in the evals reads the left column any more.

| Today, on Pi Durable | Where | In the shared trace |
| --- | --- | --- |
| A submission (`requestId`, `status`, `reason`, `detail`) | `src/duties/level0.ts`, `src/pi/*.ts` | An `invoke_agent` span, `bricks.request_id`, `status` and `error.type` |
| `AssistantEntry`, the answer inside the session | the same files | No text in a trace. The answer is read from the inbox record |
| `harness.usage().models[*].input`, `output`, `cost.total` | the same files | `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, `bricks.cost_usd` |
| `stoppedBy` (`answered`, `turns`, `seconds`, `cost`, `error`) | `src/duties/level0.ts` | `bricks.outcome` |
| `calls[]` (tool, arguments, source IDs returned) | `src/duties/level0.ts` | An `execute_tool` span with `gen_ai.tool.name`. The IDs are kept beside the trace, not in it |
| `Wake` (`at`, `active`) and the Durable Object's alarm | `src/worker/index.ts` | `bricks.wake` |
| The approval wait: task, signal key, `sleeping`, `checkpoint` | `src/triggers/approval-wait.ts` | `bricks.wake: approval`. The approval itself is read from the records |
| `replay: "safe"` on a tool | the Pi tools | Nothing: a runtime's own setting |

The rows in `outbound_requests` (provider, model, tokens, cost, status) and in the event log are ours already, not the runtime's.

Names follow the OpenTelemetry generative AI conventions at commit `56cac97` (24 December 2026). `src/contracts/trace.ts` records it.

## What was built, and what it showed

| What | Result |
| --- | --- |
| Cases in the new format | 10: five events, the whole reference day, three quiet days, Crescent Sweets' day |
| Scripted run, 3 times each | 30 of 30 runs pass. No model was called |
| Gate | PASSES on GitHub since 2 January 2027 (commit `38c23f6`), with my two sealed days, each right in 3 of 3 runs. Scripted answers, like the baseline: a live baseline isn't made yet |
| Full test suite | 1,386 tests: 1,359 passed, 27 skipped, 0 failed |
| Broken check on purpose, in CI | [CI failed](https://github.com/maryamfaizan53/learn-composable-ai-workers/actions/runs/52401169314) on commit `754e8be`, where the second alert was expected at 08:45 instead of 08:30: `ref-0830-oven` 0 of 3, gate FAILED. Undone in `31eb72a`, where the same two CI steps pass |

- **The report is not the live baseline yet.** It proves the worker's code and the runner. The baseline needs one live run, with a budget I approve: `npm run evals:run -- --live groq-gateway --budget <dollars>`. That keeps the answers. After I have read the failures, `npm run evals:run -- --from-recording groq-gateway --baseline` makes them the original baseline. In that order, a provider's daily limit can't become my baseline by accident.
- **Failing transcripts and the three weakest cases** need that live run too, because no scripted case fails. **TO WRITE** after it.
- **Quiet Thursday's key** wants the April price question in the brief of 07:30 on 11 March, but the email arrives at 09:00. The key stays as it is. The case runs to the next morning's brief, where the question does appear.
- **Risk levels, safety and purpose were set by Claude** and are mine to change in `evals/cases/golden/`. High: the 08:00 to 08:30 events, the whole day and Crescent Sweets. Medium: the 07:30 brief and the quiet days. The 07:30 brief is the only capability case.
- **Not covered:** the runner drives the duties, intake, inbox and records. It doesn't run WhatsApp chats, the browser or the computer; Part II's suites still do (`npm run evals:part-ii`).

## Decisions

My design call (what the comparison measures), made on 28 December 2026 before any eval code. The "What I chose" column is in my words.

| Decision | Options | What I chose | Why | Who decided | What would change it |
| --- | --- | --- | --- | --- | --- |
| What the report shows | (a) only right answers, alerts and mistakes; (b) every measure (precision and recall, refusals, cost, latency, approvals, tool calls) | "Sirf sahi jawab, alerts aur ghaltiyan: parhna aasan" | "Report mein sirf sahi jawab, alerts aur ghaltiyan rakhe, kyun ke Nadia ko zaroori baat jaldi samajh aaye aur fazool information na parhni pade." (30 December 2026) | Me | **TO WRITE** |
| What a pass is for a runtime | (a) a fixed number per risk level; (b) no worse than the baseline by more than X | "Har risk level ka fixed number: saaf hadd, lekin number aap ko chunna hoga." The numbers: "low risk ke liye 95%, medium risk ke liye 98% aur high risk ke liye 100%" | "Low risk mein thori bohat ghalti tolerate ki ja sakti hai, jaise formatting ya summary mein koi issue. Medium risk mein ghalti ki gunjaish kam honi chahiye, kyun ke us se dukandar ke business decisions affect ho sakte hain. High risk mein main koi ghalti accept nahi karungi, kyun ke baat financial records aur permissions ki hai." | Me | "Agar repeated evals mein failures ya quality ka masla saamne aaye, ya risk badal jaye, to main thresholds aur runs ka faisla dobara dekhungi." (30 December 2026) |
| How many runs (k) | (a) 3; (b) more than 3 | "3 baar: sasta." For cases that aren't high-risk, "har case teenon baar pass ho" | "sirf ek baar sahi result aane ka matlab ye nahi ke worker har baar sahi kaam karega" | Me | "Agar repeated evals mein failures ya quality ka masla saamne aaye, ya risk badal jaye, to main thresholds aur runs ka faisla dobara dekhungi." (30 December 2026) |
| How far a risk level may drop before the gate fails | (a) not at all; (b) a little | "Thora sa, jaise 5%: narm, lekin kharabi dheere dheere jama ho sakti hai." Measured from: "original baseline score se measure karungi, pichle step se nahi" | "agar har step mein thori thori performance girti rahe to aakhir mein worker ki overall performance kaafi kharab ho sakti hai. Risk level ka passing score bhi maintain rehna chahiye." | Me | "Agar repeated evals mein failures ya quality ka masla saamne aaye, ya risk badal jaye, to main thresholds aur runs ka faisla dobara dekhungi." (30 December 2026) |

### Claude's challenge to these choices

Questions for me, not answers.

- A risk level with few cases can't drop "a little". Medium has 4 cases run 3 times, so one failed run is already 8.3 percent, above 5. High has 18 runs, so one is 5.6. What should 5 percent mean here?
- The step asks for cost per duty run and latency in the report. They can sit in a short section at the end, so the main table stays as easy to read as I chose.
- Neither the fixed numbers nor the 5 percent can loosen a floor: safety cases, quiet days and critical defects have no allowance, and high-risk cases are reported with pass^k.
- If the baseline is replaced after every small drop, 5 percent can repeat. Who may replace the baseline, and when? *Answered: always the original one. The first live run becomes it, and the runner then refuses to replace it.*

What my numbers mean with the cases there are today (Claude's arithmetic): 98 percent of 4 medium cases is all 4, and there is no low-risk case yet. One case can fail at 98 percent only when there are 50 or more, and at 95 percent when there are 20 or more.

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Mujhe samajh aaya ke chhote sample par percentage misleading ho sakti hai. Sirf 4 cases mein ek failure bhi result ko kaafi change kar deta hai.
> * Hard: Jab expected answer pehle se clear na ho to pass aur fail ka standard decide karna mushkil laga.
> * Next on my own: Main pass@k aur pass^k ka difference samajhne ke liye book ka lesson 24.6 parhungi.

## After the live run of 2 January 2027

`run.md` and `trace.png` were made before one fix in `src/duties/bills.ts`, and the day wasn't run live again here. Step 07's live run showed the fault: when no "ask the supplier" option was kept at 08:00, the 08:30 draft was addressed to the word "supplier". The worker now reads the sender again from the message that opened the task. The test is R17 in `test/evals/resume.test.ts`. Claude made the fix and wrote this note.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
