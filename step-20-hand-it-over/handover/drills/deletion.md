# Drill 2: a company asks to be deleted

**Simulation, on this machine.** `npm run drills:handover` plays it and writes this page. Two made-up companies live through the same day on a real Postgres engine that runs inside the test. Then one of them is deleted, with the same code as `npm run delete-company`. The drill on staging is still to do.

**Result:** 97 stores were emptied for the company. The other company kept every row it had, in all 102 stores.

## Stores that held something

| Store | Before | After | What was done | The other company, before and after |
| --- | --- | --- | --- | --- |
| provider_key_refs | 2 | 0 | deleted | 2 |
| provider_policies | 1 | 0 | deleted | 1 |
| allowance_uses | 6 | 0 | deleted | 3 |
| action_decisions | 4 | 0 | deleted | 0 |
| contact_contracts | 1 | 0 | deleted | 1 |
| intake_log | 62 | 0 | deleted | 6 |
| run_results | 62 | 0 | deleted | 6 |
| stop_moves | 1 | 0 | deleted | 1 |
| activity_records | 8 | 0 | deleted | 2 |
| worker_principals | 1 | 0 | deleted | 1 |
| run_waits | 1 | 0 | deleted | 0 |
| drafts | 2 | 0 | deleted | 0 |
| inbox_entries | 3 | 0 | deleted | 1 |
| brief_items | 1 | 0 | deleted | 1 |
| task_revisions | 2 | 0 | deleted | 0 |
| event_keys | 61 | 0 | deleted | 5 |
| tasks | 1 | 0 | deleted | 0 |
| duty_runs | 1 | 0 | deleted | 1 |
| schedule_wakes | 1 | 0 | deleted | 1 |
| duty_versions | 4 | 0 | deleted | 4 |
| duties | 4 | 0 | deleted | 4 |
| case_records | 2 | 3 | erased | 0 |
| matters | 1 | 2 | kept | 0 |

The other 79 stores held nothing of this company, before or after.

## Kept, and why

- **door_decisions** (kept): kept 1 year (founder's 40a): proof of approvals; holds no names or amounts
- **case_records** (erased): content erased, an erasure record appended; history not rewritten otherwise
- **matters** (kept): a case file's id and kind only, such as udhaar-close:2026-12; its records are erased above
- **audit_log** (kept): kept like door_decisions (founder's 40a, 1 year): who signed in, changed roles, approved or deleted; no names or amounts
- **payments** (kept): proof of money received; kept until a tax adviser names the legal period

## Not reached by the script

A person finishes these by hand, and tells the company when it is done.

- **Durable Objects: each member's conversation**: held by Cloudflare: the script calls /admin/forget-conversations for each member when WORKER_URL and ADMIN_TOKEN are set; otherwise run it by hand
- **Workflows: close and reminder history**: Cloudflare keeps instance history for its retention period; ids hold the company id only
- **Worker logs**: hold company ids and correlation ids, never message text; expire on Cloudflare's schedule
- **Groq (model provider)**: governed by Groq's own data terms; nothing to call
- **WhatsApp (Meta)**: the owner's chat and Meta's copies stay under Meta's terms; the owner can delete the chat on the phone
