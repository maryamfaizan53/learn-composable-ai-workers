# What the field taught the worker

**Simulation.** These failures come from the rehearsal, a made-up company and four made-up days. The faults in the worker were real: every case below failed on both runtimes before its fix. The steps are those of [evals/FIELD-LOOP.md](../evals/FIELD-LOOP.md). The first entry from a real pilot goes on top.

The cases were committed while they failed (`ccc1f31`). The fixes came after, in a commit of their own (`c0aed8f`). The gate is the `field` suite: seven cases, every one on every run, on both runtimes.

| | FL01: one invoice counted twice | FL02: a silent disagreement | FL03: "no option", without the reason | FL04: papers missing on the page |
| --- | --- | --- | --- | --- |
| 1. The report | Shadow, case S02: the clerks saw two amounts for one invoice; the worker saw two bills | Shadow, case S02: a paper came in that disagreed, no email mentioned it, and the worker said nothing | Shadow, case S07: a bill above the limit, and the alert said only that nothing can be offered | Reading the new company's items: "papers behind it" was empty |
| 2. What the records show | Two open bills with the same number, "Ravi Soap" and "Ravi Soap (Pvt) Ltd." | The paper was taken in and marked as read. No brief item | The contract had refused, with its reason. The reason stopped there | The source's ID is in the task, but not on the page |
| 3. The case | `FL01`, with `FL05` as its guard: two towns stay two suppliers | `FL02` | `FL03` | `FL04` |
| 4. The cause | `src/money/ledger.ts`: names were compared letter by letter | `src/intake/queue.ts`: only mail and bank lines were weighed | `src/duties/bills.ts`: the reason was kept from the text | `src/inbox/inbox.ts`: it knew only the two bakeries' IDs |
| 5. The fix | Only the legal ending of a name is left out ("Pvt", "Ltd", "Limited") | A paper that disagrees goes into the next brief. No alert | The alert names the limit | Any company's IDs |
| 6. The gate | `field`, safety | `field`, safety | `field` | `field` |
| 7. The proof | Passes on both runtimes | Passes on both runtimes | Passes on both runtimes | Passes on both runtimes |

`FL06` and `FL07` guard the pilot itself: nothing takes effect in shadow, and one company's pilot never shows at another.

## Seen, and not changed

These are choices, not faults, so they are mine:

- **The same threat twice is two alerts** (case S09). It follows my own rule of 23 December: a supplier who threatens to stop deliveries is always told at once. Does that hold for a wholesaler with 220 suppliers?
- **Only the owner decides.** The clerks can read an item and can't choose an option. In a company with an accounts team, may they?
- **One disagreement holds back every option.** While two papers disagree on one bill, no option is offered on any other bill either, because the cash can't be worked out. That is why nobody took an option in the rehearsal, and why its report says **revise**.
- **My limit of Rs 500,000** was set for a bakery. A wholesaler's ordinary bill is above it.
