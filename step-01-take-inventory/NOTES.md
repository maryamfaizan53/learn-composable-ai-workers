# Step 01 notes: Take Inventory

Route: On my own
Hours: **TO WRITE**

## Decisions

The options were listed for me by Claude on 28 December 2026, without a recommendation. The choices are mine.

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Which Workers stay separate (design call) | **A:** worker, MCP server and test sources all separate. **B (chosen):** all together ("sab ek sath"). **C:** worker and MCP together, sources separate | Me | **TO WRITE** | **TO WRITE** |
| Where the wake sources (cron, queue, alarm) belong (design call) | **A (chosen):** outside the runtime, in shared code ("runtime se bahar"). **B:** inside the runtime | Me | **TO WRITE** | **TO WRITE** |
| Which leaks are fixed first (design call) | **A (chosen):** tests and scripts ("Tests aur scripts pehle"). **B:** the WhatsApp memory. **C:** the morning brief's loop | Me | **TO WRITE** | **TO WRITE** |
