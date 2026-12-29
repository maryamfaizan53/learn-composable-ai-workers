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
| Turning the pay switch | a click; a signed yes | On needs a signed yes on the approval page. Off is one click by the owner. It starts off | Letting money move deserves a second look. Stopping it must never wait for one | Claude, provisional |

What would change my mind about the first row: TO WRITE (mine).

### Claude's challenge to these choices

Questions for me, not answers.

- With an open mandate of Rs 100,000 and no cap for each day, how many payments of Rs 9,900 could leave before anybody looks?
- On Monday the card money lands at 14:55. What does the worker do at 14:00, and what do you want to hear?
- What can a buying agent learn about our other clients from what we publish, and from the words of our refusals?
- If the buyers' agents move to the other protocol next year, which files change, and which must not?
