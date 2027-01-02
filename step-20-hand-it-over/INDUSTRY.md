# The second worker's industry

**My design call, 30 December 2026:** the bootcamp's fallback case, [Shifa Physio's billing desk](../docs/factory-case-pack.md). "Physiotherapy clinic ki billing is liye chuni, kyun ke is mein invoices aur billing ka repeat hone wala kaam hai aur worker ke shared capabilities ko doosri industry mein test kar sakte hain." Claude had built it first (29 December 2026), so that the work could go on.

## The screen

| The question | Shifa Physio | Passes |
| --- | --- | --- |
| Standing duties on a calendar | A brief every morning, the claims from the 1st to the 3rd, old claims every Monday | Yes |
| Events from outside, without a person | A corrected session, a panel's remittance by email, a patient's WhatsApp message | Yes |
| A record with money or dates that change | Sessions and their fees, a claim's lines, the day a claim stops being payable | Yes |
| A decision that a person must keep | Locking and sending a claim, writing off a short payment, a refund | Yes |

## The role, in plain words

The worker is the clinic's **billing desk**. It counts the sessions, prepares each panel's claim, matches what the panel paid, and says when a claim gets old.

- **It may do one thing, after Dr Ayesha's yes:** lock a claim in the clinic's billing system. A person sends it.
- **It never** sends a claim, writes off, refunds, marks something paid, or reads a clinical note.
- **Its model** gets a panel's name and a claim's figures, and may be asked only through Workers AI. A patient's name or note goes to no model at all.
- **It runs on Pi Durable**, because a claim waits for days for a yes, and on that runtime the same run can go on ([CHOICE.md](CHOICE.md)).

The data: the [Role Contract](manifests/contracts/clinic-billing-desk@1.0.0.yaml), the [manifest](manifests/clinic-billing-desk@1.0.0.yaml), the [duties](duties/clinic-billing-desk-duties@1.0.0.yaml), the [model policies](model-policies/shifa-physio@1.yaml), the [contacts](clinic/contacts/shifa-physio.yaml) and the [skill](skills/panel-claims/SKILL.md). **Nobody has signed any of it.** The work's owner is a stand-in, and that person still has to be named.
