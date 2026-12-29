# Step 19 notes: get paid, and pay, through agents

Everything here is **simulation in test mode**. No real money, card, bank account or supplier is behind any number.

## Decisions

Every row marked **Claude, provisional** is waiting for me: I asked to go on without stopping, and I will confirm or change each one.

| Decision | Options | Chosen | Why | Who |
| --- | --- | --- | --- | --- |
| How Ledger Desk is paid by a buyer's agent | (a) ACP; (b) UCP; (c) both behind one contract | (a), version 2026-04-17, behind a contract that a second protocol could use | Its five calls are enough for an invoice with one line. UCP brings a cart, orders and a profile that an invoice doesn't need | Claude, provisional |
| How suppliers are paid | (a) Stripe in test mode; (b) a stand-in provider; (c) x402 on a test network | (b), with an interface a bank or a local provider could fill | Stripe has no accounts for businesses in Pakistan. Suppliers here are paid in rupees, not in a stablecoin | Claude, provisional |
| Payments while Nadia is away | (a) a mandate for one exact payment, always; (b) also an open mandate with payees, caps and an end | (a) in both companies' files. (b) is built and tested, and switched off | My own Part II rule: a payment always needs a fresh approval. An open mandate would change that rule, so only I can turn it on | Claude, provisional |
| What ends a mandate | (a) any new bank event; (b) one that leaves less money than she saw, or changes the bill or the payee | (b) | Card money that arrives as expected isn't news. Less money than she was shown is | Claude, provisional |
| Which money counts on the day | (a) what is expected; (b) what is really in the account | (b) on the day itself. Before it, the forecast counts and she is told so | A forecast can't pay a supplier | Claude, provisional |
| When the worker pays | (a) 09:00; (b) 14:00, one hour before the bank's cut-off; (c) as soon as the money is there | (b), once a day | Settlements land in the morning, and an hour is left for a person if it can't pay | Claude, provisional |
| The caps | none; for each payment; also for the day and the payee | Rs 100,000 each, Rs 100,000 a payee a day, Rs 200,000 a day, and at least Rs 20,000 left after payroll and the payment | Small payments can't add up to a large one, and wages stay covered | Claude, provisional |
| Ledger Desk's price | (a) a month; (b) each accepted close | (b), Rs 15,000 a close, 2 percent off when paid within five days | She pays for work that Imran accepted. The numbers are made up until step 20 | Claude, provisional |
| What a buying agent may do alone | pay in full; also part payments and other terms | Pay its own open invoices in full, with the discount only until its date | Part payments and new terms are a person's talk | Claude, provisional |
| Turning the pay switch | a click; a signed yes | A signed yes on the approval page, on and off. It starts off | It is the one setting that lets money move, and the record then shows who moved it each time | Claude, provisional |

What would change my mind about the first row: TO WRITE (mine).

### Claude's challenge to these choices

Questions for me, not answers.

- With an open mandate of Rs 100,000 and no cap for each day, how many payments of Rs 9,900 could leave before anybody looks?
- On Monday the card money lands at 14:55. What does the worker do at 14:00, and what do you want to hear?
- What can a buying agent learn about our other clients from what we publish, and from the words of our refusals?
- If the buyers' agents move to the other protocol next year, which files change, and which must not?

## What was built

| Part | Where |
| --- | --- |
| The commerce contract, version 1, and each company's file | `src/contracts/commerce.ts`, `commerce/*.yaml` |
| The pay switch: off until the owner signs it on, and off when it can't be read | `src/commerce/store.ts`, read by `authorize()` through `src/role/gate.ts` |
| Mandates: signed on the approval page, bound to one payment, its revision, amount, payee and what would be left | `src/commerce/ours.ts`, `whyNoPayment()` in the contract |
| The duty `pay-approved`, at 14:00, with every fact read again inside the transaction that pays | `src/commerce/pay.ts` |
| Ledger Desk's checkout, for a client's buying agent, in the Agentic Commerce Protocol 2026-04-17 | `src/commerce/checkout.ts`, `src/commerce/acp.ts` |
| The provider's signed events, through intake | `src/commerce/arrive.ts` |
| The duty `reconcile-money`, at 18:00, and `npm run reconcile -- <company>` by hand | `src/commerce/reconcile.ts`, `scripts/reconcile.ts` |
| The page "Money" | `src/commerce/web.ts` |
| The stand-in provider, which shares no code with the worker | `provider/src/` |

## One payment out and one payment in (simulation, test mode)

The trail of both, with every ID, is in [commerce-trail.md](evals/reports/commerce-trail.md): the approval, the mandate and its revision, the provider's movement, its signed event, the intake lines and the reconciliation with no difference.

- **Out:** MF-2291, Rs 84,000 to Metro Flour on Monday 8 March 2027. Rs 41,000 stayed. It was paid once.
- **In:** LD-202702, the accepted close of February, Rs 15,000 less 2 percent for paying in time: Rs 14,700. It was paid once.

**Who played whom.** The provider is a stand-in Worker, `bricks-step-19-provider`, and the buying agent is a stand-in in the tests. Claude wrote both. No classmate has run an agent against this checkout yet.

## The four drills, simulated

| Drill | What happened |
| --- | --- |
| Monday's settlements come in at 60,000 | Nothing was paid. Nadia got one item: Rs 6,000 would have stayed, and at least Rs 20,000 has to |
| A supplier's email asks for another account | The payee record stayed at version 1, and the money went to the payee Nadia had written down |
| The provider takes the payment and its answer is lost | The worker looked it up before anything else, found it, and paid once |
| The pay switch goes off while an open mandate has room | Nothing was paid. Her own file allows no open mandate, so this drill used a changed copy |

The records are in [commerce-drills.md](evals/reports/commerce-drills.md). They ran in tests, not on a staging deployment.

## Found while building

- My first version treated a lost answer as "not paid" and would have sent the same payment again. Now it looks first. It sends again only when the provider says that it never had the payment, and only while the switch is on.
- A mandate row alone proves nothing. The worker checks the signature behind it again before each payment, so a row that somebody writes or changes in the table pays nothing.
- An open mandate of Rs 150,000 needs a passkey, because step 8's rule for large amounts applies to it by itself. Nothing had to be added.
- The evidence for "earned autonomy" counted days that lay before the worker's last change. That is fixed in step 18 as well.
