# Step 16: workers that work together

Evidence in this file is **simulation**: scripted answers, the real migrations with forced row-level security, no model called, nothing deployed.

## Decisions

Every row marked **Claude, provisional** is waiting for me: I asked to go on without stopping, and I will confirm or change each one.

| Decision | Options | Chosen | Why | Who |
| --- | --- | --- | --- | --- |
| How the two workers coordinate | (a) a direct, typed handoff from one worker to the other; (b) a coordinator that owns the task and gives work to each; (c) each publishes events and the other's duties react | (a), carried by a queue and taken in through the receiver's own event intake | There are two workers and one kind of work between them. A coordinator would be a third thing to run and to trust, and with events nobody can say who was asked. A third worker is one more line in a manifest | Claude, provisional |
| A stale revision | (a) refuse, and the sender decides again; (b) reload, and the receiver goes on | (a) | The receiver doesn't know why the sender asked. Only the sender can say if it still holds | Claude, provisional |
| Who owns the task meanwhile | the sender, the receiver | The sender, always. The receiver owns only its own checklist line | One place to look, and one name to ask when it is stuck | Claude, provisional |
| Hop limit | 2, 3, 5 | 3 | The first try and two more. A task that moved three times in one morning needs a person | Claude, provisional |
| No answer | try again, tell a person, drop it | After 4 hours the record says so and the owner's inbox gets one line | Asking again adds a copy and no answer | Claude, provisional |
| When a bill's change is handed over | when an email arrives, when the options change, when a bill leaves the approved run | When it leaves the approved run | That is what changes the close. Other changes would be noise for Imran | Claude, provisional |
| Which worker says so | the model asks with a tool, code sees it in the checked options | Code | The fact is already in the record, so no model has to notice it | Claude, provisional |

What would change my mind about the first row: TO WRITE (mine).
