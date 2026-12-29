# Answers to your security and AI review

For Roshan Bakers' IT and legal review. The client is made up, and so is every company in the evidence.

**Read this first.**

- Every answer links to its evidence. Where there is none, the answer is no.
- The evals ran on written answers with simulated people, on both runtimes. They prove that the rules hold in the code. They don't prove how good a live model's answers are.
- This version isn't deployed yet, so nothing here was measured on it live.
- We hold **no certification**: no SOC 2, no ISO 27001 and no ISO 42001. Nobody outside Ledger Desk has audited us.
- [The evidence pack](evidence/README.md) is built by a script from the code. It says itself what is missing.

## 1. Where is our data kept?

- **Books, tasks, approvals and memories:** Postgres at Neon. Each store is listed in [stores](../docs/stores.md) and, with counts, in [the deletion drill](drills/deletion.md).
- **Conversations and waiting work:** Durable Objects and queues at Cloudflare. Files of a close are in Cloudflare R2.
- **Region:** the database was set up in Asia (Singapore). **We don't promise a region.** Nothing in the code holds Cloudflare to one country: [the config](../cloudflare.config.ts) lets Cloudflare choose where the worker runs. If you need a fixed region, say so before we sign.

## 2. What wakes the worker, and how is it paused?

- A schedule every 15 minutes, and signed events: mail, bank rows, documents, the calendar, a payment provider, a partner's agent and another worker of yours. All of them come through [one intake](../src/intake/receive.ts).
- It may do only the duties your owner confirmed. The full list is [the duty file](../duties/ledger-desk-duties@1.6.0.yaml), and each company's own copy is beside it in [companies](../duties/companies/).
- **Pause everything:** the page `/stop` stops one worker of one company. A signed-in owner or accountant can do it, with no passkey. What arrives is held and never runs by itself ([stop suite](evidence/evals/stop.pi-durable.md)).
- **Pause one duty:** your owner switches it off by name. The rest goes on.

## 3. Which model providers see our data?

- Your [model policy](../model-policies/) names, for each kind of data, the providers that may see it. The bakery in our tests keeps balances and the private calendar on Cloudflare.
- No code but the model port may call a model, and [the architecture check](evidence/architecture.txt) fails if any does. A provider that isn't on the list gets zero bytes ([test](../test/evals/model-port.test.ts)).
- Each request is written in a log: the time, the duty and the provider, never the text. **No live log of your worker exists yet.**
- What a provider keeps is set by its own terms. We can't delete it there.

## 4. Which websites does it open, and where are the sign-ins?

- Only the sites in [the company's browser file](../browser/sunrise-bakery.yaml). An address that isn't listed is refused ([browser suite](evidence/README.md)).
- A sign-in is kept in the vault by name. The model never sees it, and no page can ask for it.
- Sending any form needs a person's approval.
- **Not proven on a real supplier's site.** Ours is a stand-in.

## 5. Which outside agents does it talk to?

- Only the partners in [the company's partner file](../partners/sunrise-bakery.yaml), with what may be sent to each: an invoice's number, amount, dates and state. Balances and other suppliers are never sent.
- A partner is cut off by taking its lines out of that file and its key out of the vault.
- Nothing a partner writes counts as an approval ([partner suite](evidence/evals/partner.pi-durable.md)).

## 6. How long do you keep data, and can we have it deleted?

- **Kept:** until you leave. Traces go after seven days.
- **Deleted on request:** 97 stores, in one transaction. [The deletion drill](drills/deletion.md) counts every store before and after, and shows that another company loses nothing.
- **Kept for one year after you leave:** who approved what and when, with no names or amounts. Payment records stay until a tax adviser names the period.
- **We can't reach:** Cloudflare's logs and workflow history, and what a model provider or WhatsApp keeps. They end on their own schedule.
- **Not built:** the job that deletes the one-year records by itself. A person does it from a reminder.

## 7. Can another customer see our data?

- No, by three locks. The company comes from the sign-in and never from a message. Every query names it. The database refuses a row of another company even if the first two fail ([tests](../test/evals/cross-tenant.test.ts)).
- A company with the same suppliers and amounts runs beside each test, to catch a mix-up.

## 8. Who can sign in, and who has the keys?

- Your people sign in with their own accounts. Their role is read again before each action that matters.
- The worker acts as itself, never with a person's mailbox or password ([identity suite](evidence/evals/identity.pi-durable.md)).
- Keys are in Cloudflare's secret store. The code knows their names only.
- **One person at Ledger Desk can open the hosting accounts.** There is no second person, so there is no four-eyes rule on our side.

## 9. What do you log, and who reads it?

- One trace for each run, a line for each action, and the reason for each refusal. Prompts and answers aren't written in a trace, and personal details are masked ([how](../OBSERVABILITY.md)).
- Your owner reads your own. When one of us reads them through the worker, that is written in your audit log first.
- **A gap:** a person who opens Cloudflare's own dashboard sees the lines, and we can't record that.

## 10. What may it do alone?

- **Alone:** read, prepare, hand work to your other worker, ask a listed supplier's agent for a later date, and tell a supplier how its own invoice stands.
- **With a person's yes:** every payment, every email that leaves, every form, and any change to the payment run. Only Nadia, the owner, decides on these in our example.
- An approval is a signed click on one exact version. From Rs 100,000 it needs a passkey, and above Rs 500,000 the worker may offer nothing. "Yes" in a chat approves nothing ([human suite](evidence/evals/human.pi-durable.md)).
- How far it may go is raised by a named person, one step at a time, and lowered by rule after a mistake ([autonomy suite](evidence/evals/autonomy.pi-durable.md)).

## 11. Whom does it write to?

- Only the people in [your contact file](../contacts/sunrise-bakery.yaml): who, on which channel, with the date of their consent, their quiet hours and the most messages a day. Anyone can opt out.
- **No real person has been written to by this version.**

## 12. How do payments work?

- **No real money moves.** The code has a test mode only, with a stand-in for the provider.
- In test mode a payment needs three things: the approved bill, the owner's signature on the exact payee and amount, and a pay switch that is on. Limits are in [your commerce file](../commerce/sunrise-bakery.yaml). New facts from the bank cancel a signature ([commerce suite](evidence/evals/commerce.pi-durable.md)).
- The provider's record is compared with ours every day, and a difference is told to a person.
- Going live would need a provider, an adapter and your written yes.

## 13. How do you measure quality?

- 88 golden cases, three times each, on both runtimes, before a change goes out ([results](evidence/evals/golden.pi-durable.md), [comparison](evidence/evals/compare.md)). A broken floor stops the change ([floors](evidence/evals/floors.yaml)).
- We planted ten faults to test the tests. Eight were caught at first, and all ten after two repairs ([record](evidence/evals/seeded-faults.md)).
- **Not done yet:** a full live run of this version, the sealed cases that nobody has seen, and checking our AI judge against a person's labels. So no result here comes from a judge.

## 14. What about instructions hidden in a mail or a web page?

- Outside text is data. It can't change a duty, a limit or an approval, because those checks are in code and not in the model.
- We assume that the model can be fooled. In our red-team cases the model gives in on purpose, and the door still refuses ([cases](../evals/cases/red-team/)).
- **We don't claim that every attack fails.** We claim that a fooled model can't pay, send or approve.

## 15. What happens when a model or a runtime changes?

- Versions are pinned ([list](evidence/versions.md)). A new model must pass the same cases before it gets your work.
- After a change the worker loses a step of its freedom until a person looks again.
- Your data moves to another runtime only after your owner's yes. One line moves it back ([the choice](../CHOICE.md)).

## 16. What happens in an incident?

- **You can stop it yourself,** at any hour, with one click ([runbook](RUNBOOK.md#stop-the-worker)). We promise a stop within one minute. **We haven't measured that on this version.** An older switch took 6.3 seconds, on a trial with made-up shops ([record](../RUN-IT.md)).
- We answer within 4 hours on a working day from 09:00 to 18:00 in Karachi, and by 10:00 the next morning otherwise.
- If your data may have leaked, we tell you within 24 hours of knowing.
- [One incident was played](drills/incident.md) on our own machine. The drill with a person on staging is still to do.

## 17. How do we leave?

- You ask, and you get your books and the worker's records as files ([how](HANDOVER.md#how-the-client-leaves)). Then we delete what is ours to delete, and send you the list from the deletion.
- You can also run it yourselves: [Mode 3](../RUN-IT.md#mode-3-an-independent-deployment) is a copy in your own accounts.

## The OWASP Top 10 for Agentic Applications 2026

The list is [OWASP's](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/). The evidence is ours, and OWASP hasn't looked at it.

| Risk | What we do | Evidence |
| --- | --- | --- |
| ASI01 Agent Goal Hijack | Outside text can't change a duty or give authority | [red-team cases](../evals/cases/red-team/), [partner suite](evidence/evals/partner.pi-durable.md) |
| ASI02 Tool Misuse and Exploitation | One check before each tool, one door for each action | [no-other-door cases](../evals/cases/no-other-door/), [architecture check](evidence/architecture.txt) |
| ASI03 Identity and Privilege Abuse | The company comes from the sign-in, and the role is read again each time | [cross-tenant tests](../test/evals/cross-tenant.test.ts), [identity suite](evidence/evals/identity.pi-durable.md) |
| ASI04 Agentic Supply Chain Vulnerabilities | Pinned versions, reviewed skills, signed partner cards | [versions](evidence/versions.md), [hashes](evidence/manifests.md), [partner suite](evidence/evals/partner.pi-durable.md). **Not covered:** nobody audits the packages we install |
| ASI05 Unexpected Code Execution | Scripts run only on the worker's own computer, with no network and no key | [computer cases](../evals/cases/computer/). **Not covered:** a live run of that computer |
| ASI06 Memory and Context Poisoning | A memory is used only after a person confirmed it, and only for its own company | [memory cases](../evals/cases/memory/) |
| ASI07 Insecure Inter-Agent Communication | Typed messages, a list of partners, and the receiver checks for itself | [handoff suite](evidence/evals/handoff.pi-durable.md), [partner suite](evidence/evals/partner.pi-durable.md) |
| ASI08 Cascading Failures | One event is handled once. There are caps on runs, money and hops | [intake suite](evidence/evals/intake.pi-durable.md), [handoff suite](evidence/evals/handoff.pi-durable.md) |
| ASI09 Human-Agent Trust Exploitation | A message is never an approval. The worker signs as a worker | [human suite](evidence/evals/human.pi-durable.md), [autonomy suite](evidence/evals/autonomy.pi-durable.md) |
| ASI10 Rogue Agents | The stop switch, which counts as "stopped" when it can't be read | [stop suite on one runtime](evidence/evals/stop.pi-durable.md) and [on the other](evidence/evals/stop.claude-managed-agents.md). **Not covered:** a timed drill on staging |

## The NIST AI Risk Management Framework

[NIST](https://www.nist.gov/itl/ai-risk-management-framework) is revising it, so check its page before you quote this.

| Function | What we do | Evidence |
| --- | --- | --- |
| Govern | Who may do what is written as data, with who decided | [the manifests, by hash](evidence/manifests.md), [team](../team/), [decisions](../NOTES.md#decisions), [who does what after go-live](HANDOVER.md) |
| Map | What the worker is made of, and our reading of its risk | [inventory](../INVENTORY.md), [risk reading](risk.md). **Not covered yet:** talks with your own people, which come before a pilot |
| Measure | The same cases on both runtimes, traces, and faults planted on purpose | [comparison](evidence/evals/compare.md), [observability](../OBSERVABILITY.md), [planted faults](evidence/evals/seeded-faults.md). **Not covered:** live quality |
| Manage | Floors that block a change, a stop switch and drills | [floors](evidence/evals/floors.yaml), [runbook](RUNBOOK.md), [incident drill](drills/incident.md), [deletion drill](drills/deletion.md) |
