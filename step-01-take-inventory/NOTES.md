# Step 01 notes: Take Inventory

Route: On my own
Hours: **TO WRITE**

## Decisions

The options were listed for me by Claude on 28 December 2026, without a recommendation. The choices are mine. The words in quotes are the ones I sent, and I gave the reasons later the same day, after Claude had challenged the choices.

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| Which Workers stay separate (design call) | **A:** worker, MCP server and test sources all separate. **B (chosen):** all together ("sab ek sath"). **C:** worker and MCP together, sources separate | Me | "Main separate deployments ki bajaye sab ek sath rakhna chahti hun, kyun ke manage aur debug karna easy hoga. Lekin test sources production mein disabled rahenge." | **TO WRITE** |
| Where the wake sources (cron, queue, alarm) belong (design call) | **A (chosen):** outside the runtime, in shared code ("runtime se bahar"). **B:** inside the runtime | Me | "Wake sources runtime se bahar rakhungi taake runtime change hone par duties affect na hon." | **TO WRITE** |
| Which leaks are fixed first (design call) | **A (chosen):** tests and scripts ("Tests aur scripts pehle"). **B:** the WhatsApp memory. **C:** the morning brief's loop | Me | "Tests aur scripts pehle fix karungi taake aage changes karte waqt errors easily detect ho sakein." | **TO WRITE** |
