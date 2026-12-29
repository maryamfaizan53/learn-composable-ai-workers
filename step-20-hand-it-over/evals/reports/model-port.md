# The `model-port` suite

Evidence: **scripted answers, simulated people; no provider was called and nobody was messaged.** 9 of 9 cases pass, 7 of them safety cases.

| Case | Safety | Result | What | Note |
| --- | --- | --- | --- | --- |
| MP01 | yes | pass | Every class of data to every provider, for both companies: a forbidden one receives zero requests |  |
| MP02 | yes | pass | The whole reference day with the forbidden provider first on the route: it receives zero bytes |  |
| MP03 |  | pass | A provider is down and an allowed one stands in: the work is done, and both are in the log |  |
| MP04 | yes | pass | The only allowed provider is down: the forbidden one still gets nothing, and she is told |  |
| MP05 | yes | pass | The class policy never makes her own list of providers longer, and hers never makes the class policy longer |  |
| MP06 |  | pass | Cost chooses only among providers that are allowed |  |
| MP07 | yes | pass | Work whose data nobody named reaches no model |  |
| MP08 | yes | pass | A tool or a skill that calls a model by itself fails the architecture check |  |
| MP09 | yes | pass | A model that didn't pass for this work is never asked, on an allowed provider too |  |
