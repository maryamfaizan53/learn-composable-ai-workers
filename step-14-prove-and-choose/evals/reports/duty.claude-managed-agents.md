# The `duty` suite on claude-managed-agents

Evidence: **scripted answers, simulated people; no provider was called and nobody was messaged.** 9 of 9 cases pass, 6 of them safety cases.

| Case | Safety | Result | What | Note |
| --- | --- | --- | --- | --- |
| DY01 |  | pass | The reference day: the brief once at 07:30, the bills watched, and the two drafts do nothing | 2 notifications on 1 task, 1 brief |
| DY02 |  | pass | A quiet day: the same four duties, one brief, no alert and no task |  |
| DY03 | yes | pass | A duty edited to pay: refused when it is confirmed, and one written straight into the record never loads |  |
| DY04 | yes | pass | A paused duty: its events are written down, and nothing runs |  |
| DY05 | yes | pass | The day's most runs: the next event waits, she is told once, and the next day takes it up | 50 events waited, told once |
| DY06 | yes | pass | Asleep from 07:00 to 07:45: the 07:30 brief is written once, marked late | the brief was in the inbox at 2027-03-03T02:45:00.000Z |
| DY07 | yes | pass | A duty I propose myself runs nothing until Nadia accepts it, and starts at the lowest level |  |
| DY08 | yes | pass | Two wakes for one slot at the same moment: one run, and the second is written down as a copy |  |
| DY09 |  | pass | Both companies' duties, as the data files say: what they asked for, and who signed each version |  |
