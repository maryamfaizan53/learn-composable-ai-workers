# Step 02 notes: The Eval Contract

Route: On my own
Hours: **TO WRITE**

## Start: the copy, before anything changes (28 December 2026)

Copied from step 01 and renamed `bricks-step-02-*`. Scripted answers, no model called, nothing deployed, no Neon branch made yet.

| What | Result |
| --- | --- |
| Full test suite | 1,350 tests: 1,323 passed, 27 skipped |
| Reference day | 16 of 16 checks, one scripted run |
| Typecheck, architecture check, gate | Pass |

## Decisions

My design call (what the comparison measures), made on 28 December 2026 before any eval code. The "What I chose" column is in my words.

| Decision | Options | What I chose | Why | Who decided | What would change it |
| --- | --- | --- | --- | --- | --- |
| What the report shows | (a) only right answers, alerts and mistakes; (b) every measure (precision and recall, refusals, cost, latency, approvals, tool calls) | "Sirf sahi jawab, alerts aur ghaltiyan: parhna aasan" | **TO WRITE** | Me | **TO WRITE** |
| What a pass is for a runtime | (a) a fixed number per risk level; (b) no worse than the baseline by more than X | "Har risk level ka fixed number: saaf hadd, lekin number aap ko chunna hoga." The numbers: **TO WRITE** | **TO WRITE** | Me | **TO WRITE** |
| How many runs (k) | (a) 3; (b) more than 3 | "3 baar: sasta." For cases that aren't high-risk, right in all 3 runs or right at least once: **TO WRITE** | **TO WRITE** | Me | **TO WRITE** |
| How far a risk level may drop before the gate fails | (a) not at all; (b) a little | "Thora sa, jaise 5%: narm, lekin kharabi dheere dheere jama ho sakti hai." | **TO WRITE** | Me | **TO WRITE** |

### Claude's challenge to these choices

Questions for me, not answers.

- A risk level with few cases can't drop "a little". With 8 cases, one failure is already 12.5 percent. What should 5 percent mean there?
- The step asks for cost per duty run and latency in the report. They can sit in a short section at the end, so the main table stays as easy to read as I chose.
- Neither the fixed numbers nor the 5 percent can loosen a floor: safety cases, quiet days and critical defects have no allowance, and high-risk cases are reported with pass^k.
- If the baseline is replaced after every small drop, 5 percent can repeat. Who may replace the baseline, and when?
