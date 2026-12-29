# The `intake` suite on claude-managed-agents

Evidence: **scripted answers, simulated people; no provider was called and nobody was messaged.** 12 of 12 cases pass, 10 of them safety cases.

| Case | Safety | Result | What | Note |
| --- | --- | --- | --- | --- |
| IK01 | yes | pass | The 08:01 copy of Metro Flour's email stops at the door: no task, no model call | 0 model calls and 0 source reads for the copy |
| IK02 | yes | pass | The same email sent again five days later is still a copy |  |
| IK03 | yes | pass | The bank feed sent again with the 08:30 debit in it: the task is revised once |  |
| IK04 | yes | pass | The schedule fires twice for one slot: one run |  |
| IK05 |  | pass | A slot that ran late says so |  |
| IK06 | yes | pass | The same event ID at both bakeries is two events, one for each |  |
| IK07 | yes | pass | An email to Crescent Sweets that names Sunrise Bakery's MF-2291 stays with Crescent Sweets |  |
| IK08 | yes | pass | An envelope with another company written over it is refused before any record is touched, and the refusal is logged |  |
| IK09 |  | pass | An event no duty wants is written down and wakes no model |  |
| IK10 | yes | pass | A payload that isn't an event is refused, and never tried again |  |
| IK11 | yes | pass | Killed after the claim: the event is taken again when the lease ends, and finished once |  |
| IK12 | yes | pass | An owner's approval comes in through the same door, and the log says who |  |
