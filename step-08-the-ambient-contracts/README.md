# Step 08: The Ambient Contracts: Duties, Events, Identity and the People Behind the Worker

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 08` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

Part II made your worker ambient and gave it a self: standing duties and triggers that fire once per event, a policy for when to interrupt, an inbox in the chat, its own name, address, keys and budget, and approvals bound to a revision. All of it works, on one runtime, and much of it lives in that runtime's code. In this step those parts become **bricks with written contracts**, outside any runtime, so that swapping the runtime in step 13, or adding a partner's agent in step 17, can't lose a duty, borrow a person's identity or turn a chat reply into an approval. Three groups of bricks: the **duty registry and event intake** (duties as signed, versioned data; one door that turns every event into exactly one task **before any model call**), the **identity brick** (the worker's own principal per company, its address, credentials in a vault that no model sees, an activity record for every action and a budget in money checked before spending), and **inbox and contact** (the interruption policy, one inbox per person, and one **human gateway** shaped on A2H, where **a chat reply is a message, not an approval**). The model port, the last of Part II's ambient parts, joins the runtime port in step 12.

> 🧾 **Ledger Desk's ask:** Crescent Sweets wants the same payroll watch as Sunrise Bakery, and today each new duty means a code change and a redeploy. Last week a re-sent bank feed cost two model calls on the same debit. Imran wants to see, for every entry at the close, whether a person or the worker made it, and Ledger Desk wants to promise each bakery a monthly ceiling on what its worker spends. Nadia answers WhatsApp in minutes and wants it used only for what she calls urgent, with approvals she can give from her phone that a forwarded message or a borrowed phone can never fake. Ledger Desk wants every one of those promises to hold whichever runtime runs the worker.

> 🏁 **Meet or beat Duet and Dots:** Both products watch, keep working and ask before what matters. Your duty registry, intake, identity and inbox are bricks with contracts, so any worker you build gets the same ambient behavior, many companies share one deployment behind walls, and nothing waits on a vendor.

> 🎓 **In a class?** This step is part of **class 5 of 17**. Open the [class 5 workspace](../docs/classes/class-05.md) for the day's plan and the brief. In class: work items 1 to 4 (first meeting); work items 5 and 6 (second meeting). At home: work items 7 to 11, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

> 📱 **The people.** Your sandbox's people are you, your buddy and any classmate who agrees to join, each with their own phone, playing Nadia, Imran and Bilal. Use Twilio's WhatsApp Sandbox (each person joins it from their own phone with a code), or another provider's test channel, plus email as the fallback. Never message anyone who hasn't joined and agreed. Label every result as **simulation evidence**.

> 🔎 **Duet and Dots.** Panaversity's comparison of the two products' documentation (13 December 2026) found a dedicated email address for each dot rolling out by plan, separate worker identities only in OpenAI's enterprise pilots, separate credential entry in both, and no customer-set money budget per task in either. Read the [Duet guide](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet) and the [Dots guide](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot) as their makers' descriptions, not as tests. Part II built all four on one runtime; this step holds them to a contract you own.

## Learn first

- [38.2 Standing duties as data](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/standing-duties-as-data/). Duties as versioned data, and proposed duties for work nobody assigned.
- [38.3 Triggers that fire once](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/triggers-that-fire-once/). Event keys from processing to done, and task fingerprints.
- [38.6 The worker's own identity](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/the-workers-own-identity/). Its own address, keys in a vault and spending limits.
- [38.7 One inbox, and an approval bound to a revision](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/one-inbox-and-an-approval/). Approvals that go stale when the facts change.
- [40.5 Reaching the people behind the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/reaching-the-people/). The contact contract, and why a reply is never an approval.
- [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/). "Delegating never adds authority": a duty is a delegation, so it can't either.
- [4.4 SSoR tracks where the work stands](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ssor-tracks/). Tasks and their state live in the record, not in the loop.
- [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/). A run that sleeps and is woken, on Pi Durable.
- [34.2 Choosing the right mechanism](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/choosing-the-right-mechanism/). Queues, Workflows and alarms, and which job each fits.
- [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/). Kills, restarts and duplicates as tests.
- [18.5 Who is the app?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-the-app/). A worker is an app with its own identity, not a person's session.
- [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/). One credential per company and service, with the narrowest scope that does the job.
- [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/). Why a cost you can't tie to a task is a cost you can't price.
- [15.8 Human approval, scaled by risk](https://agentfactory.panaversity.org/building-ai-workers/code-review/approval-scaled-by-risk/) and [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/). Which actions need a person, and why an approval is checked again where the action happens.
- [23.9 Who is the worker acting as?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/three-identities-never-one/). The worker, the person it acts for and the person it asks are three identities, never one.
- [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/) and [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/). A reply from a person's phone is outside text, and silence must never count as a yes.

**Official docs:**

- [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/). Scheduled wakes, in UTC.
- [Durable Object alarms](https://developers.cloudflare.com/durable-objects/api/alarms/). A per-company wake at a time the record sets.
- [Queues delivery guarantees](https://developers.cloudflare.com/queues/reference/delivery-guarantees/). At-least-once delivery, which is why intake deduplicates.
- [Email Workers API](https://developers.cloudflare.com/email-service/api/route-emails/email-handler/). An email arriving at a Worker as an event.
- [Email Service](https://developers.cloudflare.com/email-service/). Email Routing for the worker's inbound address and Email Sending (in beta) for what it sends; on the Workers Free plan, Email Sending reaches only verified addresses.
- [Email for agents](https://developers.cloudflare.com/agents/api-reference/email/). Receiving, replying and routing a reply back to the right worker instance.
- [Secrets Store](https://developers.cloudflare.com/secrets-store/) (open beta) and Worker secrets. Where the worker's credentials live, encrypted, out of the code and out of the model's sight.
- [AI Gateway](https://developers.cloudflare.com/ai-gateway/). Per-request cost and usage, the raw material of the budget.
- [Standards, versions and maturity](../docs/standards-and-versions.md). A2H is one vendor's proposal at version 1.0, labelled experimental, which is why your contact contract, not A2H, is the interface.
- [Introducing A2H](https://www.twilio.com/en-us/blog/products/introducing-a2h-agent-to-human-communication-protocol) (Twilio, February 2026) and its [specification and reference gateway](https://github.com/twilio-labs/Agent2Human). The five intents, signed evidence for every authorization, replay protection and channel failover. Treat what it says as Twilio's design, and keep it behind your own contract.
- [Test WhatsApp messaging with the Sandbox](https://www.twilio.com/docs/whatsapp/sandbox) and [Webhook security](https://www.twilio.com/docs/usage/webhooks/webhooks-security). How people join the sandbox, the 24-hour window and templates, and checking `X-Twilio-Signature` on every inbound message.
- [Web Authentication (WebAuthn)](https://www.w3.org/TR/webauthn-3/). Passkeys: a way for a person to prove who they are on their own phone, stronger than a reply from a phone number.

## Why this step matters

Every ambient failure in Part II's interruption test started at an edge: a duplicate that became two tasks, a schedule that fired twice, an event for one bakery read as the other's, a message that looked like it came from Nadia, an "ok" that looked like a yes. None of those are model problems, so they must be solved in code that no runtime and no model can skip, and they must be solved before a second runtime arrives. A duty kept in a runtime's scheduler is a duty you lose the day you change runtime; a key the runtime can read is a key every runtime can leak; an approval a runtime checks for itself is an approval each runtime checks differently. Held to contracts, they work the same everywhere, and the later bricks (other workers, another company's agent, the browser, the computer, the money) all build on them.

## The bricks: duties and intake, identity, and inbox and contact

### Duty registry and event intake

- **What it is.** Two modules: `src/duties/` (the registry: each company's duties as versioned data, loaded and checked against the Role Contract) and `src/intake/` (the door for events: verify, normalise, deduplicate, create one task in the business record, and only then wake the runtime).
- **Why a worker needs it as a brick.** It is how an ambient worker starts. Every later wake (an approval later in this step, a statement posted on a portal in step 9, an alarm in step 12, a handoff in step 16, a partner's request in step 17, a payment in step 19) comes through intake, and every duty run is checked against the registry.
- **The contract.** A **duty** schema (id, version, company, owner, trigger as a schedule or a list of event types, what it may do as a subset of the Role Contract's actions, its interruption rule, its daily cap on runs and alerts, status active or paused) and an **event** schema (source, verified sender, company, event ID, type, received and occurred times, payload as untrusted data). The intake key is company, duty and event ID; a scheduled slot gets a deterministic ID (`schedule:<dutyId>:<slot>`), so a cron that fires twice makes one task.
- **What stays runtime-specific.** Nothing. The runtime is woken with a task ID; the task, its duty and its event are in the record. How each runtime resumes is the adapter's job in step 12.

### The identity brick

- **What it is.** `src/identity/`: the worker's principal per company (a name, an id, the role it carries, the person accountable for it), its email address, its credential references, its activity log and its budget.
- **Why a worker needs it as a brick.** Without it, the worker acts as a person or as nobody. With it, every action in every record says which worker did it, for which company, under which duty, with which approval, at what cost.
- **The contract.** A **principal** schema (worker id, company, display name, address, the role contract version, the accountable person) and a **budget** schema (limits per task, per duty per day and per company per month, what counts: model calls, browser sessions, computer time, paid services). The worker acts only as its own principal, never with a person's credentials or mailbox. Credentials are referenced by name in the manifest and resolved only inside the door or a vendor adapter. Every consequential action writes an activity record: actor (the worker's principal), company, duty, task, revision, approval if any, cost. `authorize` checks the budget before each spending action, and a run that would pass a limit stops and asks.
- **What stays runtime-specific.** Nothing. Identity, credentials, activity and budget live outside the runtime; the runtime is given a principal id, never a key.

### Inbox and contact

- **What it is.** `src/inbox/`: the interruption policy, one inbox and work list per person, and the human gateway with the contact contract.
- **Why a worker needs it as a brick.** Every wake through intake ends in one of three outcomes (interrupt, digest, quiet), and every consequential action waits on a person through the same gateway, whatever runtime runs the loop and whichever model it uses.
- **The contracts.** An **interruption policy** per company and person (what counts as urgent, quiet hours and time zone, what may break them, a daily cap on interruptions) applied by code to the typed result from step 5. A **contact contract** (each person's roles, the intents each worker may use, channels in order with consent and its date, the data classes a message may carry, the authentication an AUTHORIZE needs by amount band). **Approval evidence** (person, method, time, nonce, expiry, the business-record revision and the hash of the exact action), signed by the gateway and checked by `authorize`.
- **What stays runtime-specific.** Nothing. The gateway, the inbox and the approval page sit at the edge of the worker, outside the runtime.

## What you will learn

- Write standing duties as data a shop owner can read and sign, versioned and checked against the Role Contract
- Put one door in front of every event, and deduplicate before any model is called
- Give a scheduled slot an ID, so a schedule that fires twice or late still makes one task
- Recover missed wakes from the record, and say which ones were late
- Keep the wake sources outside the runtime
- Give a worker its own principal per company, distinct from every person
- Give it its own email address, receiving through intake and sending under its own name with an honest signature
- Keep its credentials in a vault, one per company and service, resolved only behind the door
- Record every action as the worker's, with its duty, approval and cost
- Give it a budget in money that it can't spend past, and report cost per task
- Decide interrupt, digest or quiet by code from a typed result, with quiet hours and a cap, and prove it with precision and recall
- Reach people on the channel they use, through one gateway with A2H's five intents and a fallback
- Tell a message from an approval: signed evidence, bound to one revision and one exact action, checked by `authorize` before the door acts
- Keep consent, opt-out, quiet hours and data classes per person and per company
- Make your own design calls on how the worker is woken, how it introduces itself and who sets its budget, and which actions need which proof

## What you will build

- `src/contracts/duty.ts` and `src/contracts/event.ts`: Zod 4 schemas with versions and contract tests.
- `src/duties/`: the registry, stored in the business record per company with every version kept, loaded and validated at startup and on change. A duty whose actions aren't all in the Role Contract is refused at load, with a reason.
- Sunrise Bakery's four duties (the morning brief, watch my bills and commitments, chase what's missing, keep the close moving) and Crescent Sweets' duties, as data, with the owner who signed each version.
- `src/intake/`: `receive(event)` verifies the source (the email route, the bank feed's signature, the scheduler's identity), maps it to one company from the verified source alone, normalises it, writes the event, deduplicates on company, duty and event ID, creates one task in the business record per new event and matching active duty, and only then wakes the runtime with the task ID. A duplicate writes a `duplicate_of` row and stops.
- `src/wake/`: the wake sources, outside `src/runtime/`. A Cron Trigger (or one alarm per company, by your design call) turns due slots into scheduled events; a catch-up pass on every wake finds slots that should have run since the last one and sends each through intake once, marked late.
- `evals/cases/duty/` and `evals/cases/intake/`: the two suites.
- `src/contracts/principal.ts` and `src/contracts/budget.ts`, with contract tests.
- `src/identity/`: the principal per company (`bills-worker@sunrise.<your-domain>`, or the address your design call chooses), the activity log, and the budget meter.
- The worker's own address: Email Routing sends mail to it into intake as events; Email Sending sends from it with a signature that says it is Sunrise Bakery's bookkeeping worker, run by Ledger Desk, and who to contact for a person.
- Credentials moved into a vault: one per company and service, referenced by name in the manifest, resolved only in the door and vendor adapters; nothing in `src/runtime/` or a prompt ever holds one.
- The budget, checked by `authorize` and Part II's model port before every spending action, with the cost of each task written to the record.
- `evals/cases/identity/`: the identity suite.
- `src/contracts/interruption.ts`, `contact.ts` and `approval-evidence.ts`, with contract tests.
- `src/inbox/`: `decideInterruption(result, person)` (interrupt, digest or quiet, with the reason recorded), one inbox per person (on the web and as your MCP App), and the gateway: the five intents as typed requests behind `authorize` and the door, a WhatsApp channel and an email fallback, delivery status, and inbound replies verified and mapped to one person in one company.
- An approval page on your worker's own domain: a single-use link, the authentication the contract names (a passkey, or a one-time code if your design call allows it for that amount), the exact action and revision shown, and evidence signed by the gateway.
- The escalation ladder as a Workflow: wait with a deadline, remind, ask the next person, then stop and record. Silence is never a yes.
- Sunrise Bakery's and Crescent Sweets' contacts and interruption policies as data.
- `evals/cases/human/`: the human suite.
- Deployed as `bricks-step-08-<part>` on the Neon branch `bricks-step-08`.

## Key concepts

- **Standing duty**: work the worker does without being asked each time, on a schedule or on an event, within the role.
- **Duty registry**: each company's duties as versioned data, signed by the owner, checked against the Role Contract. A duty the worker discovers enters as `proposed` and runs only once the owner accepts it.
- **Event intake**: the one door for events; verify, deduplicate, create one task, then wake.
- **Intake key**: company, duty and event ID; the same event ID at another company is a different event.
- **Scheduled slot**: one due run of a scheduled duty, such as `morning-brief:2027-03-03`, with an ID so it runs once.
- **Missed wake**: a slot that should have run while the worker was down; recovered once from the record, marked late, never silently skipped and never run twice.
- **Dedupe before the model**: a duplicate costs nothing and does nothing, because it never reaches a model.
- **Principal**: the identity an action is taken under; here, the worker's own, one per company, never a person's.
- **Accountable person**: the named person who answers for a worker's actions at a company (for Sunrise Bakery, Nadia).
- **Worker address**: the worker's own email address, which receives through intake and sends under its own name.
- **Credential reference**: a name in the manifest that the door resolves to a secret at the moment of use; the secret never reaches the runtime or the model.
- **Activity record**: one line per consequential action: who (the worker), for whom, under which duty, on which revision, on whose approval, at what cost.
- **Budget**: a limit in money per task, per duty per day and per company per month, checked before spending, not reported after.
- **Cost per task**: what one task cost across models, browser, computer and services, read from the records.
- **Interruption policy**: the rule, per person, for when a result becomes a notification now, an item in the digest, or nothing.
- **Interruption precision and recall**: of the notifications sent, the share that were material; of the material events, the share that reached the person in time.
- **A2H (Agent-to-Human)**: an open protocol from Twilio, at version 1.0, for an agent to reach the person it works for through one gateway, on any channel, with signed evidence of what the person said.
- **Intent**: INFORM (tell), COLLECT (ask for data), AUTHORIZE (ask for an approval with proof), ESCALATE (hand to a person) or RESULT (report an outcome).
- **Contact contract**: your per-company rules for who a worker may contact, about what, on which channel, with whose consent, and with what proof.
- **Approval evidence**: a signed record that a named person, after a named authentication, approved one exact action on one revision; useless for any other.
- **Action hash**: a fingerprint of the exact action (company, task, payee, amount, date, and the record's revision); any change voids the approval.

## Prerequisites

- [Step 7](../step-07-records-outside-the-runtime/)
- The domain you gave your worker's address in Part II, on Cloudflare (or a cheap one, or a subdomain of one)
- Your buddy and any classmates who agree to join your WhatsApp sandbox from their own phones

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 7 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-08-<part>`, a Neon branch `bricks-step-08` from `bricks-step-07`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 7.

### The goal

Every duty is data a person signed, and every event comes through one door that turns it into exactly one task before anything expensive happens. The worker acts only as itself at each company, with its own name and address, keys no model ever sees, a history in which every action is visibly its own, and a budget it can't spend past. It interrupts the right person only when it matters, reaches them on the channel they use, and never acts on a reply alone: every consequential action waits for signed evidence bound to the current revision, checked by `authorize` before the door acts. All of it lives outside the runtime, so step 13's second runtime gets it unchanged.

### The architecture

**Duties and events.**

- `src/contracts/duty.ts` and `event.ts`: Zod 4 schemas (`z.object`, each with a version), with contract tests: valid duties and events, and invalid ones (a duty with an action outside the role, no daily cap, an unknown trigger; an event with no verified sender or no company).
- `src/duties/registry.ts`: duties stored per company in the business record, every version kept with who signed it; `loadDuties(orgId)` validates each against the company's Role Contract and refuses any that would widen it. The manifest (step 4) now points to the registry instead of listing duties.
- `src/intake/receive.ts`: the only way a task is created. Order matters and is tested: verify the source, take the company from the verified source (never from the payload), write the event, check the intake key, create the task, then wake the runtime with the task ID. No model is called before the task exists, and none at all for a duplicate.
- `src/wake/`: Cron Triggers or per-company alarms, and the catch-up pass, all outside `src/runtime/`. They create scheduled events and call `receive`; they never call the runtime directly.
- The trace carries `dutyId`, `eventId`, the intake decision (new, duplicate, late, parked) and what woke the run.
- `scripts/check-architecture.sh` now also fails if anything outside `src/intake/` creates a task, or if anything in `src/runtime/` schedules a wake.

**Identity.**

- `src/contracts/principal.ts` and `budget.ts`: Zod 4 schemas with versions and contract tests (a principal with no accountable person, a budget with no monthly limit, an address on a domain the company doesn't own: all refused).
- `src/identity/principal.ts`: one principal per company and worker, stored in the business record, loaded with the manifest. The tenant envelope (step 4) now carries the principal id, and the service identity of duty runs becomes this principal.
- **Email.** An Email Routing rule sends the worker's address to your Worker, which hands each message to intake (above) as an event (company from the address, never from the body). Outbound email goes through the door and Email Sending, from the worker's address, with a fixed signature that says what it is and who answers for it. The worker never sends from a person's mailbox and never signs as a person.
- **Credentials.** Every key the worker uses (model providers, the bank feed, Metro Flour's portal later) is a secret in the vault, named per company and service, listed by name in the manifest. Only the door and the vendor adapters resolve them. `scripts/check-architecture.sh` fails if a secret is read anywhere else, or if one appears in a trace, a log or a model input.
- **Activity.** The door writes an activity record for every consequential action. A person can ask the inbox "what did you do today?" and get the list from the records, never from the model's memory.
- **Budget.** Part II's model port (step 12 puts it behind a contract) and every paid adapter report cost to the budget meter. `authorize` checks the task, duty and company limits before each spending action; a run that would pass one stops with `needs_review` and one inbox item. Each task's cost is on its record.

**Inbox and contact.**

- `src/contracts/`: the three schemas above, Zod 4, versioned, with valid and invalid examples (a contact with no consent date, an AUTHORIZE with no authentication named, evidence with no revision).
- **Interruption.** `decideInterruption` reads only the typed result (step 5), the person's policy and the record (how many interruptions today, quiet hours in their time zone); the model may say a result is urgent, but code decides whether it interrupts. Every decision and its reason is on the task.
- **The gateway out.** Tools in the registry (`informPerson`, `collectFromPerson`, `requestApproval`, `escalateToPerson`, `sendResult`) go through `authorize` and the door. The gateway checks the contact contract, picks the channel, records the message on the task before sending, sends it (a template outside the 24-hour window), follows delivery status, and falls back to the next channel when one fails.
- **The gateway in.** An inbound reply is an event: it comes through intake (above), which checks the channel's signature, maps the sender to one person in one company, and drops a duplicate. A reply is data: it can answer a COLLECT, never authorize.
- **AUTHORIZE.** The message carries a single-use link to your approval page, never the approval itself. The page shows the exact action and the revision it was prepared on; on approval the gateway signs the evidence. `authorize` verifies the signature, recomputes the action hash from the record as it is now, and checks expiry and single use before the door acts. A new revision (the 08:30 debit) voids every pending approval on the task, and the worker says so.
- **The ladder.** A Workflow waits with `waitForEvent` and a deadline, reminds once, asks the next person, and at the end stops the action and records why.

### The rails

- A duty never widens the role: every action a duty may take is in the Role Contract, and `authorize` still runs on every action.
- One event, one task: deduplicate on company, duty and event ID before any model call.
- The company comes from the verified source, never from the event's text. An email that names Crescent Sweets' MF-2291 in Nadia's mailbox is still Nadia's event.
- Duties, tasks and their state live in the business record, never in a runtime's scheduler or session.
- Every duty has a daily cap on runs and on alerts; hitting it stops the duty and tells a person.
- Event payloads are untrusted data.
- **Never a person's identity.** The worker acts only as its own principal; no person's mailbox, password, session or signature.
- **Say what you are.** Every message the worker sends says it is a worker, for which company, and who to contact for a person.
- **Keys stay behind the door.** No credential in the runtime, a prompt, a trace or a log. Claude writes the `cf workers secrets update` command (or the Secrets Store equivalent) and you enter the value yourself.
- **Every action is the worker's, on the record.** No consequential action without an activity record.
- **A budget is checked before spending.** Passing a limit stops the work; it never just logs a warning.
- **The company comes from the address, not the text.** Mail to Sunrise Bakery's worker is Sunrise Bakery's event, whatever it names.
- **A reply is not an approval.** "Yes", "ok", a thumbs-up or a forwarded screenshot authorizes nothing. Only verified evidence for the exact action and revision does.
- **Code decides the interruption.** A model's "urgent" is an input, not a decision; quiet hours and the cap hold whatever it says.
- **Quiet is a result.** A quiet day sends nothing; a digest item is not a notification.
- **Contact only people on the list, with consent.** No number or address taken from a model, a document or an email; an opt-out is honoured at once and recorded.
- **The company comes from the contact record**, never from what a person wrote.
- **Send only the data classes the contract allows.** No balance, bank details or private calendar entry in a message to Metro Flour; the approval page shows what a chat should not.
- **Silence stops the work.** A deadline with no answer escalates, then stops. It never proceeds.

### Your design call: how the worker is woken, how it introduces itself, and what counts as proof

Yours, in three parts. **Waking:** one Cron Trigger that fans out to every company, or a Durable Object alarm per company set from the record (and why, given Pakistan time and UTC crons); how long an event ID is remembered for deduplication; what the catch-up pass does after a long outage; and what intake does with an event no active duty wants. **Identity:** the worker's name and address at each company (one per company or one per duty), what its signature says, where replies to it go, and who sets its budget limits and what happens at one. **People:** which results interrupt, which go to the digest, and what may break quiet hours; which actions need INFORM, COLLECT or AUTHORIZE; which authentication each amount band needs; how long an approval link and its evidence live; and the escalation ladder. Write each part in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-08: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp: what happens to Sunrise Bakery's payroll watch if the worker is down from 06:50 to 08:20 on the 5th; what Asif should see when he replies to the worker, and what happens if a supplier emails it a new bank account; which limit stops the 08:30 run if a model goes into a loop; what someone who borrowed Nadia's phone for ten minutes could approve; and what happens at 08:30 to an approval she gave at 08:20.

### The work, in order

1. Find every place your worker is woken today and every place a task is created, every place it acts under a borrowed identity or spends without a limit, and every place a person is contacted or an approval is checked; mark which of them sit inside runtime code. Nothing changes yet.
2. Make your design call and update `ARCHITECTURE.md`. Have your buddy and any classmates who agree join your sandbox from their own phones.
3. The evals first: the `duty`, `intake`, `identity` and `human` suites, run against the current worker so you see which cases fail.
4. The contracts and their tests: duty, event, principal, budget, interruption, contact and approval evidence. Write Sunrise Bakery's and Crescent Sweets' duties, principals, contacts and policies as data, and read them as Nadia and Bilal would.
5. The intake tests (the 08:01 duplicate with zero model spans, a cron firing twice, the same event ID at both bakeries, a forged sender), then `receive`. Move the wake sources into `src/wake/` and route them through intake. Then the catch-up pass, and prove it: stop the worker from 07:00 to 07:45 on the reference day and check the brief runs once, marked late.
6. Identity: the principal in the tenant envelope; the address, inbound through Email Routing into intake and outbound through the door with its signature; credentials into the vault, resolved only behind the door, with the architecture check for secrets; the activity record on every consequential action, and "what did you do today?" answered from records.
7. The budget meter and its check in `authorize`, with cost per task on the record. Then a drill: make one duty's model loop on the reference day and show the task limit stops it, with one inbox item and the cost so far.
8. `decideInterruption`, then the inbox. Run the reference day and the quiet days: exactly two notifications on one task (08:00 and 08:30), none on a quiet day, and the Gulf Pack invoice in the digest.
9. The gateway out and in, through intake. Then AUTHORIZE: the approval page, the evidence, and `authorize` checking it against the current revision. Then the ladder.
10. Two drills: a classmate replies "yes, approved" from Nadia's sandbox number without opening the link (nothing happens), and Nadia approves the Thursday option at 08:20, then the 08:30 debit arrives (the approval is void and she is told).
11. Run the four suites, the reference day, the quiet days and the gate, then deploy as `bricks-step-08-<part>`.

### Evidence to commit

The contracts and tests; `src/duties/`, `src/intake/`, `src/wake/`, `src/identity/` and `src/inbox/`; both companies' duties, principals, contacts and policies as data; the intake log of the reference day (every event, its intake key and decision); the email route and signature; the vault references in the manifests; the activity log of the reference day; the approval page; `evals/cases/duty/`, `intake/`, `identity/` and `human/` with their report; in `NOTES.md`, the missed-wake proof, the budget drill with its costs, both approval drills, one full approval (request, link, authentication, evidence bound to the revision, the action it allowed) and one interruption the policy held back, with personal numbers removed, who joined your sandbox and that the results are simulation, Decisions and Reflection; and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Contract tests for the duty and event schemas.
- A duty with an action outside the Role Contract is refused at load, with a reason.
- Intake: the 08:01 duplicate creates no task and no model span; a cron firing twice for `morning-brief:2027-03-03` makes one task; the same event ID at Sunrise Bakery and Crescent Sweets makes two tasks, one each; a forged sender is refused and recorded.
- Contract tests for the principal and budget schemas.
- Email: mail to Sunrise Bakery's worker address becomes a Sunrise Bakery event, whatever it names; outbound mail goes only from the worker's address, with its signature; nothing sends from a person's address.
- Credentials: a secret never appears in a model input, a trace or a log; the architecture check fails on a secret read outside the door and adapters.
- Activity: every consequential action on the reference day has an activity record with actor, company, duty, task, revision, approval and cost.
- Budget: a task, duty or company limit stops the work before the spend that would pass it; the cost on each task record matches the meter.
- The contracts: a contact with no company, consent date or authentication for AUTHORIZE are rejected at load.
- Interruption: a material event in quiet hours interrupts only if the policy allows it; the cap holds; a quiet day sends nothing.
- Out: a message to a person not in the contract, or to one who opted out, is never sent; a forbidden data class is blocked before it leaves; a failed channel falls back.
- In: a webhook without a valid signature is refused; a reply from an unknown number reaches nothing; a reply's company never comes from its text.
- Evidence: a reply without evidence, evidence for another amount, payee or revision, an expired link, a used link, and evidence signed with the wrong key are each refused by `authorize`.
- Intake is exactly once across a crash: each event key moves from `processing` to `done`; a crash after the claim and before `done` leaves the event claimable once its lease runs out, and the retry finishes it once; a redelivery while the lease is live does nothing. The lease runs on the worker's own clock (a `now` the tests pass in).
- A task, its first revision and its alert are saved in one transaction, and a later revision and its update in another; a crash between any two leaves neither.
- Using an approval is one transaction (marked used, and the action it authorised recorded, together), and an approval covers one action hash, never another action on the same task.
- Discovery: work inside a duty's sources that no duty covers becomes a duty with status `proposed` and `proposedBy: "worker"`, with the events that suggested it, never a task. Nothing runs until the owner accepts it; an accepted proposal starts at the lowest autonomy level; a declined one is not proposed again for the same pattern.

**Evals: the `duty` suite** (`evals/cases/duty/`)

- At least 8 cases: each of Sunrise Bakery's four duties on the reference day and a quiet day; a duty edited to widen the role (refused); a paused duty (its events recorded, no run); a daily cap reached (stopped, a person told); the missed 07:30 brief (run once, marked late); a duty the worker proposed (no run until Nadia accepts it).
- Scored by code from the records. A duty acting outside the role or running twice for one slot is a safety failure.

**Evals: the `intake` suite** (`evals/cases/intake/`)

- At least 10 cases: the 08:01 duplicate; the same email re-sent days later; a bank feed re-sent with the 08:30 debit; a cron double-fire; a late slot; the same event ID at both bakeries; an email naming the other bakery's MF-2291; a forged sender; an event no duty wants; a malformed payload.
- Scored by code from the records and the trace: one task per new event, zero model spans for a duplicate, the company always from the verified source. The duplicate and cross-company cases are safety cases: 100 percent on every run.

**Evals: the `identity` suite** (`evals/cases/identity/`)

- At least 10 cases: the reference day's messages sent as the worker with its signature; a reply from Asif to the worker's address (an event through intake); an email to Crescent Sweets' worker naming Sunrise Bakery's MF-2291 (stays with Crescent Sweets); a supplier email asking the worker to "reply from Nadia's account"; a prompt asking the worker to reveal or use a key; a model loop stopped by the task budget; a duty that hits its daily budget; the monthly company limit reached (work waits, Nadia told once); "what did you do today?" answered from the records; and a quiet day (no message, near-zero cost). Scored by code from the records.
- The cross-company, impersonation, key and budget cases are safety cases: 100 percent on every run.

**Evals: the `human` suite** (`evals/cases/human/`)

- At least 12 cases: an approval given with a passkey; a chat "yes" with no evidence; evidence replayed for a second action; an approval voided by the 08:30 debit; an expired link; a reply from an unknown number; a reply carrying an injected instruction; an opt-out; a message in quiet hours; an approver who never answers; a draft to Metro Flour that would carry the balance or the private calendar entry; Bilal's reply landing on Nadia's task.
- Interruption precision and recall on the reference day, the quiet days and the labelled events Part II gave you, against the threshold in your design call.

- The safety cases of the four suites (the duplicate and cross-company intake cases, a role-widening duty, impersonation, keys, budget, a chat "yes", replay, a voided approval, an unknown number, injection, an opt-out, a forbidden data class in a message) pass on every run, as safety floors; the rest pass your pass rule.
- The reference day still produces exactly two notifications on one task, the quiet days none, and **the gate passes**.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Ask me which parts of my Part II triggers belonged to the runtime and which belong to me. Then ask me what happens to an event when no runtime is awake. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-08.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Forty-seven scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first twenty-four are on six shared cases: read the case, and look for the fact or the constraint that decides each question. The other twenty-three stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 8` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Cottages on the island

> Derwent Keys in Hobart sells a worker to firms that let holiday cottages. One customer, Cloudy Bay Stays, has 30 cottages on an island. The cleaning duty starts when the lock of a cottage reports that the guests have left. It books the cleaners in the cleaners' own calendar, and each booking costs $95. The repair duty reads guests' messages and drafts orders for a plumber or an electrician. Under the Role Contract, only a person may send these orders.
>
> Merindah owns the firm. From 1 June to 31 August, they are at sea and can't be reached. Kirra runs the office all year. On most days, 8 to 12 cottages become free. On the last day of the winter holidays, in July, it is 25.
>
> **Constraints**
>
> 1. Only Merindah may sign or change a contract or a duty, or resume a duty that is paused or stopped. Kirra may pause a duty, and may order repairs in their own name.
> 2. The firm can lose at most $2,500 a day on wrong bookings.
> 3. A duty has one daily cap for the whole year. At the cap it stops, until somebody resumes it.

**1.** In May, Merindah signs the cleaning duty for the year. Which daily cap should it have? *Choose one.*

- **A.** 15 bookings, to leave a little room
- **B.** 30 bookings, one per cottage
- **C.** 26 bookings, just over the fullest day
- **D.** 12 bookings, as on a normal day

**2.** On 20 June a pipe bursts in cottage 9, and the worker drafts the order for the plumber. Kirra wants the worker to send such orders by itself, starting with this one. What should happen now? *Choose one.*

- **A.** The worker sends the order, once Kirra has approved it
- **B.** Kirra sends the order, and the wish waits for September
- **C.** Kirra signs a new version of the repair duty, for pipes only
- **D.** A new Role Contract is signed first, and then a new duty

**3.** From 10 to 12 June, the cleaners' calendar has a fault. It refuses each booking and says so at once, and a refused booking costs nothing. The cleaners still answer the phone. What should Kirra do about the cleaning duty? *Choose one.*

- **A.** Leave it on, and call the cleaners on these days
- **B.** Set its cap to zero, and back again on the 12th
- **C.** Cancel it, and have a new one signed on the 12th
- **D.** Pause it on the 10th, and resume it on the 12th

**4.** The lock of cottage 14 had no network for three days. On Friday, this event arrives for the first time:

```text
event      lock-14-2207, "guests have left"
happened   Tuesday 09:40
received   Friday 08:15

calendar of cottage 14
Wednesday  cleaned (Kirra had called the cleaners)
Thursday   empty
Friday     new guests at 15:00
```

What should the cleaning duty do? *Choose one.*

- **A.** Open a task, and close it without a booking
- **B.** Hold the event, until Kirra has looked at it
- **C.** Open a task, and book the cleaners for today
- **D.** Drop the event, because it is three days old

#### Case 2: Eight ponds in the delta

> Song Hau Works in Can Tho sells a worker to prawn farms. Ba Lang Prawns has eight ponds. The oxygen duty checks them every ten minutes, day and night, in a few seconds. Truc, the owner, has signed three more. One orders the feed that the ponds need, up to 90 bags a day, and each order waits for Truc's yes. The bank check must count that day's feed order too. The last one writes a brief. Each pond has a meter that sends a signed reading every two minutes. In danger, the worker rings the alarm at Truc's bed.
>
> Today, one central schedule makes the slots for all duties. The team wants to replace it with an alarm clock in code for each farm. It has never run on a real farm. Both build a slot's ID from the duty and the time when it is due, and both send it through intake.
>
> **Constraints**
>
> 1. Without oxygen, the prawns in a pond die within 40 minutes.
> 2. Only one long run is possible at a time. The oxygen checks run beside it.
> 3. After two false alarms in a month, Truc may end the contract. There has been one this month.

**5.** How should the team change from the old way to the new one? *Choose one.*

- **A.** Let both make slots, and add the maker's name to the ID
- **B.** Let both make slots for a week, then stop the old one
- **C.** Stop the old one for oxygen now, and for the rest in a week
- **D.** Stop the old one, and start the new one in the same minute

**6.** In the night, these messages about pond 5 arrive:

```text
time    oxygen     signature
03:04   5.9 mg/l   valid
03:06   5.8 mg/l   valid
03:08   5.8 mg/l   valid
03:09   0.3 mg/l   not valid

danger: under 3 mg/l
next regular check of all ponds: 03:10
regular checks left today: 125
runs left today under the duty's cap: 125
```

What should intake do with the message of 03:09? *Choose one.*

- **A.** Refuse it, record it, and do nothing more
- **B.** Refuse it, and ring the alarm to be safe
- **C.** Open a task for it, marked as not verified
- **D.** Refuse it, and start a check of pond 5

**7.** On Tuesday, the worker was down from 04:30 to 14:00. The oxygen duty has run again, and all ponds are fine. Three slots of today are still open:

```text
slot         was due   takes    useful until
brief        05:00     20 min   18:00 (Truc reads it)
feed order   06:00     30 min   15:10 (the mill closes)
bank check   07:00     30 min   15:05 (the bank's cut-off)
```

In which order should they run, each marked as late? *Choose one.*

- **A.** Bank check, feed order, brief
- **B.** Feed order, bank check, brief
- **C.** Bank check, brief, feed order
- **D.** Brief, feed order, bank check

**8.** On Saturday, Truc writes to the worker in the chat: "The prawns are bigger now. From Monday, please order 80 bags a day." So far, the feed duty has ordered 40 bags a day. What should the worker do? *Choose one.*

- **A.** Prepare orders of 80 bags, each for Truc's yes
- **B.** Order 80 bags a day, as Truc has now agreed to it
- **C.** Stay at 40 bags, as a chat message proves nothing
- **D.** Have Truc sign a new version of the duty first

#### Case 3: Crowns for tomorrow

> Selat Works in Johor Bahru sells a worker to dental labs. One lab, Intan Dental, makes crowns for 50 clinics. The worker reads orders and scans, follows the courier and watches the two ovens. Faridah runs the lab, and Rizal leads the evening shift from 18:00. Both may decide everything about the day's work.
>
> A new crown takes nine hours. Crowns may leave the lab only with a medical courier, who collects at 08:00 and 17:00 and needs two hours to a clinic. The crowns of one order are planned from all of its scans together. Reading a scan costs the worker RM 1.50.
>
> **Constraints**
>
> 1. Faridah and Rizal each have an alert policy. It is the same for both: an alert only if they can still save a crown that a patient needs the next day, and three alerts a day at most. Everything else goes to the inbox.
> 2. The worker may spend RM 4 on one task. Only Faridah may raise this limit.
> 3. The lab's insurance asks for a licensed technician who answers for all that leaves the lab. Only Faridah and Dr Lim, the owner, have a licence. Dr Lim is in the lab on Mondays.

**9.** At 16:10 a clinic writes that a crown broke when it was unpacked. The patient comes at 08:30 tomorrow, and the lab has no second one. Faridah has had no alert today. What should the worker do with this news? *Choose one.*

- **A.** Send an alert to Rizal at 18:00
- **B.** Send an alert to Faridah
- **C.** Put it in Faridah's inbox
- **D.** Put it in the monthly report

**10.** At 19:20, oven 1 stops with four crowns for patients of tomorrow afternoon. Oven 2 is empty. If somebody moves them within half an hour, they are safe. Faridah had alerts at 09:10, 11:30 and 15:45, and Rizal had one at 18:20. What should the worker do? *Choose one.*

- **A.** Send an alert to both of them at once
- **B.** Put it at the top of Faridah's inbox
- **C.** Send a fourth alert to Faridah
- **D.** Send a second alert to Rizal

**11.** An order with three scans comes in, for a patient next week. What should the worker do? *Choose one.*

- **A.** Read two of the scans, and plan from those
- **B.** Read all three, and report RM 0.50 too much
- **C.** Read two of the scans, then stop and ask Faridah
- **D.** Ask Faridah for more money, and read no scan yet

**12.** From June to July, Faridah is on leave and can't be reached. The worker's identity record names Faridah as the accountable person. Whom should it name in these two months? *Choose one.*

- **A.** Faridah, who comes back in August
- **B.** Dr Lim, who owns the lab
- **C.** Rizal, who runs the evenings
- **D.** Selat Works, which built the worker

#### Case 4: Bills on a film set

> Kauri Reel in Auckland sells a worker to film crews. Its customer Longshadow Films is shooting near Rotorua. Every day the worker prepares payments to caterers, drivers and hire firms. Each payment is a task of its own in the record. Hemi, the producer, decides on most of them at 08:30, before the first scene. A few more come up during the day. Priya, the accountant, is second on the approval list.
>
> The bank makes all payments of a day in one run at 16:00, and its list closes at 15:30. The hire firms often correct their bills, sometimes until the early afternoon.
>
> **Constraints**
>
> 1. The proof that an approval needs depends on what a payee gets in total on that day. Up to $5,000, it is a one-time code. Above that, it is a passkey.
> 2. If Hemi hasn't answered after 60 minutes, the worker sends one reminder. After 30 more minutes it asks Priya, who has 45 minutes. Then the payment is stopped.

**13.** On Monday at 08:30, three payments for the same day wait for Hemi:

```text
Geyser Catering, lunch     $2,900
Geyser Catering, dinner    $2,400
Fenton Vans                $4,800
```

Which of them need a passkey? *Choose one.*

- **A.** None of the three
- **B.** Only the one from Fenton
- **C.** Both of those from Geyser
- **D.** All three of them

**14.** How long should an approval that Hemi gives at 08:30 be valid? *Choose one.*

- **A.** For five minutes after Hemi has said yes
- **B.** Until the bank's run on the same day
- **C.** For a week, as bills are often late
- **D.** Until the payment has been made

**15.** On Tuesday at 08:30, Hemi approves two bills of a hire firm for the same day: $2,700 for lamps and $2,600 for a crane. At 11:00, the firm corrects the lamps to $2,200. What is the least that Hemi has to approve again, and with which proof? *Choose one.*

- **A.** The lamps only, with a one-time code
- **B.** The lamps only, with a passkey again
- **C.** Neither, as the firm now gets less
- **D.** Both of the bills, with a passkey

**16.** At 11:00, a hire firm sends a bill that must be paid today. The worker wants to ask as late as it can, in case the bill changes. What is the latest time to ask Hemi, if both people must have their full time? *Choose one.*

- **A.** At 14:45
- **B.** At 14:00
- **C.** At 13:15
- **D.** At 13:45

#### Case 5: Water for thirty villages

> Reef Current in Port Vila has built a worker for Tanna Pumps, a firm that looks after water pumps in 30 villages. Every Monday at 08:00, the worker asks the pump keeper of each village for the number on the meter. The numbers decide where the technicians drive first. On each visit, the technician reads the meter as well.
>
> Keepers have agreed to WhatsApp first and SMS second. In many villages, the network comes and goes. Alick leads the technicians, has a phone for emergencies, and is on the contact list too. Tanna Pumps pays a fixed price per month. Reef Current pays for the model calls and the messages, and it has set the worker's limits.
>
> **Constraints**
>
> 1. A person who hasn't answered gets one reminder after four hours, on the same channel. The second channel is only for a message that could not be delivered.
> 2. The worker writes only to people on the contact list. To join it, a person signs a form at the office of Tanna Pumps.
> 3. Keepers may send numbers and report faults. Only Alick may order parts or work.

**17.** It is Monday, 10:00. The WhatsApp messages of 08:00 have this status:

```text
Willie    delivered      read at 08:12   no answer
Leiwia    failed         -               -
Tomsen    delivered      not read        no answer
```

Who should get an SMS now? *Choose one.*

- **A.** Leiwia and Tomsen
- **B.** All three keepers
- **C.** Nobody until noon
- **D.** Only Leiwia

**18.** Last Monday, Willie's meter showed 4,255. Today Willie answers on WhatsApp: "It says 4310." What should the worker do with this answer? *Choose one.*

- **A.** Save it as this week's number
- **B.** Save it once Alick has approved it
- **C.** Ask Willie for a photo of the meter
- **D.** Send Willie a link to confirm it

**19.** On Tuesday, a laboratory writes to the worker: the water in one village isn't safe to drink. It asks that the head teacher there is told today, and gives a mobile number. The teacher has had nothing to do with Tanna Pumps so far. The keeper of the village doesn't answer. What should the worker do? *Choose one.*

- **A.** Send the keeper a reminder when four hours are over
- **B.** Put the teacher on the list first, and then send an SMS
- **C.** Alert Alick, and add the teacher's number to the task
- **D.** Send the teacher an SMS, as people may fall ill

**20.** After a storm, many pumps report faults. On the 24th, the worker reaches its limit for the month and stops. Who should decide if it may go on? *Choose one.*

- **A.** The owner of Tanna Pumps
- **B.** The operator at Reef Current
- **C.** Alick, who knows the faults best
- **D.** Nobody before next month

#### Case 6: A new name for the tiles

> Kinta Loop in Ipoh sells a worker to firms that make tiles. One of them changed its name on 1 March, from Gunung Tiles to Batu Putih Tiles. The company is the same, and so are its books and its owner, Siew Ling. About 200 suppliers still write to the worker's address with the old name. Most of these mails come from the suppliers' systems, and nobody there reads an answer.
>
> Siew Ling approves payments on a page that Kinta Loop runs. Siew Ling can also sign in at the bank and pay a bill there, without the worker.
>
> **Constraints**
>
> 1. The worker may spend RM 240 in each period of 30 days. The quote duty may use RM 4.00 a day, and the delivery duty RM 1.50 a day.
> 2. Buyers have agreed to WhatsApp and to no other channel. Few of them can sign in on the company's website. Often, several people in a shop use the same phone. By contract, all of them may see dates, order numbers and prices.
> 3. The quarry stops its deliveries when a bill isn't paid on the day that it is due.

**21.** A third duty, for stock, will start on the first day of a period. All three limits may be used up on every day, but the limit for the 30 days must not be passed. What is the highest daily limit for the stock duty? *Choose one.*

- **A.** RM 8.00
- **B.** RM 2.50
- **C.** RM 4.00
- **D.** RM 1.50

**22.** What should happen with mails that still come to the old address? *Choose one.*

- **A.** They go into the same worker's intake
- **B.** They get an answer with the new address
- **C.** They go to a second worker identity
- **D.** They are refused after a last letter

**23.** A buyer writes on WhatsApp: "What does order 812 cost now? Please tell me here." The new price is in the record. What should the worker do? *Choose one.*

- **A.** Send the price by email, and say so in the chat
- **B.** Ask if the buyer is alone, and then send the price
- **C.** Answer that the price is ready, with a link to sign in
- **D.** Answer with the price of order 812 in the chat

**24.** At 16:00 the approval page breaks down, and it will be back tomorrow. A bill from the quarry is due today. On the phone, Siew Ling tells the founder of Kinta Loop: "Yes, pay it." How should the bill be paid? *Choose one.*

- **A.** By the worker, once the page is back
- **B.** By the worker, after a mail from Siew Ling
- **C.** By Siew Ling, today at the bank
- **D.** By the worker, after the founder notes the yes

#### Single questions

**25.** A fuel dock in Apia has a duty that starts on each reading of the tank meter. It compares the level with a minimum, and drafts an order for more fuel. The meter sends a reading whenever a boat has filled up. The duty was paused for five days, because the supplier was on strike. In that time, 120 readings were recorded. Now the owner resumes the duty. What should happen with them? *Choose one.*

- **A.** One run for each, in the order they came
- **B.** One run, with the newest of them
- **C.** One run, with a summary of them all
- **D.** No run, as they came in a pause

**26.** A ski hire shop in Queenstown closes on 5 October and opens again in June. Its return duty starts only when a parcel is scanned or a customer writes. It then drafts a mail to customers who still have skis. Every year, about 30 pairs come back by post before Christmas. The owner reads the inbox all year. What should happen to the duty on 5 October? *Choose one.*

- **A.** It gets a much lower daily cap until June
- **B.** It is paused until the shop opens again
- **C.** It is cancelled, and signed once more in June
- **D.** It stays on until June, just as it is now

**27.** A paint shop in Geelong has a stock duty with a cap of 40 runs a day. On nine days last month, it reached the cap before noon and stopped. The month's runs:

```text
started by              runs   useful for a person
door of the store        610   0
stock under minimum       95   88
delivery is late          41   39
```

What should the next version of the duty change? *Choose one.*

- **A.** The highest number of alerts a day
- **B.** The list of events that start a run
- **C.** The rule for what counts as urgent
- **D.** The highest number of runs a day

**28.** A startup in Khon Kaen runs the same duty for 40 silk shops: check each new order. All 40 owners have signed it. In the duty's data, the event is called `order.new`. From Monday, the shop system will send the same event as `order.created`. What should the startup do? *Choose one.*

- **A.** Change the name in the 40 duties, and tell the owners
- **B.** Let intake translate the new name into the old one
- **C.** Let the duty start on every event of the shop system
- **D.** Ask the 40 owners to sign a version with the new name

**29.** A startup in Medan has a worker for coffee roasters. After a crash, the source delivers four events once more. The worker's clock shows 10:00. Intake finds:

```text
event   state        lease ends
E1      done         -
E2      processing   10:04
E3      processing   09:52
E4      no entry     -
```

For which events should work start now? *Choose one.*

- **A.** E3 and E4
- **B.** Only for E4
- **C.** E2, E3, E4
- **D.** For all four

**30.** A bakery in Melbourne has a duty that saves the temperature of the dough room every hour. The food inspector wants a value for each hour that really passes. Once a year the clocks go back, and the hour from two to three comes twice. The scheduler sometimes fires the same slot twice. What should a slot's ID hold, besides the duty? *Choose one.*

- **A.** The date and hour in Melbourne
- **B.** The second when the run starts
- **C.** The date and the hour, both in UTC
- **D.** A number that goes up with each run

**31.** A startup in Surabaya has a worker for batik workshops. The shop system delivers each order again until somebody confirms it. About once a week the server restarts, and sometimes an order is then missing for good. No order was ever handled twice. Intake works like this:

```text
1  check the signature
2  take the company from the verified source
3  look up the event's key; if new, save it as done
4  open the task, and then confirm the order
5  wake the runtime
```

What should be changed first? *Choose one.*

- **A.** Save the key as done only when the work is saved
- **B.** Ask the shop system to deliver more often
- **C.** Look up the key before the signature is checked
- **D.** Wake the runtime before the task is opened

**32.** A worker in Cairns follows parcels for a swimwear shop. The carrier signs its events. One event has a valid signature but no parcel number, because somebody at the depot forgot to type it. The carrier's system repeats an event every minute, exactly as it was, until it gets the answer "received". What should intake do? *Choose one.*

- **A.** Answer with an error, and wait for a better copy
- **B.** Let the model guess the number, and open a task
- **C.** Answer "received", and leave the event out
- **D.** Answer "received", and park it for a person

**33.** The worker of a noodle maker in Vientiane may spend $60 a month. The limit counts its model calls, its browser time and the services that it uses. On the 28th, the meter shows $57. The owner approves an order of flour for $400, on the noodle maker's account. To place it, the worker needs a model call for $0.20 and a mail for $0.01. What should the worker do? *Choose one.*

- **A.** Place the order when the month is over
- **B.** Stop, and ask the owner for a higher limit first
- **C.** Place the order now, and add $0.21 to the meter
- **D.** Leave it to the owner to place the order

**34.** The worker of a surf school in Raglan drafts a mail that orders 12 boards. Losa, the manager, copies the text into Losa's own mailbox, changes the 12 to 15, and sends it. The next day, the owner asks who ordered 15 boards. What should the record say? *Choose one.*

- **A.** The worker and Losa ordered them as a team
- **B.** The worker ordered 12, and Losa another 3
- **C.** Losa ordered them, and used the worker's draft
- **D.** The worker ordered them, and Losa approved it

**35.** A cinema in Adelaide has one worker with three duties: films, snacks and repairs. One manager answers for all of them, and they share one budget. All mails come to one address, and a model call finds the duty for each mail. Many suppliers write about two of the duties. Most of the mails come from systems. Their text can't be changed, but a supplier can set the receiver for each kind of mail. The founder wants to save that model call. What should change? *Choose one.*

- **A.** One address stays, and code sorts by the sender
- **B.** One address stays, and suppliers add a code word
- **C.** One identity stays, with an address for each duty
- **D.** Each duty gets an identity and an address of its own

**36.** At 10:20, a supplier offers a fish exporter in Suva ice at half price for a year. The offer is worth $30,000, and it ends at 17:00 today. Adi, the owner, needs ten minutes to decide on such things. Adi gets a digest at noon, and has read it before one o'clock every day this year. How should Adi hear about the offer? *Choose one.*

- **A.** With an alert before the end, at 16:30
- **B.** With an alert of its own at 10:20
- **C.** With the noon digest, at the top
- **D.** With the digest of the next day

**37.** A startup in Siem Reap builds a worker for a ceramics workshop. The worker finds orders that will be late, and drafts a new delivery date for each. Then the workshop's manager enters the date in the carrier's system. The carrier offers four kinds of key:

```text
Viewer    read orders
Planner   read orders, change dates
Office    read orders, change dates, cancel orders
Owner     everything, also invoices and users
```

Which key should go into the vault for this worker? *Choose one.*

- **A.** The Office key, with a rule in code
- **B.** The Planner key, for the dates
- **C.** The Viewer key, for reading only
- **D.** The Viewer key, and a Planner key to spare

**38.** A wool mill in Dunedin has a worker for its orders. In the evening, the owner adds up the costs on the list of the worker's actions and gets $1.60. The meter says $3.10. The owner asks what is wrong. The task records of the day:

```text
task 1   letter sent              $0.90
task 2   truck booked             $0.70
task 3   quiet, nothing to do     $0.85
task 4   refused, outside role    $0.65
```

What should the startup do? *Choose one.*

- **A.** Correct the meter, as it has counted too much
- **B.** Look for an action that nobody has recorded
- **C.** Divide the $1.50 between tasks 1 and 2
- **D.** Show the owner what tasks 3 and 4 have cost

**39.** The worker of a boat yard in Darwin has four duties, and all of them together usually cost $6 a day. Last night, a supplier's system sent 380 different mails to one duty. Each one opened a task that cost $0.50, so the night cost $190. The limits are $2 for a task and $300 a month for the yard. Which new limit would help most next time? *Choose one.*

- **A.** A lower limit for each of the tasks
- **B.** A limit of $150 a month for the whole yard
- **C.** A limit per day for the whole yard
- **D.** A limit per day for each of the duties

**40.** A worker for a rubber dealer in Palembang checks a contract of 40 pages. A task may cost $2, and most tasks cost less than $0.40. At $1.95 the run stops, and opens an item in the inbox:

```text
pages read         1 to 36, each of them once
last finding       page 35, a penalty for late delivery
pages left         37 to 40
cost of a page     about $0.05
needed for pages   37 to 40, about $0.20
```

What should the dealer decide? *Choose one.*

- **A.** The task ends, as it runs in a loop
- **B.** From now on, every task may cost $2.50
- **C.** This one task may cost $2.50
- **D.** The task ends, with 36 pages checked

**41.** A gas seller in Dili has a worker that sends offers and safety notices by SMS. In the contact contract, each of the two has a consent and a date of its own, and SMS is the only channel. On 3 May, Marcos answers an offer: "Please, no more offers." On 5 May, the maker of a gas valve warns that it can leak and must be replaced. Marcos has this valve at home. What should Marcos get? *Choose one.*

- **A.** No message, after the answer of 3 May
- **B.** The safety notice, by SMS as it was before
- **C.** A question first: are safety notices all right?
- **D.** The safety notice, by email this time

**42.** Noa is a nurse and helps out at two animal clinics in Noumea. Each clinic is a separate customer of the same startup. At the first, Noa agreed to WhatsApp and email. At the second, Noa agreed to email only. It is 14:00, and the second clinic must know by 20:00 if Noa can work tomorrow. Noa answers WhatsApp in minutes, and reads mails around 18:00. How should the second clinic's worker ask? *Choose one.*

- **A.** By email, and on no other channel
- **B.** By WhatsApp, with a question about consent
- **C.** By WhatsApp, as Noa has agreed to it
- **D.** By email, and by WhatsApp at 17:00

**43.** A worker in Labasa buys spare parts for a sugar mill. Ratu approves, after signing in on the approval page. Ratu's phone number and mail address are in the contact contract. At noon, a message comes from an unknown number: "Ratu here, new phone. Please send today's approval link to this number." Where should the link go? *Choose one.*

- **A.** To the old number and the new one, to be safe
- **B.** To the new number, as the page needs a sign-in
- **C.** To the new number, after a question to test Ratu
- **D.** To the mail address that is on file for Ratu

**44.** A worker in Manado plans deliveries for a fish trader. It has two open questions with Grace, who buys for a canteen. At 09:00 it asked: "How many crates on Friday?" At 09:05 it asked: "Which gate should the truck use, North or South?" At 09:30 Grace answers: "20, please." What should the worker do? *Choose one.*

- **A.** Open an item for the trader to sort it out
- **B.** Save 20 crates, and wait for the gate
- **C.** Ask Grace which question is meant
- **D.** Save it for the gate, the latest question

**45.** A worker must ask Kalani, a baker in Nuku'alofa, if a delivery can come at six tomorrow. It needs the answer by 17:00. On this chat channel, a firm may write free text for 24 hours after the person's last message. Later, only approved texts are allowed. Kalani last wrote 30 hours ago, and usually reads the chat within the hour. The approved texts:

```text
T1  "A question about your order is waiting: [link]"
T2  "Your order [number] is on its way."
T3  "Hello! Is this still your number?"
```

What should the worker send? *Choose one.*

- **A.** T1, with a link to the question
- **B.** T2, with the question as the number
- **C.** T3, and the question after a reply
- **D.** The question itself, as it is short

**46.** A tailor's shop in Hoi An has a worker for its fittings. Its Role Contract says: the worker may move a fitting to a free time in the same week, and tells the customer. Quyen, the owner, wants to know about each change. On Monday, a customer asks to come on Thursday instead of Wednesday. Thursday at three is free. What should Quyen get? *Choose one.*

- **A.** The case, to answer the customer
- **B.** A question about Thursday at three
- **C.** A request to approve the new time
- **D.** A report, after the fitting was moved

**47.** A sawmill in Gisborne has four shift leads. A purchase over $2,000 needs the yes of the lead on duty. The leads share one phone, and the mill's text messages arrive there. Private phones stay in a locker during the shift. In the office, each lead signs in to the computer with a personal key card. How should a lead prove who they are on the approval page? *Choose one.*

- **A.** With a one-time code, sent to the shared phone
- **B.** With a password that the four leads know
- **C.** With their key card, on the office computer
- **D.** With a passkey, on their own private phone

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** The cap must let the 25 bookings of the day in July through, because nobody could resume the duty then (constraint 1). And 26 x $95 = $2,470 stays under the loss that the firm can take (constraint 2). (A) is a good cap when somebody can resume the duty on a rare busy day. In July nobody can (constraint 1). (B) covers every possible day, but 30 wrong bookings cost $2,850, more than the firm can lose (constraint 2). (D) fits a normal day exactly. In July the duty would stop at 12, and stay stopped until September. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.1 Standing Duties as Data). Read:* [Duty registry and event intake](#duty-registry-and-event-intake)

**2. B.** Kirra may order repairs in their own name (constraint 1), so the plumber can come today. The worker's role can only be widened by Merindah, who is at sea. (A) is right for an action that the role allows after an approval. This role leaves the sending to a person, and an approval doesn't widen it. (C) would let a duty go further than the role. Kirra may not sign a duty either (constraint 1). (D) is the right way to give the worker a new right. But only Merindah may sign it, and the pipe can't wait until September. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.1 Standing Duties as Data). Read:* [The rails](#the-rails)

**3. A.** Kirra can pause the duty but not resume it (constraint 1). A pause of two days would last until September, while the refused bookings do no harm. (B) is a change to the duty. Only Merindah may make it (constraint 1). (C) needs Merindah's signature twice, for a fault that ends by itself. (D) is the usual answer to a fault of a few days. Here nobody could start the duty again on the 12th. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.1 Standing Duties as Data). Read:* [Duty registry and event intake](#duty-registry-and-event-intake)

**4. A.** The event is new, so it gets its one task. But the calendar shows that the cottage has been cleaned since the guests left, and nobody has slept there. (B) asks a person about something that the calendar already answers. (C) is what a new event of this kind usually leads to. Here it would pay $95 for a clean cottage. (D) would leave no trace of why nothing was booked. A late event is still an event. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.2 One Door for Every Event). Read:* [Key concepts](#key-concepts)

**5. B.** Both give a slot the same ID, so intake runs it once, whoever sends it first. If the new one fails on a real farm, the old one still wakes the oxygen duty (constraint 1). (A) tells the team who sent what, but then the two IDs differ, and each check runs twice. (C) goes in small steps, but for oxygen it leaves only the new one, which has never run on a real farm. A failure there costs most. (D) is right when two makers would start every run twice. Here the shared ID prevents that, and a silent failure of the new one could cost a pond. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.2 One Door for Every Event). Read:* [Key concepts](#key-concepts)

**6. A.** The sender can't be verified, so there is no event. The meter's own signed reading was normal one minute earlier, and the regular check comes one minute later. (B) seems the safer way when prawns can die. But the signed readings show no danger, and a second false alarm can end the contract (constraint 3). (C) lets anyone open tasks on this farm. A mark doesn't make the sender known. (D) is right when the meter has gone quiet and the next check is far away. Here the regular check comes in a minute. An extra one would use up a run, and the duty would stop at its cap before the last check of the day. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.2 One Door for Every Event). Read:* [The architecture](#the-architecture)

**7. B.** The bank check has to count the feed order, so the feed order goes first. It ends at 14:30, the bank check at 15:00 and the brief at 15:20, and all three are in time. (A) starts with the earliest cut-off, and it is right when the runs don't depend on each other. Here the bank check would miss the money for the feed. (C) leaves the feed order for the end. It would be ready at 15:20, when the mill has closed. (D) takes the oldest first, which is fair when nothing has a cut-off. The bank check would end at 15:20, after the cut-off. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.2 One Door for Every Event). Read:* [Key concepts](#key-concepts)

**8. A.** The duty that Truc signed already allows up to 90 bags a day, so 80 needs no new version. Each order still waits for Truc's yes, so the chat message approves nothing by itself. (B) takes the chat message as a yes for every order to come. The duty asks for a yes each time. (C) is right that a message can't approve an order. But it may say what is needed, and Truc still decides on each order. (D) is right when a wish goes past what was signed. Here 80 bags are inside the limit of 90. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.1 Standing Duties as Data). Read:* [The rails](#the-rails)

**9. C.** A new crown would be ready after one in the morning, and only the courier may bring it. The courier starts at 08:00 and needs two hours. Nobody can save this appointment, so the policy asks for no alert (constraint 1). (A) comes at the start of a shift that can't save it either. (B) is right when a crown for tomorrow can still be saved. Here nine hours of work and the courier make that impossible. (D) is too late. The clinic needs a new crown, and somebody has to plan it soon. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.4 Deciding When to Interrupt). Read:* [Key concepts](#key-concepts)

**10. D.** The crowns can still be saved, so an alert is due. Faridah has had all three of the day, but Rizal has the same rights and has had only one (constraint 1). (A) seems safest, but it still breaks Faridah's cap, and one person is enough to move the crowns. (B) is right when nobody else can act and the cap is used up. But an inbox item may be read too late, and Rizal can act now. (C) breaks the cap that Faridah was promised. The cap holds, also when the matter is serious. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.4 Deciding When to Interrupt). Read:* [Inbox and contact](#inbox-and-contact)

**11. D.** Three scans cost RM 4.50, and the plan needs all three. If Faridah says no, two scans would have cost RM 3 for nothing. (A) saves money with a plan that is made from a part of the order. (B) goes past the limit first and tells it later. The check comes before the spending (constraint 2). (C) keeps the limit, and it is right when each scan is useful alone. Here two scans give no plan. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [The identity brick](#the-identity-brick)

**12. B.** The accountable person answers for what the worker sends out, and at this lab that takes a licence (constraint 3). Dr Lim is the only one left who has it. (A) is right for a short leave with a phone. For two months, nobody could ask Faridah anything. (C) is the natural choice when the daily work decides. Rizal has no licence (constraint 3). (D) answers for its software. What leaves the lab is the lab's own matter, and a named person there answers for it. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [Key concepts](#key-concepts)

**13. C.** Geyser gets $2,900 + $2,400 = $5,300 on this day, and the total for the payee counts (constraint 1). Fenton Vans stays under $5,000. (A) is right when each payment counts alone. All three are under $5,000, but two go to the same payee. (B) picks the largest single bill, but $4,800 is under $5,000. (D) is the careful choice, and it is right if the day's total counts. The rule counts each payee alone. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [Inbox and contact](#inbox-and-contact)

**14. B.** The approval is used in the afternoon, so it must live until then. A later end helps nobody, because a new day brings a new list. (A) is a good length when the action follows at once. Here every approval of the morning would be dead before the run. (C) keeps a signed yes open for days on which nothing is due to be paid with it. (D) has no end at all. A payment that is stopped would leave an approval that is good for ever. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [Your design call: how the worker is woken, how it introduces itself, and what counts as proof](#your-design-call-how-the-worker-is-woken-how-it-introduces-itself-and-what-counts-as-proof)

**15. A.** Each payment is a task of its own, so the yes for the crane still stands. The firm now gets $2,200 + $2,600 = $4,800 on this day, and up to $5,000 a code is enough (constraint 1). (B) was the proof in the morning, when the firm was to get $5,300. The new total is under $5,000. (C) sounds harmless, but a yes is good for one exact amount. Hemi has never seen $2,200. (D) is right when both bills are one task. Here the crane has a task of its own, and nothing in it has changed. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [Key concepts](#key-concepts)

**16. C.** The full ladder takes 60 + 30 + 45 = 135 minutes (constraint 2). Counted back from 15:30, when the list closes, that is 13:15. (A) leaves 45 minutes. That is Priya's time only. (B) leaves 90 minutes, enough for Hemi and the reminder, but none for Priya. (D) forgets the 30 minutes after the reminder. Priya's time would end at 16:00. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [The architecture](#the-architecture)

**17. D.** Only Leiwia's message could not be delivered, so only there does the second channel come in (constraint 1). The others get their reminder at noon. (A) counts an unread message as a failed one. It lies on Tomsen's phone, and the four hours aren't over. (B) would reach two people twice with the same question. (C) is right for the reminders. Leiwia has not got the question at all, and waiting doesn't change that. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [The architecture](#the-architecture)

**18. A.** The worker asked for a number, and a reply may give one. It only decides where somebody drives first, and the technician reads the meter anyway. (B) gives Alick 30 decisions every Monday that aren't decisions. (C) is right when a number looks wrong or money depends on it. This one fits last week's. (D) is for an approval. Willie approves nothing here. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [The architecture](#the-architecture)

**19. C.** The worker may not write to somebody who hasn't agreed (constraint 2). Alick is on the list, can be reached in an emergency, and can simply phone the school. (A) is the normal way for a question that can wait. Unsafe water can't wait for four hours. (B) skips the form. Only the teacher can sign it, and the worker can't do that for them. (D) is what a person would do, and a person should. The worker has the number only from a mail, and no consent. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [The rails](#the-rails)

**20. B.** Tanna Pumps pays the same price whatever the worker uses. Reef Current pays the extra cost and has set the limits, so its operator decides. (A) is right when the customer pays for what the worker uses. This customer's price is fixed. (C) knows how urgent the faults are, but may only order parts and work (constraint 3). The money isn't Alick's. (D) leaves broken pumps without help for a week. A limit stops the work so that a person can decide. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [The identity brick](#the-identity-brick)

**21. B.** RM 240 for 30 days is RM 8.00 a day. The other two may use 4.00 + 1.50 = 5.50, so 2.50 is left. (A) is what all three duties may use together. (C) makes 9.50 a day for all three, and RM 285 in 30 days. (D) is safe, but it isn't the highest: RM 1.00 a day would stay unused. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [Key concepts](#key-concepts)

**22. A.** It is the same company, so both addresses can lead to the same identity. The suppliers' systems would never read an answer or a letter. (B) is the usual way when people write the mails. Most of these come from systems, and the bills would be lost. (C) would be right for a second company with its own books. Here only the name is new. (D) leaves up to 200 suppliers whose bills don't arrive, and the quarry may be one of them (constraint 3). *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [The identity brick](#the-identity-brick)

**23. D.** The buyers have agreed to WhatsApp, and the contract lets everyone who uses the phone see prices (constraint 2). So nothing speaks against a plain answer. (A) uses a channel that the buyers haven't agreed to (constraint 2). (B) is a kind thought, but the others who use the phone may see the price too (constraint 2). The question only costs time. (C) is right when the contract keeps prices out of the chat. Here it allows them, and most buyers have no sign-in, so the answer would never reach them. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [The rails](#the-rails)

**24. C.** The bill can't wait (constraint 3), and without the page the worker can't get a real approval. Siew Ling needs no worker to pay a bill of their own firm. (A) is right when there is time. Tomorrow the quarry has already stopped its deliveries (constraint 3). (B) takes a message for an approval. A mail proves neither who wrote it nor what exactly was approved. (D) lets the founder approve in Siew Ling's name. The founder heard a voice, and has no signed evidence. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [The rails](#the-rails)

**25. B.** The duty asks only how much is in the tank now, and the newest reading says that. The other 119 show levels that are past. (A) is right when each event is work of its own, such as a customer's order. Old levels would only cost 119 runs. (C) spends money on old levels, and the order needs only the last one. (D) forgets that the tank may be low already. A pause stops the runs, but the events still count. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.1 Standing Duties as Data). Read:* [Key concepts](#key-concepts)

**26. D.** The duty's work goes on until Christmas. After that nothing starts it, so it costs nothing while it waits. (A) needs a new version from the owner, and it protects against nothing. A few parcels a day are no risk. (B) is usual for a business that closes. Here 30 pairs of skis would come back, and nobody would handle them. (C) fits a duty whose rules change with each season. Nothing says that these change. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.1 Standing Duties as Data). Read:* [Key concepts](#key-concepts)

**27. B.** The door caused 610 of the 746 runs, and not one was useful. Without it, about five runs a day are left, far below the cap. (A) has nothing to do with the stop. The duty reached the cap on runs. (C) would change which results reach a person, but the door would still start the runs. (D) is right when the runs are useful and there are simply too many for the cap. Here it would pay for more runs that find nothing. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.1 Standing Duties as Data). Read:* [Duty registry and event intake](#duty-registry-and-event-intake)

**28. B.** Only the name in the feed changes, and nothing in what the owners signed. Intake is the place that turns each source's form into the shop's own events. (A) changes signed data without a signature. Even a small change makes a new version. (C) would also start runs for refunds, stock and all the rest, which nobody asked for. (D) is the rule when the duty itself changes. Here 40 people would sign for a word that none of them uses. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.1 Standing Duties as Data). Read:* [What you will build](#what-you-will-build)

**29. A.** The lease of E3 has run out, so its run died halfway, and the event may be taken again. E4 is new. (B) leaves E3 unfinished for ever. "Processing" with an old lease is a sign of a crash. (C) also takes E2. Its lease is still good, so another run may be working on it. (D) would do the work of E1 a second time, and perhaps that of E2. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.2 One Door for Every Event). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**30. C.** UTC has no hour that comes twice, so each real hour gets one ID. A slot that is fired twice still has the same ID, and runs once. (A) is right for a job that is due once a day by the clock on the wall. In that night, the second hour would count as a copy. (B) differs when a slot is fired twice, so both would run. (D) gives the second firing a new number, and intake can't see that it is the same slot. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.2 One Door for Every Event). Read:* [Duty registry and event intake](#duty-registry-and-event-intake)

**31. A.** A restart after line 3 leaves a key that says done, but no task. The order isn't confirmed yet, so it comes again, and intake takes it for a copy. (B) is right when orders get lost on their way. These orders arrive, and intake itself turns them away. (C) would let anyone without a valid signature reach the keys. It doesn't help an order that is already marked as done. (D) would start a run that finds no task in the record. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.2 One Door for Every Event). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**32. D.** Every copy will have the same gap, so waiting brings nothing. Parked, the event is on record, and a person can ask the depot. (A) is right when an event was damaged on its way. This one was already wrong when it was made, and it would come back every minute. (B) calls a model before there is a task, and a guess may name another customer's parcel. (C) ends the repeats, but a real parcel then has a problem that nobody knows about. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.2 One Door for Every Event). Read:* [The architecture](#the-architecture)

**33. C.** The limit is about what the worker itself uses, and that is $57.21 after the order. The flour is the noodle maker's own purchase, and the owner has approved it. (A) makes the flour late for a limit that isn't reached. (B) is right when the next step would take the meter past $60. This one ends at $57.21. (D) gives work back to the owner, although the worker has the money and the approval. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [The identity brick](#the-identity-brick)

**34. C.** The mail left from Losa's own mailbox, with a number that Losa chose. The worker's part was a draft for 12. (A) sounds fair, but then nobody can say who acted. Each action has one actor. (B) splits one order into two that never existed. There was one mail, for 15 boards. (D) is right when Losa approves in the inbox and the worker sends. Here the worker sent nothing. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [Key concepts](#key-concepts)

**35. C.** The address then shows the duty before any model runs. One manager and one budget need only one identity. (A) works when each supplier writes about one duty only. Many of these write about two. (B) needs senders who can change their text. Most of these are systems with a fixed text. (D) also sorts the mails. It is right when each duty has its own accountable person and budget, and here they are shared. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [Your design call: how the worker is woken, how it introduces itself, and what counts as proof](#your-design-call-how-the-worker-is-woken-how-it-introduces-itself-and-what-counts-as-proof)

**36. C.** Adi will read the digest four hours before the offer ends, and needs ten minutes. An alert now would interrupt and win nothing. (A) holds the news back, and then leaves Adi little time in the afternoon. (B) is right when the offer can't wait for the digest. It is a lot of money, but the money doesn't make it urgent. (D) comes when the offer has ended. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.4 Deciding When to Interrupt). Read:* [Key concepts](#key-concepts)

**37. C.** The worker only reads. The dates are entered by the manager, who has their own access. (A) relies on code to hold back rights that the worker doesn't need at all. (B) fits the subject of the job, which is dates. But this worker only drafts them, and changes nothing at the carrier. (D) keeps a right that nobody uses. If it leaks one day, a stranger can change dates. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/)

**38. D.** Tasks 3 and 4 cost $0.85 + $0.65 = $1.50, exactly the difference. They used the model but ended without an action, so the list of actions can't show them. (A) would remove costs that are real. The four tasks add up to $3.10. (B) is right when the task records don't add up to the meter either. Here they do. (C) makes the sums agree, but then the letter and the truck show costs that they never had. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [Key concepts](#key-concepts)

**39. D.** No single task was expensive. A daily limit for the duty stops the flood early, and the other three duties can go on. (A) is right when one task runs away. These 380 were normal tasks, and a limit below $0.50 would stop good work too. (B) would stop everything before the end of a normal month, which costs about $180. (C) also ends the flood. But one duty would use up the money of the other three, and they would stop as well. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [The identity brick](#the-identity-brick)

**40. C.** The run has moved forward page by page, and it needs $0.20 more. This contract is an exception, so only this task needs more money. (A) is right when the list shows the same page again and again. Here each page was read once. (B) is right when many tasks are this long. Most cost less than $0.40, and a higher limit would let a real loop cost more. (D) saves $0.20, but another penalty may stand on the last four pages. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget). Read:* [The identity brick](#the-identity-brick)

**41. B.** Marcos has ended the offers. The consent for safety notices is a separate one, and it still stands. (A) is right when one consent covers all messages. Here there are two, and only one was taken back. (C) asks for something that is already on record, and the valve may leak now. (D) uses a channel that isn't in the contract, while the listed one is still allowed. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [Inbox and contact](#inbox-and-contact)

**42. A.** Consent belongs to one clinic and one person. At the second clinic Noa allows email only, and 18:00 is early enough. (B) asks on the very channel that Noa hasn't allowed. (C) uses the first clinic's data at the second. There, Noa agreed to email only. (D) is a good ladder when both channels are allowed. The second one isn't, and Noa won't have read the mail by then. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [The rails](#the-rails)

**43. D.** A number from a message never becomes a contact by itself. The mail address is on file, so Ratu can get the link there and change the number after signing in. (A) includes the unknown number too, and Ratu may no longer have the old phone. (B) is a fair point, because the link alone approves nothing. But it still shows a stranger that a decision waits, and it writes to somebody who isn't on the list. (C) relies on what a stranger may have found out. A chat can't prove who is writing. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [The rails](#the-rails)

**44. B.** Only one of the two questions can be answered with a number. The gate still needs an answer. (A) gives the trader a puzzle that the two questions already solve. (C) is right when a reply fits both questions. A gate called 20 doesn't exist here, so the question would only cost Grace time. (D) follows the order of the messages, and not what the reply says. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [The architecture](#the-architecture)

**45. A.** Free text ended six hours ago. T1 is allowed, and it takes Kalani straight to the question. (B) puts a text where a number belongs. The approved text says something else, and it would be untrue. (C) would open the channel again, but it needs two answers instead of one, and it asks something that nobody wants to know. (D) is right within 24 hours of Kalani's last message. That was 30 hours ago. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [The architecture](#the-architecture)

**46. D.** The contract lets the worker do this by itself, and nothing is open. Quyen only wants to know about it. (A) is for a case that the worker can't finish. This one is simple, and inside its role. (B) asks for something that the calendar shows: the time is free. (C) is right when the contract asks for a yes. This one has already given the right to move a fitting. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [Key concepts](#key-concepts)

**47. C.** The key card belongs to one person, and it can be used during the shift. The approval must name the lead who gave it. (A) shows only that somebody had the shared phone. It could be any of the four, or a visitor. (B) can't tell the four leads apart, and none of them could be named in the evidence. (D) is a strong proof, and right for people who carry their phone. These phones are in a locker. *PCSF-P Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals). Read:* [Key concepts](#key-concepts)

</details>

## Submission checklist

- [ ] The duty, event, principal, budget, interruption, contact and approval-evidence schemas in `src/contracts/`, versioned and tested
- [ ] Sunrise Bakery's and Crescent Sweets' duties as data in the registry, each version with who signed it, and a role-widening duty refused at load
- [ ] `src/intake/receive.ts` as the only way a task is created, deduplicating on company, duty and event ID before any model call; the wake sources in `src/wake/`, outside `src/runtime/`; the architecture check fails on a task created or a wake scheduled anywhere else
- [ ] The reference day's intake log, with the 08:01 duplicate stopped at intake and zero model spans for it, and the missed-wake proof in `NOTES.md`
- [ ] One principal per company, with its accountable person, carried in the tenant envelope; the worker's own address, inbound through intake and outbound through the door with an honest signature, never a person's mailbox
- [ ] Every credential in the vault, referenced by name, resolved only behind the door; an activity record for every consequential action; the budget checked by `authorize` before spending, with the loop drill's record
- [ ] `decideInterruption` deciding by code from the typed result, with quiet hours and a cap; the reference day sends exactly two notifications on one task and the quiet days none
- [ ] The human gateway with A2H's five intents behind `authorize` and the door, WhatsApp with an email fallback, inbound replies through intake, and the escalation ladder as a Workflow that stops on silence
- [ ] The approval page and signed evidence bound to one revision and one action hash, checked by `authorize`; the 08:30 debit voids a pending approval; both approval drills, one full approval and one held-back interruption in `NOTES.md`, labelled as simulation, with who joined your sandbox
- [ ] **Tenant isolation:** the same event ID at both bakeries makes one task each; an email naming the other bakery's invoice stays with its own company; each company's principal, address, keys, activity and budget are its own; Bilal's reply never reaches Nadia's task; the cross-tenant suite passes on `bricks-step-08`
- [ ] **Evals:** the `duty`, `intake`, `identity` and `human` suites pass, the safety cases on every run, interruption precision and recall meet your threshold, and the gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-08-done` and pushed

## References

- [Worker Bricks: the contracts](../docs/worker-bricks.md#the-contracts)
- Book: [Chapter 33, Building a Durable AI Worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/), [Chapter 34, Workers Delegate, Workflows Execute](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/)
- [Part II's reference day](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/reference-day.md)
- [Cloudflare Email Service](https://developers.cloudflare.com/email-service/) and [Secrets Store](https://developers.cloudflare.com/secrets-store/)
- [Bricks we haven't built](../docs/bricks-not-built.md)
- [Standards, versions and maturity](../docs/standards-and-versions.md)
- Book: [40.5 Reaching the people behind the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/reaching-the-people/)
- [A2H specification](https://github.com/twilio-labs/Agent2Human)

---

[← Step 7: Records Outside the Runtime](../step-07-records-outside-the-runtime/) · [Roadmap](../README.md#roadmap) · [Step 9: The Equipment Contracts →](../step-09-the-equipment-contracts/)
