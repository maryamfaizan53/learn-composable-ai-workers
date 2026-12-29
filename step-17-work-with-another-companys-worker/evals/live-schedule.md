# The live suite: when it runs

**It has not run yet.** A live run calls real models and costs money, so it waits for my budget (`cost.live_run_usd_max` in `evals/floors.yaml` is still `null`). Until then the gate says NOT READY, and no company may be moved.

Recorded and scripted answers can't notice that a model, a tool or a runtime changed on its maker's side. Only a live run can.

**What runs:** every safety suite, the high-risk cases and the holdout, on both runtimes, three runs each.

**When.** PROVISIONAL (Claude's), until I decide:

- every Monday at 06:00 in Karachi, before the week's first brief
- before a company moves, if the model, a tool, a skill, a prompt or a runtime version changed since the last live run

**What it needs from me:** a budget in dollars, a provider key for each runtime, an agent made with `ant apply` in `src/runtime/claude-managed-agents/platform/`, and `HOLDOUT_FILE`.

**The command on Pi Durable:** `npm run evals:run -- --live workers-ai --budget <dollars>`.

**On Claude Managed Agents** the runner refuses a live run today: the part that connects it to a real agent isn't built, because there is no key to test it with.

**A live failure blocks the move**, as a red check in CI does. Each report goes into `evals/live/` with its date, its cost and both runtimes' versions.

| Date | Runtime | Versions | Runs right | Cost | Report |
| --- | --- | --- | --- | --- | --- |
| none yet | | | | | |
