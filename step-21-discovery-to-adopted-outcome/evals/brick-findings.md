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
