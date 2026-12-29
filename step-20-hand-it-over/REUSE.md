# What the second worker reused

Written by `npm run reuse` (scripts/reuse.ts). Don't edit it: change the script, or evals/brick-findings.md, and run it again.

## What the clinic's code runs on

Every file the clinic's worker reaches through its imports, generated files left out, blank lines not counted.

| | Files | Lines |
| --- | --- | --- |
| The clinic's own | 6 | 371 |
| Bricks, unchanged since the bookkeeping worker | 143 | 9,922 |
| Bricks that had to change | 21 | 1,174 |

So 96.8% of the lines it runs on are shared, and 3.2% are its own. **Read that with care:** a file counts as shared when it is imported, even if the clinic uses one function of it, and long shared files make the number look better than the work felt. The table below is the honest measure of the work.

## What was written or changed since step 14's code

| Kind | Files | Lines added | Lines removed |
| --- | --- | --- | --- |
| The clinic's data (contract, manifest, duties, policies, contacts, skill) | 8 | 168 | 0 |
| The clinic's own code | 5 | 347 | 0 |
| The clinic's contract for its results | 1 | 27 | 0 |
| The clinic's cases, fixture and tests | 9 | 683 | 0 |
| Bricks changed for the clinic | 25 | 103 | 56 |
| The bricks' tests changed or added | 6 | 22 | 13 |

## The brick changes, each in a commit of its own

- `2ed32dc` brick change 1, one job for each built worker, chosen when it is built
- `e761bd1` brick change 2, each worker brings its own book of actions to the one check
- `4fbbdde` brick change 3, a clinic's figures and data classes, which no older policy lets out
- `d6c11d2` brick change 4, a result is read by the schema the worker's own manifest names
- `fa7ad76` brick change 5, the door's one list of consequential actions gets the clinic's claim lock

The files they touched: `src/auth/roles.ts`, `src/browser/company-file.ts`, `src/computer/company-file.ts`, `src/contracts/command.ts`, `src/contracts/model-policy.ts`, `src/contracts/role-contract.ts`, `src/contracts/run-result.ts`, `src/contracts/runtime-port.ts`, `src/identity/activity.ts`, `src/models/class-policy.ts`, `src/records/dsor/policy/actions.ts`, `src/records/dsor/policy/approve.ts`, `src/records/dsor/policy/authorize.ts`, `src/records/dsor/policy/matrix.ts`, `src/records/dsor/policy/sandbox.ts`, `src/results/check.ts`, `src/results/make.ts`, `src/results/registry.ts`, `src/role/job.ts`, `src/role/no-equipment.ts`, `src/skills/shared.ts`.

## What the bricks couldn't do, and what was done about it

| Finding | What happened |
| --- | --- |
| The job of the worker was one file, made for one worker | Changed (1): each worker has its own built file, chosen when it is built |
| The approval knew only the bookkeeping worker's actions | Changed (2): each worker brings its own book of actions to the one check |
| The money rules had no word for a claim or its sessions, and the data classes none for a patient | Changed (3): two figures and three classes. A policy written before them lets none of the three out |
| A result was read by one worker's schema | Changed (4): the manifest names the schema |
| The door has one closed list of consequential actions, and refused the clinic's | Changed (5): one name added. The door refused it until then, which is what it is for |
| The queue's handler is bound to the bakery's events | Not changed. The clinic calls `receive()` itself. A third worker should make this a brick |
| A duty can't be monthly | Not changed. The claims' duty looks every day and acts from the 1st to the panel's last day |
| The event for an email from outside is called "supplier-email" | Not changed. A panel and a patient aren't suppliers, so the name is wrong for the clinic |
| The contact contract has no receptionist | Not changed. Usman is a "viewer", who can read and approve nothing |
| The bricks' own tests ran on the bookkeeping worker for changes 1 to 4, before the clinic's code existed | Changes 3 and 4 were first used by the clinic later the same day. Change 5 came from a failing clinic test |

## What it cost

| | The bookkeeping worker | The clinic's worker |
| --- | --- | --- |
| Hours of a person | **TO WRITE** (Part II and steps 1 to 14) | **TO WRITE** |
| Money spent on models and hosting | **TO WRITE** | Rs 0 so far: no live run and no deploy |
