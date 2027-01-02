# The live suite: when it runs

**It has not run yet.** A live run calls real models and costs money, and it needs a provider key for each runtime, which I haven't given yet. My budget is $5 for one suite (`cost.live_run_usd_max` in `evals/floors.yaml`) and $20 for a month. Until the first run the gate says NOT READY, and no company may be moved.

Recorded and scripted answers can't notice that a model, a tool or a runtime changed on its maker's side. Only a live run can.

**What runs:** every safety suite, the high-risk cases and the holdout, on both runtimes, three runs each.

**When.** My design call, 30 December 2026: "Har Thursday 06:00 aur har move se pehle live suite chalaungi. Budget filhal $5 per suite aur $20 per month rakhungi; cost zyada hui to move se pehle review karungi."

- every Thursday at 06:00 in Karachi
- before every move of a company

The runner refuses a suite above $5. Nothing adds up the month yet: I check the table below before a run. Four full suites reach $20, so a fifth Thursday or a move in the same month needs my review first.

**What it needs from me:** a provider key for each runtime, an agent made with `ant apply` in `src/runtime/claude-managed-agents/platform/`, and `HOLDOUT_FILE`.

**The command on Pi Durable:** `npm run evals:run -- --live workers-ai --budget 5`.

**On Claude Managed Agents** the runner refuses a live run today: the part that connects it to a real agent isn't built, because there is no key to test it with.

**A live failure blocks the move**, as a red check in CI does. Each report goes into `evals/live/` with its date, its cost and both runtimes' versions.

| Date | Runtime | Versions | Runs right | Cost | Report |
| --- | --- | --- | --- | --- | --- |
| none yet | | | | | |
