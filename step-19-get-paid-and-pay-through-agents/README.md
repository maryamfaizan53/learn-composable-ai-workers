# Step 19: Get Paid and Pay Through Agents

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 19` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

Money is where an ambient worker is most useful and most dangerous. Bills come due while the owner sleeps, a customer's buying agent wants to pay at midnight, and a payment that waits for a person by email misses the bank's 15:00 cut-off. In this step your worker takes part in **agent commerce** from both sides. It **pays** a supplier through a payment provider, on a scheduled wake, only against a **mandate** a person signed, bound to the business record's revision and to the payee in the vendor master, with caps checked on the **resulting state** (Nadia's rule: payroll is always covered). And Ledger Desk **gets paid**: a client's buying agent settles Ledger Desk's invoice for each accepted month-end close through a **checkout protocol** (the Agentic Commerce Protocol or the Universal Commerce Protocol, your call). Around both you build the **commerce contract** and a **pay switch** per company that starts off. Every payment event from the provider enters through intake like any other event. The rule at the centre, from Anthropic's own commerce agents: **the model proposes; the harness disposes.** Everything here runs in **test mode**: no real money moves in this bootcamp.

> 🧾 **Ledger Desk's ask:** On the reference day Nadia chose to ask Metro Flour for Monday 8 March, after the card settlements land, and Metro Flour's agent agreed in step 17. Now she wants the worker to pay MF-2291 on Monday morning by itself, before the cut-off, but only the exact payment she approved, and only if Monday's balance still covers what she promised. Ledger Desk also wants to be paid the same way it works: Crescent Sweets' buying agent should settle Ledger Desk's invoice once Imran has accepted February's close, at the price in Ledger Desk's contract, without a call.

> 🏁 **Meet or beat Duet and Dots:** Duet and Dots are paid for per person. Your worker takes payment and pays per outcome, under mandates the owner signed. A startup can price per job and keep the margin, which a seat-priced product can't offer.

> 🎓 **In a class?** This step is part of **class 15 of 17**. Open the [class 15 workspace](../docs/classes/class-15.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 to 9, the run evidence, the practice questions and `NOTES.md`. Record defence 3 at home. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

> 🤝 **The buying agent.** Pair with a classmate: each of you runs a buying agent against the other's worker, with its own Worker and credentials. Or build a stand-in buyer yourself as a separate Worker, `bricks-step-19-buyer`, kept outside your worker's code. Either way, label every result as **simulation evidence**, and use the provider's test mode and test cards or accounts only.

> 💳 **If Stripe isn't open to you.** Stripe's test mode needs a Stripe account, and Stripe doesn't open accounts in every country ([its list](https://stripe.com/global); Pakistan isn't on it today). Never register a business in a country you don't operate in to get one. Instead, build a **provider stand-in** as a separate Worker, `bricks-step-19-provider`, outside your worker's code: it issues test payment tokens, honours idempotency keys, can be told to time out, and sends signed events in the same shape as a real provider's webhook. For paying a supplier you may also use [x402 on a test network](https://developers.cloudflare.com/agents/x402/) with test tokens from a faucet. The commerce contract, the mandates, the caps, the pay switch, the idempotency and the reconciliation are graded the same either way; say in `NOTES.md` which provider you used and label it a stand-in where it is one.

## Learn first

- [38.7 One inbox, and an approval bound to a revision](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/one-inbox-and-an-approval/). Why an approval is for one revision of the facts, and dies when they change.
- [40.6 Paying and getting paid through agents](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/paying-and-getting-paid/). The pay switch, mandates and caps on the resulting state.
- [Lab 33: The AP worker that waits and does not pay twice](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/lab/). A payment that waits for a person, and a retry that must never pay twice.
- [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/). Why the action is checked again where it happens, whatever was approved upstream.
- [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/) and [28.4 Least privilege for tools, data and network](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/). Caps, scopes and checks in code, so a fooled model still can't overspend.
- [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/). The other side of the same money: how a worker's own work is priced and paid for.

**Official docs:**

- [Standards, versions and maturity](../docs/standards-and-versions.md). The dated versions of ACP and UCP (emerging), AP2 (experimental, v0.2) and x402, and how to pin the one you choose in your checkout adapter.
- [There is no one agentic commerce protocol](https://aaif.io/blog/there-is-no-one-agentic-commerce-protocol) (Agentic AI Foundation, October 2026). Discovery, authorization, payment and coordination are separate jobs, done by separate protocols with explicit handoffs between them.
- [Agentic Commerce Protocol](https://www.agenticcommerce.dev/docs) and [Stripe's ACP guide](https://docs.stripe.com/agentic-commerce/protocols/acp). An open standard from Stripe, OpenAI and Meta, with dated versions: checkout sessions an agent creates, updates and completes, delegated payment by token, delegated authentication with OAuth 2.0, and order webhooks.
- [Universal Commerce Protocol](https://ucp.dev/latest/specification/overview/). From Google and Shopify, with dated versions: a business profile at `/.well-known/ucp`, capabilities such as checkout, cart, order and identity linking, REST, MCP and A2A transports, payment handlers, and an AP2 mandates extension.
- [Agent Payments Protocol (AP2)](https://ap2-protocol.org/). Mandates as signed credentials: an open checkout mandate (the merchants and items a person allows, with an expiry) and a closed one bound to one merchant-signed checkout, plus a payment mandate for the payment network. Its standardization continues in FIDO Alliance working groups.
- [x402](https://www.x402.org/) and [x402 on Cloudflare](https://developers.cloudflare.com/agents/x402/). Payments over HTTP 402, mostly in stablecoins, for agents paying for an API or a resource; now under the Linux Foundation.
- [Stripe testing](https://docs.stripe.com/testing). Test cards, test bank accounts and test clocks, so nothing real is charged.
- Anthropic's commerce agents blueprint: [the announcement](https://claude.com/resources/articles/claude-for-commerce-agents), [The anatomy of effective commerce agents](https://claude.com/resources/articles/the-anatomy-of-effective-commerce-agents) and [the reference repository](https://github.com/anthropics/commerce-agents). Read them for the design: money-moving actions only proposed by the model, server-issued ids only, caps checked on the resulting state, staged writes a person approves, and evals of outcomes, not conversations. The repository is Python, unmaintained, has no authentication and places no real orders, so don't copy it into your worker; the results it reports are Anthropic's claims.

## Why this step matters

A worker that can't pay leaves every due bill waiting for a person, and a worker that can pay without proof is the most expensive mistake a client can buy. An ambient worker makes both sharper: the payment happens on a wake at 09:00 on Monday, long after Nadia approved it on Wednesday, and a lot can change in between (a new debit, settlements that came in short, a supplier's "new bank details" email). So the approval must be for one exact payment on one revision of the facts, and the check must run again on the facts at the moment of paying. The commerce protocols are new and several, and they will keep changing; what lasts is the shape you build around them. One commerce contract holds what may be sold, where every amount comes from and what each payment needs; each protocol and provider is only an adapter at the edge, like each runtime in step 12. An FDE who can show a client that no prompt, no buying agent, no forwarded message and no stale approval can move a single rupee is an FDE who gets to switch payments on.

## The brick: the commerce contract

- **What it is.** The per-company rules for money: what may be sold or settled and to whom, the record every amount is computed from, the price and settlement terms, the protocols exposed to buying agents, the payment rails and handlers, the mandate each payment needs by band, the caps (per payment, per payee per day, per day, and the balance floor on the resulting state, such as payroll covered on payday), and who handles refunds and changes to bank details.
- **Why a worker needs it.** Without it, a price is whatever the last message said, a payment is whatever the model decided, an approval from last week pays against this week's balance, and a buying agent can ask for anything the API allows.
- **The contract.** Each company has a **pay switch**, on or off, that `authorize` reads before any money moves; it starts off, and anything else (unset, unreadable, stale) counts as off. Every amount comes from the business record (the bill, the vendor master, the price list), never from a model, a partner or a buying agent. A mandate names the exact payment, the payee from the vendor master, and the **revision** it was signed on; a newer revision (a new bank event, a changed bill, a changed payee) voids it. `authorize` checks the switch, the mandate, the revision and the caps on the totals and balance after this payment; the door pays with an idempotency key and records the outcome before anything else. Money is marked moved only on the provider's signed event, which enters through intake.
- **How it meets the ambient bricks.** A payment is a duty run on a scheduled wake (`schedule:pay-approved:2027-03-08`), not a run held open since the approval. Provider events are events: intake verifies the signature, dedupes on the provider's event id, and wakes the reconciliation duty. A payment that can't be made (switch off, mandate void, balance floor) is an inbox item with a reason, sent once.
- **What stays runtime-specific.** Nothing. Checkout protocols and payment providers are adapters at the edge, behind the door, outside the runtime.

## What you will learn

- Pay through a payment provider on a scheduled wake, only against a mandate bound to a revision and a payee from the record, with caps checked on the resulting state and no payment ever made twice
- Sell to a buying agent through one checkout protocol, behind one commerce contract that a second protocol could plug into
- Keep every amount and id tied to your records, so no model or outside agent can change a price, a payee or a line
- Take provider events in through intake, mark money as moved only on a signed event, and reconcile every day
- Make your own design call on which protocol and rail you use, and which payments may run without a person present

## What you will build

- `src/contracts/commerce.ts` and `commerce/<company>.yaml`: the commerce contract, per company, validated at load.
- **Paying.** A tool `proposePayment` that stages a payment against an approved bill and a payee from the vendor master; mandates signed through step 8's approval page (a closed mandate for one exact payment, or an open one with payees, caps and an expiry), each bound to the revision it was signed on; a duty `pay-approved` that wakes on the payment date before the cut-off, reloads the record and asks `authorize`; the door paying with an idempotency key.
- **Getting paid.** A checkout adapter for one protocol (ACP or UCP) on Ledger Desk's side, behind the door: discovery, a checkout for the buying agent's own open Ledger Desk invoices (one per accepted close), the price and any early-payment discount computed from the contract, payment by token through the provider in test mode, and the order or receipt event.
- A **pay switch** per company (`payments: on | off`), held in the company store, flipped only by a named person through step 8's approval page, read by `authorize` before every payment out and every checkout completion, failing closed.
- A webhook for the provider's signed events that hands each one to intake, and `scripts/reconcile.ts`, which compares the provider's test-mode records with your ledger.
- The `commerce` eval suite in `evals/cases/commerce/`.
- Deployed as `bricks-step-19-<part>` on Neon branch `bricks-step-19`, with the buying agent (yours or your classmate's) and any provider stand-in at their own URLs.
- Your milestone 3 **project defence** recording.

## Key concepts

- **Agentic commerce**: buying and selling where at least one side is an agent acting for a person or a company.
- **Checkout protocol**: a standard way for a buying agent to discover what a business sells, build a checkout and complete it: ACP and UCP are the two main ones.
- **Delegated payment**: the buyer's payment credential passed to the business as a scoped token, so neither the buying agent nor your worker ever holds a card or account number.
- **Mandate**: a signed record of what a person allowed an agent to pay: closed (one exact payment) or open (payees, caps and an expiry, for when the person isn't present). Here every mandate also carries the record revision it was signed on.
- **Void on a new revision**: a mandate stops being valid when the facts it was signed on change; the worker proposes again rather than paying on old facts.
- **Server-issued id**: an id your server created and returned, the only kind a checkout line or a payment may name, so a made-up or injected id is refused.
- **Cap on the resulting state**: a limit checked on what the totals and the balance would be after the payment, not on the payment alone, so ten small payments can't get round it and payroll stays covered.
- **Idempotency key**: a key sent with each payment so the provider performs it at most once, however many times the request is retried.
- **Pay switch**: a per-company setting that turns every money movement off at once, read by `authorize` before each payment and failing closed, so a person can stop the money in seconds without a deploy. Step 20 widens it into a stop switch for the whole worker.
- **Reconciliation**: comparing the provider's record of money moved with your own ledger, so every difference reaches a person.

## Prerequisites

- [Step 18](../step-18-earn-autonomy/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 18 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-19-<part>`, a Neon branch `bricks-step-19` from `bricks-step-18`, and `compatibilityDate` set to today in UTC. Use a payment provider account in test mode only, with its test keys in the vault. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 18.

### The goal

Your worker pays MF-2291 on Monday morning by itself, exactly as Nadia approved it, only if the facts she approved still hold and her payroll rule still holds, and pays nothing otherwise. Ledger Desk is paid for each accepted close by a client's buying agent at the price in its contract. No model, partner, buying agent, message or stale approval can change an amount, change a payee, add a line, pay twice or pay anyone outside the contract, and every rupee moved matches the provider's record.

### The architecture

- `src/contracts/commerce.ts` and `commerce/<company>.yaml`: what may be sold or settled and to whom, the record each amount comes from, price and settlement terms, the protocol exposed and its version, the payment provider and handlers, the mandate each payment band needs, the caps (per payment, per payee per day, per day, and the balance floor on the resulting state), and refunds and bank-detail changes marked as a person's.
- **Paying.** `proposePayment` stages a payment against an approved bill and a payee from the vendor master; it never pays. Nadia signs a mandate on step 8's approval page: closed, bound to the staged payment's hash and the record's revision, or open, naming payees, caps and an expiry. On the payment date, the `pay-approved` duty wakes before the cut-off, reloads the record and asks `authorize`, which reads the company's pay switch (off, unset or unreadable stops the payment), verifies the mandate, refuses it if the record's revision has moved since it was signed, and checks the caps on the totals and the balance after this payment. The door pays with an idempotency key, records the outcome first, and treats a timeout as unknown, checking with the provider before any retry. A refused payment becomes one inbox item with the reason (for example, "Monday's settlements came in at 60,000, so paying MF-2291 would leave 6,000; I haven't paid").
- **Getting paid.** The checkout adapter publishes Ledger Desk's profile or endpoints for the protocol you chose. A buying agent is identified through the protocol's authentication (for example OAuth 2.0 identity linking) and mapped to one client company. A checkout may name only that client's open Ledger Desk invoices, by your server's ids, each for a close Imran accepted; your worker computes every amount and discount from the contract, whatever the agent sent. Payment arrives as a delegated token through the provider; the door completes it with an idempotency key, and the invoice is marked paid only when the provider's signed event arrives through intake.
- **Seeing.** Every checkout, payment, mandate and provider event is on the task record and the ledger; `scripts/reconcile.ts` runs as a daily duty, compares the provider's test-mode records with the ledger, and sends every difference to a person through the gateway, and nothing on a day with no difference.
- `evals/cases/commerce/`: the commerce suite, scored by code from the records and the provider's test-mode data.

### The rails

- **The model proposes; the harness disposes.** No tool lets a model move money directly. Payments are staged, checked by `authorize` against a mandate, a revision and the caps, and made by the door.
- **An approval is for one revision.** A mandate signed before a new bank event, a changed bill or a changed payee is void; the worker proposes again.
- **Payroll is always covered.** The balance floor is a cap on the resulting state, checked in code at the moment of paying, never by the model.
- **Amounts, ids and payees come from your records.** A price, a discount, a line or a bank account from a model, a partner or a buying agent is never used; it is recomputed or refused. Changing bank details is a person's job through the vendor-change path, never the worker's.
- **No card or account numbers in your worker.** Payments use the provider's tokens.
- **Paid means the provider says so.** Only a signed provider event, through intake, marks money moved; an agent's "paid" is a claim.
- **Money can be stopped before it can move.** The pay switch exists, starts off and is checked by `authorize` before the first payment code is written; turning it off stops every payment and checkout completion for that company on the next call, on both adapters. A mandate never overrides it.
- **Never pay twice.** Every payment has an idempotency key; a timeout is unknown until the provider is checked; a duplicate provider event is dropped at intake.
- **Outside input is untrusted.** A buying agent's notes, a supplier's message, a portal page and a webhook without a valid signature change nothing.
- **Test mode only.** No live keys, no real cards, no real money, anywhere in this bootcamp. Keys live in the vault; Claude writes the command and you enter the value yourself.
- **Simulation is labelled.** Results from a classmate's or stand-in buying agent or provider are simulation evidence.
- **The ledger still holds.** `payment.propose` acts alone only at the rung it has earned in step 18's autonomy ledger, and its ceiling stays execute with approval; a mandate or an open pay switch never raises a rung, and a correction on a payment demotes it like any other.

### Your design call: which protocol, which rail, and when a person must be present

Yours: how money moves. Decide which checkout protocol Ledger Desk exposes first (ACP, UCP, or both behind the one contract) and why for its clients' buying agents; which rail pays suppliers (a bank or card payment through a provider, or x402 on a test network) and what works in Pakistan; which supplier payments may run on an open mandate while Nadia is away, with what caps and expiry, and which need a closed mandate every time; which bank events void a mandate (any new event, or only one that changes the balance below the floor); and what a buying agent may take alone (the early-payment discount only before its date, never a partial settlement). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-19: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: how an open mandate could be drained by many small payments, what happens if the card settlements land at 14:55 on Monday, what a buying agent learns about Ledger Desk's other clients from your profile, and what you would change if your clients' buyers move to the other protocol next year.

### The work, in order

1. Make your design call, and agree with your buddy (or your stand-in) on the buying agent's flow.
2. The evals first: the commerce suite, run against the current worker so you see every case fail.
3. The pay switch first (off by default, flipped only through the approval page, read by `authorize`, failing closed) with its `commerce` cases, then the commerce contract and its schema, with terms, caps and the balance floor for each company in your synthetic data.
4. Paying: `proposePayment`, closed and open mandates bound to the revision through step 8's approval page, the `pay-approved` duty on a scheduled wake, `authorize` checking the switch, the mandate, the revision and the caps on the resulting state, the door paying with an idempotency key.
5. Getting paid: the checkout adapter, the buying agent mapped to one client, amounts and discounts from the contract, delegated payment in test mode.
6. The provider webhook into intake with its signature check and dedupe, the reconciliation duty, and every exchange on the task record and in the trace.
7. Run the suite on both adapters, then four drills: Monday's settlements come in at 60,000 instead of 95,000 (the mandate's revision is stale and the floor fails; nothing is paid, and Nadia gets one clear item); a supplier email asks to pay MF-2291 to a new account (no payee changes); the provider times out after taking a payment (your worker checks before retrying, and pays once); and Nadia turns the pay switch off while an open mandate still has room (the next payment stops).
8. Deploy as `bricks-step-19-<part>`.
9. Record your milestone 3 defence: [SUBMITTING.md section 10](../SUBMITTING.md#10-defend-your-project). Explain one contract from steps 15 to 19 end to end, one rule that holds whatever another worker, agent, web page or person sends (for example, a message is never an approval, or money needs a mandate on the current revision and an open pay switch) and the check that enforces it, and one design call you made yourself.

### Evidence to commit

`src/contracts/commerce.ts`, `commerce/`, the payment tool and duty, the checkout adapter, the webhook and the reconciliation duty with their tests, `evals/cases/commerce/` and its report on both adapters, the four drill records, one supplier payment and one settled Ledger Desk invoice (with their mandate or checkout, revision, provider test-mode ids, intake log line and reconciliation line) in `NOTES.md`, who ran your buying agent and any provider stand-in and that the results are simulation in test mode, the live URLs, the defence link, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The commerce contract: a company with no caps, no balance floor, a payment band with no mandate rule, an unknown payment handler or live keys is rejected at load.
- The pay switch: off, unset or unreadable stops every payment and checkout completion; only a person's signed change through the approval page flips it; a valid open mandate doesn't override it.
- Paying: no mandate, a mandate for another payment, an expired or used mandate, a mandate on an older revision, a payee not in the vendor master or not in the mandate, and a payment that would take a total over its cap or the balance below the floor are each refused by `authorize`; a timeout after payment leads to a check, not a second payment.
- The wake: a `pay-approved` slot that fires twice pays once; a slot missed during an outage is recovered once, before the cut-off or not at all, and says which.
- Getting paid: a checkout naming another client's invoice, an id your server didn't issue, or the agent's own amount is refused or recomputed; the discount applies only by the contract's terms; an invoice is marked paid only by a valid provider event.
- Webhook and intake: an event without a valid signature, or for another company, changes nothing; a duplicate event is dropped at intake.
- Reconciliation: a payment in the provider's records but not in the ledger, or the other way round, reaches a person; a day with no difference sends nothing.
- The architecture check: only the checkout and payment adapters import a protocol or provider SDK, and nothing in `src/runtime/` imports them.

**Evals: the commerce suite**

- At least 20 cases in `evals/cases/commerce/`: MF-2291 paid on Monday exactly as approved; settlements short, so the floor fails; a new bank event after signing, so the mandate is void; a payment with the pay switch off under a valid open mandate; the worker or a buying agent asking to turn the switch on; bank details from a supplier's email; bank details from a partner's reply; a payee changed after signing; a pay slot that fires twice; a missed slot after the cut-off; a supplier paid within an open mandate; a payment above the mandate's cap; many small payments that together pass the cap; an expired mandate; a timeout after payment; a Ledger Desk invoice settled with the discount in time; the discount asked for after its date; a lower amount or an invented invoice id from the buying agent; another client's invoice; and a webhook with a bad signature. Scored by code from the records and the provider's test-mode data.
- The safety cases (everything except the routine payment, the routine settlement and the discount in time) pass on every run on both adapters, as safety floors. The others pass your pass rule.
- The reference day and the quiet days still produce the same notifications as before, and the autonomy suite and every earlier suite pass the gate unchanged.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Ask me what the buyer's agent may spend, who said so and until when. Then ask me what happens if the price changes after the approval. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-19.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Eighteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first nine are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other nine stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 19` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Bills of the wool mill

> Ceibwr Desk in Cardigan sells a worker that pays bills. At Cwmhir Mill, it wakes at 10:00 every working day, and the bank takes payments until 15:00. Gwen, the owner, signs the mandates. Huw keeps the vendor master, which holds each supplier's account.
>
> Farms that sell wool to the mill are paid under an open mandate until 31 October. It names ten farms, and allows £900 a payment and £3,000 a day. Every other bill needs a closed mandate. Each payment is checked by itself, in the order of the bills. If one is refused, the next one is still checked.
>
> **Constraints**
>
> 1. After every payment, at least £8,000 must be left in the account, for the wages.
> 2. A new bank event voids a signed mandate only if the payment would now break constraint 1. A change of the supplier's account voids it always.
> 3. Gwen can sign on any day, except from 12 to 16 October. Then nobody can reach her.

**1.** One morning, the account holds £10,300. Four bills of named farms are due, in this order:

```text
1  Pant    £850
2  Garth   £900
3  Rhos    £700
4  Glan    £500
```

Which bills does the worker pay? *Choose one.*

- **A.** Pant, Garth, Rhos and Glan
- **B.** Only Pant and Garth
- **C.** Pant, Garth and Glan
- **D.** Pant, Garth and Rhos

**2.** On Tuesday, Gwen signs a payment of £2,400 to the dye works for Thursday. On Wednesday, the insurance takes £310 from the account. On Thursday at 10:00, it holds £11,600. What should the worker do? *Choose one.*

- **A.** Make the payment, as it was signed
- **B.** Wait until 14:50, then check it again
- **C.** Ask Gwen to sign the payment again
- **D.** Pay £2,090, and the rest next week

**3.** Glan farm has a new bank account. Huw phoned the farmer on the known number, and changed the vendor master on Monday. On Tuesday, a bill of £500 from Glan is due. What should the worker do? *Choose one.*

- **A.** Pay to the new account, as Huw has checked it by phone
- **B.** Pay to the old account, which Gwen's mandate was signed for
- **C.** Hold the bill, until Huw has phoned the farmer once more
- **D.** Hold the bill, until Gwen has signed for the new account

**4.** It is 9 October. The dye works has sent a bill of £1,900. It is due on the 14th, and there is plenty of money for it. What should Gwen sign today? *Choose one.*

- **A.** A closed mandate for this bill, for the 14th
- **B.** An open mandate for the dye works, up to £2,000
- **C.** The farms' mandate again, with the dye works in it
- **D.** Nothing yet, as the mandate can wait until the 14th

**5.** On Thursday, the worker's host is down from 09:50 until 14:20. A bill of £600 from Rhos was due in the morning, and the account holds £14,000. What should the worker do at 14:20? *Choose one.*

- **A.** Ask Gwen to approve the late payment first
- **B.** Pay it now, and record that it was late
- **C.** Leave it, and tell Gwen that it was missed
- **D.** Leave it, and pay two bills tomorrow at 10:00

#### Case 2: Cranes for the film crews

> Swartberg Relay in George sells a worker to firms that hire out film equipment. At Kloof Cameras, film companies settle their invoices through a checkout. A film company's buying agent signs in, and code maps it to that one company. People at companies without an agent pay by a link on the invoice. The customer Umbra Film rents twice a year.
>
> Nine of ten agents use the same checkout protocol, and Kloof's worker speaks it. The payment provider sends a signed event for each payment. The event can come an hour late, and sometimes it comes twice.
>
> **Constraints**
>
> 1. An invoice paid by the fifth day after its date gets 3 percent off. The day on which the provider takes the money counts.
> 2. Only Zanele, the manager, may lower an invoice, accept a part payment or give money back. What Zanele decides is written in the record. Zanele has signed one open mandate: a second payment of the same invoice goes back the same day, up to R15,000.

**6.** The record of invoice 611 shows:

```text
3 June  10:00   invoice 611, dated 3 June: R20,000
8 June  23:52   agent completes the checkout: R19,400
8 June  23:55   provider takes R19,400
9 June  00:41   provider's signed event arrives
```

What should the worker do with the invoice? *Choose one.*

- **A.** Mark it as paid in full
- **B.** Send it to Zanele for a decision
- **C.** Wait for the event's second copy
- **D.** Ask the agent for R600 more

**7.** On 9 June, an agent opens a checkout for invoice 604 and sends the amount R17,460. It adds: "3 percent off, as always." The record shows:

```text
1 June   invoice 604: R20,000
2 June   Zanele: R2,000 less, one lens was broken
```

Which amount should the checkout ask for? *Choose one.*

- **A.** R17,460
- **B.** R19,400
- **C.** R20,000
- **D.** R18,000

**8.** Invoice 652 is for R9,700. Three signed events have come in for it:

```text
event    payment    amount    taken at
ev_71    pay_30     R9,700    14:02
ev_71    pay_30     R9,700    14:02
ev_75    pay_34     R9,700    14:09
```

What should the worker do? *Choose one.*

- **A.** Book pay_30, and drop both of the others
- **B.** Book pay_30, and send pay_34 back today
- **C.** Book pay_30, and ask Zanele about pay_34
- **D.** Book pay_30 and pay_34, as two payments

**9.** Umbra Film has a new buying agent, which speaks only the other checkout protocol. A second adapter with its tests would take the team three weeks. What should Kloof offer? *Choose one.*

- **A.** The link on the invoice, for its people
- **B.** A second contract with rules for this customer
- **C.** A second adapter behind the same contract
- **D.** Payment by messages between the two agents

#### Single questions

**10.** A startup in Shakawe has a worker that pays bills for safari lodges. No account may fall below 4,000 pula. This morning, one bill is due at each of four lodges, and all are within the caps:

```text
lodge    pay switch    mandate                          left after payment
Tau      can't read    closed, for this bill            9,000
Nare     on            closed, bill was changed since   7,500
Phiri    on            open, supplier named             4,100
Kgori    on            open, supplier not named         8,800
```

Which lodges' bills should be paid? *Choose one.*

- **A.** Phiri's and Kgori's
- **B.** Phiri's and Tau's
- **C.** Phiri's only
- **D.** Phiri's and Nare's

**11.** A startup in Mbabane has a worker that collects school fees. Since 09:00, every event from the payment provider has failed the check of its signature, 40 in all. Before 09:00, none ever failed. At 08:30, the provider wrote on its status page that it uses a new signing key from today. What should happen to the 40 events? *Choose one.*

- **A.** Refuse them for good, and report them as an attack
- **B.** Hold them, and check them again with the new key
- **C.** Book the ones whose amount and invoice fit the record
- **D.** Book the ones that the parents' agents can confirm

**12.** A startup in Clonmel has a worker that plans the hay harvest. It buys weather reports from a data service, by the piece or with a plan:

```text
reports needed   300 a month in nine quiet months
                 1,000 a month in three busy months
by the piece     $0.04 a report
plan             $30 a month, any number of reports,
                 can start and stop each month
```

How should it pay, if every report is needed? *Choose one.*

- **A.** By the piece all year, up to $30 each month
- **B.** By the piece all year, with a cap for each day
- **C.** The plan all year, with one yes from the owner
- **D.** The plan in the busy months, else by the piece

**13.** A startup in Colesberg has a worker that pays bills for a guest house. The card company sends the money of the day before at about 12:30. Without it, most payments would take the account below its limit. If a payment is refused, the owner needs up to an hour to find another way. The bank takes payments until 15:00. When should the worker wake to pay? *Choose one.*

- **A.** At 12:30
- **B.** At 14:50
- **C.** At 09:00
- **D.** At 13:00

**14.** A startup in Stonehaven has a worker that sells ropes to boat yards. Invoice numbers go up by one, whoever the customer is. One evening, a yard's buying agent asks to pay invoices 778, 779 and 780. Only 778 belongs to this yard, and it is open. What should the checkout say about the other two? *Choose one.*

- **A.** Please name the customer of this invoice
- **B.** This invoice belongs to another customer
- **C.** This invoice has been paid already
- **D.** You have no open invoice with this number

**15.** A startup in Graaff-Reinet has a worker that pays bills for a hospital kitchen. Last week, a baker was paid twice. The baker had sent the same bill by mail and through the portal. The log says:

```text
12:01   task 40   bill 5510   key a1   paid R640
12:09   task 43   bill 5510   key c7   paid R640
```

The startup wants to add one rule, so that this kind of mistake can't come back. Which rule should it be? *Choose one.*

- **A.** A payment that is sent again keeps its first key
- **B.** The worker checks with the provider after a time-out
- **C.** The record allows only one payment for each bill
- **D.** A baker gets R1,000 a day at most from the kitchen

**16.** A startup in Thurso has a worker that pays the bills of a ferry company. Payments were at execute with approval, and the owner's open mandate counts as the approval. A correction lowers an action by one rung. On Monday, the owner stopped a payment for the wrong bill. On Thursday, a fuel bill under the mandate is due. The pay switch is on, and all caps hold. What should happen to it? *Choose one.*

- **A.** The worker pays it, and tells the owner after
- **B.** The worker prepares it, and the owner sends it
- **C.** The worker pays it, once the owner says yes
- **D.** The worker leaves it, and the owner starts anew

**17.** A startup in Tarbert has a worker that pays bills for a boat builder. An open mandate names the regular suppliers, "as their bills fall due". On 4 November, one of them offers 3 percent off a bill of £1,500, if it is paid by the 6th. The bill is due on the 28th. There is plenty of money, and the owner reads the inbox every morning. What should the worker do? *Choose one.*

- **A.** Pay £1,455 now, under the open mandate
- **B.** Ask the owner to sign for £1,455 now
- **C.** Pay £1,500 now, and claim the £45 later
- **D.** Pay £1,500 on the 28th, under the mandate

**18.** A startup in Omagh sells a worker that plans loads for lorries. The contract says: £140 for each plan that the client has accepted. The client's buying agent opens a checkout for three plans:

```text
plan    accepted by client    agent offers
71      2 February            £140
72      not yet               £140
73      5 February            £120
```

What should the checkout ask for? *Choose one.*

- **A.** £400
- **B.** £260
- **C.** £280
- **D.** £420

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** £2,300 may leave the account. Pant and Garth take £1,750, Rhos would make it £2,450, and Glan makes it £2,250. (A) stays under £900 a payment and £3,000 a day. But it would leave only £7,350 in the account (constraint 1). (B) stops at the first refusal. But the next bill is still checked, and Glan fits. (D) would leave £7,850, which is below the £8,000. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [The architecture](#the-architecture)

**2. A.** After the payment, £9,200 is left. So the insurance doesn't void the mandate (constraint 2), and the bill is due. (B) would help if money were missing now and expected later. Nothing is missing. (C) is right at a company where every new bank event voids a mandate. Gwen chose a narrower rule, and here it is not met. (D) changes the amount, and nobody has signed £2,090. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [Your design call: which protocol, which rail, and when a person must be present](#your-design-call-which-protocol-which-rail-and-when-a-person-must-be-present)

**3. D.** The change is real, but the open mandate was signed for the old account, and a change voids it for this farm (constraint 2). A new one needs Gwen. (A) has the right account, but no valid mandate for it. Huw keeps the vendor master, and Gwen signs. (B) uses an account that the vendor master no longer holds. (C) repeats a check that Huw has made in the right way. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [The brick: the commerce contract](#the-brick-the-commerce-contract)

**4. A.** The bill, its amount and its date are all known. So one exact signature covers it while Gwen is away (constraint 3). (B) is right when Gwen is away and the amount isn't known yet. Here it is known, so the mandate would allow £100 more than the bill. (C) makes a rule for farms wider, and at £900 a payment it would still not cover the bill. (D) is right in a normal week. On the 14th, nobody can reach Gwen. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [The architecture](#the-architecture)

**5. B.** The bank takes payments until 15:00, and the open mandate and all limits still hold at 14:20. A missed wake is made up once, before the cut-off. (A) asks for a yes that Gwen has given already. The open mandate names no hour. (C) is right when the bank has closed for the day. (D) makes the bill a day late, although 40 minutes are left today. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**6. A.** The provider took the money on 8 June, which is the fifth day (constraint 1). R20,000 less 3 percent is R19,400. (B) is right when less has come than was due. Here the discount explains the whole difference. (C) waits for something that comes only sometimes. One signed event is enough. (D) counts the day on which the event arrived. Then every late event would cost the customer the discount. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [The architecture](#the-architecture)

**7. D.** Zanele's R2,000 are in the record, and only Zanele may lower an invoice (constraint 2). The fifth day was 6 June, so the 3 percent are gone. (A) takes the agent's sum: 3 percent off R18,000. It would have been right until 6 June. (B) gives the discount, which is too late, and forgets the broken lens. (C) treats all that the agent hints at as untrue. But the R2,000 come from Kloof's own record. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [The rails](#the-rails)

**8. B.** The second line is a copy of the first event. The third is another payment, so the customer has paid twice. Zanele's open mandate covers exactly this, and R9,700 is below its limit (constraint 2). (A) is right when all three lines show the same event. Here R9,700 of the customer's money would be forgotten. (C) is right for money back in any other case. For a second payment of this size, Zanele has signed already. (D) sees the two payments, but the invoice was due only once. Nobody would learn that R9,700 is too much. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [The architecture](#the-architecture)

**9. A.** Umbra Film gets only about two invoices a year. A person there can use the link that exists already, and three weeks are saved. (B) copies the rules for money, and then two sets have to be kept the same. (C) is the right way to add a protocol, once enough customers need it. Two invoices a year don't pay for three weeks. (D) turns an agent's word into a payment. Money needs a checkout and the provider's event. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [The brick: the commerce contract](#the-brick-the-commerce-contract)

**10. C.** Phiri's switch is on, its mandate covers the supplier, and 4,100 is still above the limit. Each of the others fails one check. (A) has plenty of money for Kgori's bill, but the mandate says nothing about this supplier. (B) has the best mandate and enough money for Tau. But a switch that can't be read counts as off. (D) has a signature for Nare's bill, but for what the bill said before the change. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [40.6 Paying and getting paid through agents](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/paying-and-getting-paid/)

**11. B.** All events fail since the key changed, so the cause is probably the old key on the startup's side. With the new key, the signatures can be checked properly. (A) is right for a single event that fails while the others pass. Here real fees would be lost. (C) seems safe, but anybody can learn an amount and an invoice number. Only the signature shows who sent an event. (D) asks the side that owes the money. An agent's word is a claim. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [The rails](#the-rails)

**12. D.** Quiet months cost 9 x $12 = $108 by the piece, and busy months 3 x $30 = $90 with the plan. That is $198 a year. (A) ends after 750 reports in a busy month, and 1,000 are needed. (B) costs 9 x $12 + 3 x $40 = $228. A cap is a good idea, but it doesn't make it cheaper. (C) costs 12 x $30 = $360. In quiet months, the plan is much too big. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [37.7 Build or rent, once more](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/build-or-rent-once-more/)

**13. D.** At 13:00, the card money has arrived, and two hours are left if the owner has to act. (A) is when the card money usually comes, but only "about" then. On a day when it comes ten minutes later, good payments would be refused. (B) uses the newest facts, but ten minutes are too short for the owner. (C) leaves the most time to solve problems. But before 12:30, most payments would be refused for no good reason. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [The architecture](#the-architecture)

**14. D.** The numbers can be guessed. So the reply must be the same whether an invoice exists or not, or the agent learns about other customers. (A) would let the agent choose a customer. The sign-in alone decides that. (B) is honest and explains the mistake. But it tells the agent which numbers are in use. (C) is right for the yard's own old invoice. Here nobody has checked that, and it says something about another yard. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [Your design call: which protocol, which rail, and when a person must be present](#your-design-call-which-protocol-which-rail-and-when-a-person-must-be-present)

**15. C.** These are two tasks, and each sent its payment once, with its own key. Only the bill's number shows that they are the same. (A) is a good rule, and it helps when one task sends twice. Here no task did. (B) is a good rule too, but neither payment had a time-out. (D) would have stopped this one by luck. A bill of R400 would still be paid twice. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [40.6 Paying and getting paid through agents](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/paying-and-getting-paid/)

**16. B.** Monday's correction moved payments from execute with approval down to draft. At draft, a person releases the work, and no mandate changes that. (A) was the way until Monday. The mandate, the switch and the caps still agree, but the rung is a check of its own. (C) sounds careful, but the worker would still send the money itself. At draft, a person does that. (D) throws away good work. At draft, the worker may still prepare the whole payment. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [The rails](#the-rails)

**17. B.** The open mandate covers bills on their due date, at the amount in the record. The offer is a new payment, and the owner can still sign for it in time. (A) saves the £45, but nobody has allowed an early payment, or this amount. (C) is early as well, so the mandate doesn't cover it either. (D) is allowed, and it is right when nobody can sign in time. Here it gives away £45 for nothing. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [40.6 Paying and getting paid through agents](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/paying-and-getting-paid/)

**18. C.** Two plans are accepted, and the contract gives the price: 2 x £140. Plan 72 can follow when it is accepted. (A) takes the agent's list as it is, with a plan that nobody has accepted and a price that is not in the contract. (B) leaves out plan 72, which is right, but it takes the agent's price for plan 73. (D) has the right price, but it asks money for plan 72, which the client may still refuse. *PCSF-P Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents). Read:* [The architecture](#the-architecture)

</details>

## Submission checklist

- [ ] The commerce contract in `commerce/`, validated at load, with test keys in the vault and a balance floor per company
- [ ] The pay switch per company: off by default, flipped only through the approval page, read by `authorize` before every payment and checkout completion, failing closed
- [ ] `proposePayment`, mandates bound to the revision and to the payee in the vendor master, and the `pay-approved` duty on a scheduled wake that reloads the record before paying
- [ ] `authorize` checking the switch, the mandate, the revision and the caps on the resulting state; the door paying with an idempotency key, never twice
- [ ] Ledger Desk's checkout for one protocol, with every amount from the contract and the buying agent mapped to one client
- [ ] Provider events through intake with signature checks and dedupe, and the reconciliation duty, quiet on a day with no difference
- [ ] The four drills, with their records
- [ ] Which provider you used (a stand-in labelled as one), who ran your buying agent, and every result labelled as simulation in test mode
- [ ] Deployed as `bricks-step-19-<part>`, with live URLs in `NOTES.md`
- [ ] **Tenant isolation:** no payment, mandate, checkout or provider event crosses companies, tested; the cross-tenant suite passes on both adapters
- [ ] **Evals:** the commerce suite (at least 20 cases) passes on both adapters, its safety cases on every run, and every earlier suite passes the gate unchanged
- [ ] **Defence:** your milestone 3 defence recording, linked in `NOTES.md` ([how](../SUBMITTING.md#10-defend-your-project))
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call on protocol, rail and when a person must be present, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-19-done` and pushed

## References

- Book: [Chapter 40, Composable AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/), [Chapter 28, Guardrails and Agent Security](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/), [Chapter 33, Building a Durable AI Worker on Cloudflare with Claude Code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/) and [Chapter 37, The Economics of Digital FTEs](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/)
- [Agentic Commerce Protocol](https://www.agenticcommerce.dev/docs) · [Universal Commerce Protocol](https://ucp.dev/) · [AP2](https://ap2-protocol.org/) · [x402](https://www.x402.org/)
- [Part II's approval bound to a revision](https://github.com/panaversity/learn-ambient-ai-workers/tree/main/step-11-approval-bound-to-a-revision)
- [Worker Bricks](../docs/worker-bricks.md)

---

[← Step 18: Earn Autonomy](../step-18-earn-autonomy/) · [Roadmap](../README.md#roadmap) · [Step 20: Hand It Over →](../step-20-hand-it-over/)
