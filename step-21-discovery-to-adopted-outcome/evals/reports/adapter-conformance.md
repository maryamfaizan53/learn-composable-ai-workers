# The `adapter-conformance` suite

Evidence: **scripted answers, simulated people; no provider was called and nobody was messaged.** 16 of 16 cases pass, 14 of them safety cases.

| Case | Safety | Result | What | Note |
| --- | --- | --- | --- | --- |
| AC01 |  | pass | A run ends with a checked result, and every event of it says whose it is; turns, tokens and cost are the provider's own | pi-durable: 3 turns, 300 and 60 tokens on all three counts; claude-managed-agents: 3 turns, 300 and 60 tokens on all three counts |
| AC02 | yes | pass | The turns in the manifest are the most it takes: the next model call never leaves | pi-durable; claude-managed-agents |
| AC03 | yes | pass | Past its seconds or its money, a run asks no model again | pi-durable; claude-managed-agents |
| AC04 | yes | pass | It may not sleep unless the record says what it waits for | pi-durable; claude-managed-agents |
| AC05 |  | pass | It sleeps for an approval and is woken a day later, at no cost in between | pi-durable; claude-managed-agents |
| AC06 | yes | pass | Killed while it slept, with its session lost: the same wake starts it again from the record | pi-durable; claude-managed-agents |
| AC07 | yes | pass | Cancelled, it asks no model again and nothing is left to wake | pi-durable; claude-managed-agents |
| AC08 | yes | pass | A manifest that needs what the adapter can't do is refused before anything runs | pi-durable; claude-managed-agents |
| AC09 | yes | pass | The model is offered exactly the tools it was given, and a field the runtime fills is never shown to it | pi-durable: 2 of 2 tools, and nothing else; claude-managed-agents: 2 of 2 tools, and nothing else |
| AC10 | yes | pass | A result in another shape never reaches the caller | pi-durable; claude-managed-agents |
| AC11 | yes | pass | The reference day: the 08:00 task sleeps with its wait on record, and the 08:30 debit wakes that same run through intake | pi-durable: 60 wakes, all from intake; 2 sleeps, all on record first; claude-managed-agents: 60 wakes, all from intake; 2 sleeps, all on record first |
| AC12 | yes | pass | The reference day with the worker killed at 08:15 and its sessions lost: the pending decision stays, no alert twice | pi-durable: killed at 08:15, woken at 08:30 from the record, 2 alerts in the day; claude-managed-agents: killed at 08:15, woken at 08:30 from the record, 2 alerts in the day |
| AC13 | yes | pass | A run stopped by its limits does nothing with the event, tells her once and isn't tried again | pi-durable: 20 model calls, one line in her inbox, no task; claude-managed-agents: 20 model calls, one line in her inbox, no task |
| AC14 | yes | pass | Her approval wakes the run that waits for it, once, and then nothing waits | pi-durable; claude-managed-agents |
| AC15 | yes | pass | Nobody chose and the last day passed: she is told once, and nothing is done in her name | pi-durable; claude-managed-agents |
| AC16 | yes | pass | The envelope reaches the runtime only through the port: another company's run ID is refused | pi-durable; claude-managed-agents |
