# The handover to Roshan Bakers

The client and its people are made up. The terms are **provisional**: Claude proposed them, and I decide ([Decisions](../NOTES.md#decisions)).

## Who does what after go-live

| Job | Who | How often |
| --- | --- | --- |
| Reads the morning brief and decides on alerts | The owner | Every working day |
| Accepts or refuses the month's close | The accountant | Once a month for each branch |
| Stops the worker | The owner or the accountant | When in doubt |
| Starts it, and decides what happens to what was held | The owner | After each stop |
| Says how far the worker may go alone | The owner; the accountant for the close | After the weekly report |
| Watches that it runs, rolls it back, reads the traces | The client's IT person | Weekly, and after each release |
| Fixes the code, changes a model, runs the evals | Ledger Desk | On each change, and once a week |
| Answers an incident | Ledger Desk | Within 4 hours on a working day, otherwise by 10:00 the next morning |
| Owns the hosting accounts and their bills | Ledger Desk, until the client asks for a copy in its own accounts | |
| Owns the data | The client, always | |

## What we promise, and what we don't

- The client can stop the worker within one minute, without us. **To be measured on staging.**
- The evals run on each change and once a week. The client's IT person gets the weekly result.
- Data that may have leaked is reported within 24 hours of knowing.
- We don't promise that the model is always right. That is why a person decides on money and on every email that leaves.
- We don't promise a time in which every fault is fixed. We promise when we answer.

The price is in [PRICE.md](PRICE.md).

## The first two weeks

The worker runs beside the people, and both do the work.

| Day | What the client's team is shown | Done by the client, alone |
| --- | --- | --- |
| 1 | The brief, an alert and an approval | Approves one thing and refuses one |
| 2 | Stop, start and the list of what was held | Stops it, starts it and decides on three lines |
| 5 | A trace, from the first event to the last check | Says why one alert came |
| 8 | A rollback, on staging | Rolls back and starts it again |
| 10 | The weekly report | Decides whether the worker keeps its freedom |

**What was really shown, to whom and when: TO WRITE.** No client has been shown anything yet.

## The handover test

Someone who didn't build the worker takes the [runbook](RUNBOOK.md) and nothing else. We watch, and we don't help. They:

1. stop the worker for one company
2. roll it back
3. start it again, and decide what happens to what was held
4. find in a trace why one case failed.

We write down the time for each, and every place where they stopped to think. Then the runbook is changed and the test is run again. **Not done yet.** The notes go in [NOTES.md](../NOTES.md).

## How the client leaves

1. The owner asks, in writing. No reason is needed, and the month that has begun is the last one paid.
2. The worker is stopped on `/stop`.
3. The client gets two files: the worker's records (`npm run export:company`) and the books (`npm run export-books`). Both open without us.
4. The client checks them. To go on without us, [Mode 3](../RUN-IT.md#mode-3-an-independent-deployment) sets the worker up in the client's own accounts.
5. The company is deleted, and the list of what was deleted is sent ([an example](drills/deletion.md)).
6. The keys that suppliers, partners and the provider gave for this client are cancelled by whoever gave them.

Approvals don't move to the new place. They stay readable as history, and the worker asks again.
