# Step 16: workers that work together

Evidence in this file is **simulation**: scripted answers, the real migrations with forced row-level security, no model called, nothing deployed.

## Decisions

Every row marked **Claude, provisional** is waiting for me: I asked to go on without stopping, and I will confirm or change each one.

| Decision | Options | Chosen | Why | Who |
| --- | --- | --- | --- | --- |
| How the two workers coordinate | (a) a direct, typed handoff from one worker to the other; (b) a coordinator that owns the task and gives work to each; (c) each publishes events and the other's duties react | (a), carried by a queue and taken in through the receiver's own event intake | There are two workers and one kind of work between them. A coordinator would be a third thing to run and to trust, and with events nobody can say who was asked. A third worker is one more line in a manifest. My words: "Bills worker aur Close worker ke darmiyan typed handoff hoga." | Me, from my brief of 30 December 2026 |
| A stale revision | (a) refuse, and the sender decides again; (b) reload, and the receiver goes on | (a) | The receiver doesn't know why the sender asked. Only the sender can say if it still holds | Claude, provisional |
| Who owns the task meanwhile | the sender, the receiver | The sender, always. The receiver owns only its own checklist line | One place to look, and one name to ask when it is stuck | Claude, provisional |
| Hop limit | 2, 3, 5 | 3 | The first try and two more. A task that moved three times in one morning needs a person | Claude, provisional |
| No answer | try again, tell a person, drop it | After 4 hours the record says so and the owner's inbox gets one line | Asking again adds a copy and no answer. My words: "Deadline miss hone par Nadia ko inform kiya jayega." | Me, from my brief of 30 December 2026. The 4 hours are still Claude's |
| When a bill's change is handed over | when an email arrives, when the options change, when a bill leaves the approved run | When it leaves the approved run | That is what changes the close. Other changes would be noise for Imran | Claude, provisional |
| Which worker says so | the model asks with a tool, code sees it in the checked options | Code | The fact is already in the record, so no model has to notice it | Claude, provisional |

What would change my mind about the first row: TO WRITE (mine).

### Claude's challenge to these choices

Questions for me, not answers.

- The sender always owns the task. If the bills worker is switched off while the close worker works, who reads the answer?
- Four hours is long on closing day and short on a Sunday. Should the time depend on the day of the month?
- Only a bill that leaves the approved run is handed over. Would Imran also want to hear when one comes back into it?
- If a third worker comes, does each one still talk to each other one, or is that the day for a coordinator?

## What was built

- **The contract**, `src/contracts/handoff.ts`, version 1. It names the task, its revision and the kind of work. It never carries facts or a permission.
- **Sending**, `src/handoff/send.ts`. The run asks `authorize`, the door writes the handoff on the task's record, and only then is it queued. A model never touches the queue.
- **Taking**, `src/handoff/take.ts`. The message must equal the row in the company's own record. Then event intake, the stops, the deadline, the hops, the revision, the money and the receiver's own `authorize`, in that order.
- **The wait**, `src/handoff/wait.ts`. A Workflow waits for the answer until the deadline, then a person is told once.
- **The close worker**, `src/close/`. Its own contract, manifest, duty and result. It asks no model, and its deployed file holds none of the bills worker's duties, sources, browser or vendors (a test reads the file's list).
- **The dead-letter queues** are read by the bills worker, because the task is its own. Their owner by name: **TO WRITE** (mine).
- A company says which workers it has: `npm run company:worker -- sunrise-bakery close-worker on`.

## One change, two workers, one trace

At 08:30 on the reference day the oven repair takes MF-2291 out of Friday's payment run.

| Time | Worker | Span | Trace | Follows |
| --- | --- | --- | --- | --- |
| 08:30 | ledger-desk-worker/1.9.0 | `invoke_agent watch-bills` | 87173eb0-d0ec-4fa8-8ba3-1f8242b551df | |
| 08:31 | close-worker/1.0.0 | `invoke_agent keep-checklist` | the same | 87173eb0d0ec4fa8 |

The handoff carried `traceparent: 00-87173eb0d0ec4fa88ba31f8242b551df-87173eb0d0ec4fa8-01`. The task's record says: "08:30 ledger-desk-worker to close-worker, on revision 2: MF-2291 left the run of 2027-03-05; done at 08:31".

## The two drills, simulated

Both ran in the suite, on a simulated clock and queue. **On staging: still to do**, with me.

| Drill | What happened | Times |
| --- | --- | --- |
| HO13: the close worker is down | Two handoffs waited. When it came back, the old one was refused as out of date and the new one was done once | Down 08:31 to 08:41, done at 08:41 |
| HO14: a handoff that fails every time | One try and five more, then the dead-letter queue. The owner got one line, and a second delivery added none | The first try at 08:31 |

## Found while building

- **A handoff could still be done at the minute of its deadline,** after the owner had heard that nobody answered. The receiver now reads the record's state as well as the clock.
- **Asking again after a refusal said "sent".** It now gives back the refusal that is on the record.
- **The approval ladder of step 8 was missing from the Worker's list of exports** in `cloudflare.config.ts`. A deploy would have failed on it, or left it out. It is added here. Steps 8 to 15 still have the gap.
- **`npm run role:build` couldn't build a new contract**, because it loaded the old one first. It now writes, checks, and puts the old files back when the check fails.
- **The Role Contract asked every worker for a rule about money.** The close worker touches none, so an empty list is allowed for a worker that neither offers nor acts.

## Proofs (Claude ran these on 29 December 2026)

| What | Result |
| --- | --- |
| Handoff suite, 14 cases, both pairings, with the bills worker on each runtime | 16 of 16 tests pass on each |
| Duty, intake, identity, human, cross-tenant and the other older suites beside it | 159 pass, 2 skipped, 1 failed (DY09: the companies' duty files were older than the registry). Made again, and DY09 passes |
| Contracts, role, canary and what else changed | 290 pass; one snapshot was out of date, corrected, and it passes |
| The bookkeeping golden set, on recorded answers, three runs a case | 88 of 88 cases, 3 of 3 |
| Types and the architecture check | pass |
| `cf build --mode close` | builds |
| The gate | **NOT READY**, only for what waits for me: the false-refusal threshold, the holdout, and my labels for the interruptions and the judge |

**Not proven yet**

- Nothing is deployed: no queue, no Workflow, no live URL, no staging drill and no Neon branch `bricks-step-16`.
- The Workflow's wait was tested with a stand-in for Cloudflare's steps.
- The close worker asks no model, so "on the second runtime" shows that its runs start and end there. It says nothing about a model's answers.
- Nobody has signed the close worker's contract, and Imran hasn't read a note.
- **Full suite:** not run on this step alone. It ran once at the end, on the code of step 21, which grew from this one.

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Do workers ke darmiyan message aane se permission transfer nahi hoti. Receiving worker ko apne company record se task verify karna hota hai.
> * Hard: Deadline ke bilkul waqt par task complete ho sakta tha, jab ke Nadia ko pehle hi bata diya gaya tha ke jawab nahi aaya.
> * Next: Dead-letter queue, retries aur Cloudflare Queues ka process samajhna hai.

My hours: **TO WRITE**
