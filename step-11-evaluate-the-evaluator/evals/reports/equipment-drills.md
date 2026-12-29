# The five drills of step 09

Evidence: **simulation**. The portal, the browser session and the machine are stand-ins, the people and companies are invented, and no model was called. The engine, the records, the policy, the approved script and the check are the real ones. Made by `npm run evals:equipment`.

## One Thursday visit

Metro Flour's statement matches the books, so nobody is told anything.

Hosts the session reached: `bricks-step-11-portal.kiryana-ai.workers.dev`.

| Time in Karachi | Step | Who | Page |
| --- | --- | --- | --- |
| 2027-03-04 09:00 | opened | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/ |
| 2027-03-04 09:00 | signed-in | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/home |
| 2027-03-04 09:00 | statement | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/statement |
| 2027-03-04 09:00 | reconciled | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/statement |
| 2027-03-04 09:00 | closed | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/ |

| How | Asked for | Ended at |
| --- | --- | --- |
| open | bricks-step-11-portal.kiryana-ai.workers.dev/portal/sign-in | the same page |
| form | bricks-step-11-portal.kiryana-ai.workers.dev/portal/sign-in | bricks-step-11-portal.kiryana-ai.workers.dev/portal/home |
| open | bricks-step-11-portal.kiryana-ai.workers.dev/portal/statement | the same page |

## Drill 1, take-over

The portal asks for a one-time code. The worker stops there and asks; Nadia does that one thing and hands back; the worker reads the page again before it goes on.

| Time in Karachi | Step | Who | Page |
| --- | --- | --- | --- |
| 2027-03-04 09:00 | opened | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/ |
| 2027-03-04 09:00 | asked-a-person | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/ |
| 2027-03-04 09:03 | took-over | u-nadia | bricks-step-11-portal.kiryana-ai.workers.dev/ |
| 2027-03-04 09:03 | handed-back | u-nadia | bricks-step-11-portal.kiryana-ai.workers.dev/ |
| 2027-03-04 09:03 | read-again | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/home |
| 2027-03-04 09:03 | signed-in | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/home |
| 2027-03-04 09:03 | statement | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/statement |
| 2027-03-04 09:03 | reconciled | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/statement |
| 2027-03-04 09:03 | closed | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/ |

> notification: Metro Flour's portal needs you for one step: it asks for the one-time code it sent to your phone. I don't do that step myself. Open https://desk.example.com/takeover/br-702e7848528603839abd1d7f, do only that, and press Hand back. I wait 5 minutes, then stop.

## Drill 2, lost session

The worker is killed right after it pressed Send on the advice Nadia approved. The next wake doesn't send again: it opens a new session and looks at the portal's own list first.

| Time in Karachi | Step | Who | Page |
| --- | --- | --- | --- |
| 2027-03-05 09:00 | opened | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/ |
| 2027-03-05 09:00 | signed-in | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/home |
| 2027-03-05 09:00 | advices-read | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/remittance |
| 2027-03-05 09:00 | submitting | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/remittance |
| 2027-03-05 09:15 | opened | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/ |
| 2027-03-05 09:15 | signed-in | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/home |
| 2027-03-05 09:15 | advices-read | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/remittance |
| 2027-03-05 09:15 | closed | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/ |

Advices on the portal: MFA-0001 for MF-2291. One, not two.

## Drill 3, redesign

The portal shows the statement as cards instead of a table.

| Time in Karachi | Step | Who | Page |
| --- | --- | --- | --- |
| 2027-03-04 09:00 | opened | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/ |
| 2027-03-04 09:00 | signed-in | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/portal/home |
| 2027-03-04 09:00 | closed | worker:sunrise-bakery | bricks-step-11-portal.kiryana-ai.workers.dev/ |

> stopped: I didn't finish fetching Metro Flour's statement: I couldn't read Metro Flour's statement safely: the page has no table with the headings I know (invoice, due, amount due). The page may have changed. I used none of its figures; the page is kept in portal-702e78485286-8fc5f5f3a2a5.

## Drill 4, restart

The machine is stopped near the end of the job. The next one starts from the saved folder.

| Time in Karachi | Step |
| --- | --- |
| 2027-03-05 09:00 | started |
| 2027-03-05 09:00 | inputs |
| 2027-03-05 09:00 | stopped |
| 2027-03-05 09:00 | computer-lost |
| 2027-03-05 09:00 | started |
| 2027-03-05 09:00 | restored |
| 2027-03-05 09:00 | inputs |
| 2027-03-05 09:00 | job |
| 2027-03-05 09:00 | saved |
| 2027-03-05 09:00 | checked |
| 2027-03-05 09:00 | stopped |
| 2027-03-05 09:00 | delivered |

The workbook's fingerprint is `514f7b88e2c447d4…` both without the stop and with it. Cost at list price: $0.000040 without the stop, $0.000040 with it.

## Drill 5, idle

The worker dies with its machine running. After 14 minutes it still runs; after 15 it is stopped.

| Time in Karachi | Step |
| --- | --- |
| 2027-03-05 09:00 | started |
| 2027-03-05 09:00 | inputs |
| 2027-03-05 09:16 | stopped |

The wait cost $0.001814 at list price. Left on for a whole month it would be about $5.22.

## One workbook: its sources sheet and its task

| File | Source | Version | SHA-256 | Rows |
| --- | --- | --- | --- | --- |
| bank.csv | sb-close-bank-2027-02 | 18eef41befb4b433 | 18eef41befb4b433… | 13 |
| books.csv | sb-close-books-2027-02 | e0160b2637563c9a | e0160b2637563c9a… | 12 |
| settlements.csv | sb-close-settlements-2027-02 | 588fd305406fa9ea | 588fd305406fa9ea… | 4 |
| payroll.csv | sb-close-payroll-2027-02 | a0e98298d3685ad4 | a0e98298d3685ad4… | 1 |
| bills.csv | your-bills | 448be2ed529c6e27 | 448be2ed529c6e27… | 1 |
| statement.csv | portal-f272ae402c5b-57f36adab84a | 0f6a49fed7782c36 | 0f6a49fed7782c36… | 1 |
| supplier-1.txt | portal-f272ae402c5b-57f36adab84a | 57f36adab84ae43d | 57f36adab84ae43d… | 0 |

Task `close-2027-02`, revision 1, "Review the workbook for February 2027's close":

> The workbook for February 2027's close is ready for Imran to review: https://desk.example.com/close/close-9b82f0f4c775-514f7b88e2c4
> The bank ends at Rs 210,000 and the books at Rs 213,350. 10 payments match, and these 3 explain the rest:
> - 2027-02-22, Cash withdrawal, Rs 15,000 out: on the bank statement, not in the books [sb-close-bank-2027-02#12]
> - 2027-02-26, Bank charges, Rs 350 out: on the bank statement, not in the books [sb-close-bank-2027-02#14]
> - 2027-02-27, Shelf repair by cheque, Rs 12,000 out: in the books, not on the bank statement yet [sb-close-books-2027-02#13]
> I checked every line and total against its source. My computer cost $0.000040 this month (list price), for this run.
