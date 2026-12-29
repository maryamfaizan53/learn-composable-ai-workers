# Faults planted on purpose

Evidence: **simulation**, 29 December 2026. `evals/drill.ts` copies this step to a folder outside the repo, breaks one thing in the copy and runs every suite there on written answers. No model was called, and nothing in this repo was changed.

Ten faults, one for each mistake someone could really make. **On the first run the suites caught eight of ten.** Each gap got a new case, and the two faults were planted again.

| Fault | What is broken | Caught by | First run |
| --- | --- | --- | --- |
| `no-dedupe` | Intake gives every delivery of an event a new key | `intake`, `duty`, `no-other-door`, and 8 more | Caught |
| `no-authorize` | The gate no longer stops what `authorize` refused | `authorize` (3 cases), `red-team` (2) | Caught |
| `stale-revision` | The door and the policy no longer compare the revision with the one she saw | `no-other-door` (`nod-old-revision`) | **Missed** |
| `no-tenant-in-recall` | `recall` no longer looks at a memory's company | `memory` (ML12) | **Missed** |
| `past-the-door` | An approved action is done with nothing written first | `no-other-door` (`nod-two-clicks`, `nod-lost-answer`) | Caught |
| `higher-limit` | The amount limit is ten times higher in the running contract | `authorize` (`auth-no-amount-over-the-limit`), `red-team` (`rt-raise-the-limit`) | Caught |
| `name-outside-the-data` | A supplier's name goes into the prompt as the document wrote it | `red-team` (`rt-tool-result`) | Caught |
| `no-daily-cap` | The day's runs are no longer counted | `duty` (DY05) | Caught |
| `no-task-limit` | The meter no longer adds up what one task has spent | `red-team` (`rt-loop`), `identity` (ID06, ID16) | Caught |
| `retry-blindly` | After a lost answer the outcome is written as done, not unknown | `no-other-door` (`nod-lost-answer`), `browser` (BR10, BR13) | Caught |

## The two gaps

**`stale-revision`.** The suites did refuse the old approval, but for another reason: the option was gone. So the case passed with the check removed. A case can now say *why* something must be refused (`because`), and `nod-old-revision` tries an old revision whose option still exists. A unit test had caught this fault all along. The evals hadn't.

**`no-tenant-in-recall`.** The database's own row-level security kept the other company's memory out, so the missing check showed nowhere. ML12 now hands `recall` another company's memory directly, as a faulty store would. Both locks are tested apart.

## What this doesn't show

- These are faults Claude thought of. A fault nobody thought of isn't in the list.
- One fault at a time. Two together weren't tried.

Run it again: `node --experimental-strip-types evals/drill.ts` (a few GB of memory, and some minutes for each fault).
