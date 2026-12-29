# The price of a worker that is handed over

Written by `npm run price` from [price.yaml](price.yaml). Don't edit it by hand. I chose the price on 30 December 2026. The estimates under it are Claude's, and mine to correct.

**Read this first.** No client has paid, no real close has been accepted, and nobody has timed the support. So every total here is an **estimate**. Roshan Bakers is made up.

## What the client pays

- No monthly fee.
- Rs 15,000 for each month-end close that the client's accountant accepts. A close that is sent back costs nothing until it is accepted.
- 2 percent less on a close that is paid within five days.

For 3 branches with every close accepted, that is Rs 45,000 a month before the discount.

## One branch, one month

At 95 closes accepted in a hundred, in rupees:

| | Pi Durable | Claude Managed Agents |
| --- | --- | --- |
| Model, for the month's work | 22 | 200 |
| Idle: looking and finding nothing | 11 | 127 |
| Runtime and database | 58 | 58 |
| The worker's computer, for the close | 60 | 60 |
| My support | 1,000 | 1,000 |
| Closes done again | 150 | 150 |
| **Cost** | **1,301** | **1,595** |
| **Cost of one accepted close** | **1,369** | **1,679** |
| Paid by the client, with the discount | 13,965 | 13,965 |
| **Left for me** | **12,664** (90.7%) | **12,370** (88.6%) |

Each made-up company runs on Pi Durable today ([CHOICE.md](../CHOICE.md)), so the first column is theirs. My own time is the largest cost in both, and it is the number I know least about.

## If five fewer closes in a hundred are accepted

| | Left for me now | Left at 90 percent | Change |
| --- | --- | --- | --- |
| Pi Durable | 12,664 (90.7%) | 11,779 (89.0%) | −885 |
| Claude Managed Agents | 12,370 (88.6%) | 11,485 (86.8%) | −885 |

**A month in which no close is accepted:** a branch pays Rs 0, and it still costs me about Rs 4,151 on Pi Durable, most of it hours to do the close again.

Each close that is refused loses its price and takes hours to do again. The model is a small part of that.

## Where each number came from

| Number | Value | How it is known | From |
| --- | --- | --- | --- |
| The rate for a dollar | 276.17 | documented | benchmarks/workload.yaml |
| Fee for each branch, a month | 0 | decided | step 20's NOTES.md, Decisions: mine, no monthly fee |
| Price of an accepted close | 15000 | decided | commerce/, and step 20's NOTES.md, Decisions: mine |
| Discount for paying early, percent | 2 | decided | commerce/; taken as always used |
| Closes accepted, percent | 95 | estimate | no real close has been accepted or refused yet |
| Briefs | 22 | estimate | benchmarks/workload.md, 1x, 3x and 10x alike |
| Mails and rows that a model sorts | 180 | estimate | benchmarks/workload.md: 214 requests at 3x, without the briefs and the drafts |
| Drafting requests | 12 | estimate | benchmarks/workload.md: two requests for each of 6 tasks |
| Requests asked again, as a factor | 1.1 | estimate | benchmarks/workload.md: one request in ten is asked again |
| Runtime, Rs | 58 | estimate | benchmarks/workload.md, runtime at 3x |
| The worker's computer, Rs | 60 | estimate | one close on the worker's computer, never run live; a guess on the high side |
| An hour of a person, Rs | 500 | estimate | DOES-IT-PAY.md, the higher of its two rates |
| Support for each branch, hours | 2 | estimate | nobody has timed it |
| A refused close done again, hours | 6 | estimate | nobody has timed it |

## What isn't in it

- Tax, and the fee of a payment provider.
- Finding the client, and the two weeks side by side.
- The time of the client's own people.
