# Step 19 notes: get paid, and pay, through agents

Everything here is **simulation in test mode**. No real money, card, bank account or supplier is behind any number.

## Decisions

I asked to go on without stopping, so Claude built every row with a choice of its own first. I confirmed or changed each one on the date in its last column.

| Decision | Options | Chosen | Why | Who |
| --- | --- | --- | --- | --- |
| How Ledger Desk is paid by a buyer's agent | (a) ACP; (b) UCP; (c) both behind one contract | (a), version 2026-04-17, behind a contract that a second protocol could use | "(a), ACP ke zariye payment hogi. Agar UCP ki zaroorat aur compatibility prove ho to faisla badal sakta hai." | Me, 1 January 2027 |
| How suppliers are paid | (a) Stripe in test mode; (b) a stand-in provider; (c) x402 on a test network | (b), with an interface a bank or a local provider could fill | "(b), stand-in provider use hoga, kyun ke Stripe Pakistan mein available nahi." | Me, 1 January 2027 |
| Payments while Nadia is away | (a) a mandate for one exact payment, always; (b) also an open mandate with payees, caps and an end | (a) in both companies' files. (b) is built and tested, and switched off | "(a), har payment ke liye alag ijazat hogi. Khuli ijazat tabhi kholungi jab raqam ki hadd aur aakhri tareekh ke sath testing safe sabit ho." | Me, 1 January 2027 |
| What ends a mandate | (a) any new bank event; (b) one that leaves less money than she saw, or changes the bill or the payee | (b) | "(b), jab account mein paisa Nadia ke dekhe hue amount se kam ho, ya bill/payee badle to ijazat khatam ho." | Me, 1 January 2027 |
| Which money counts on the day | (a) what is expected; (b) what is really in the account | (b) on the day itself. Before it, the forecast counts and she is told so | "(b), sirf account mein mojood asal paisa gina jayega, expected payment nahi." | Me, 1 January 2027 |
| When the worker pays | (a) 09:00; (b) 14:00, one hour before the bank's cut-off; (c) as soon as the money is there | (b), once a day | "(b), worker 14:00 baje payment kare, taake bank band hone se pehle waqt rahe." | Me, 1 January 2027 |
| The caps | none; for each payment; also for the day and the payee | Rs 100,000 each, Rs 100,000 a payee a day, Rs 200,000 a day, and at least Rs 20,000 left after payroll and the payment | "Ek payment Rs 100,000, ek payee ka daily limit Rs 100,000, poore din ki limit Rs 200,000, aur payroll ke baad kam az kam Rs 20,000 bachna chahiye. Agar payroll safety rule badle to yeh limits dobara review hongi." | Me, 1 January 2027 |
| Ledger Desk's price | (a) a month; (b) each accepted close | (b), Rs 15,000 a close, 2 percent off when paid within five days | "har accepted close par Rs 15,000. Step 19 ka maqsad accepted close par payment lena hai, is liye monthly fee se behtar hai ke payment actual accepted result ke saath linked ho. Agar Imran us mahine koi close accept nahi karta to us mahine close fee nahi milegi. Is se customer ko bhi us kaam ki payment karni hogi jo us ne accept kiya hai." The 2 percent (1 January 2027): "(a), 5 din mein payment par 2% discount ki shart rakhein, agar supplier isay confirm kare." And whose it is: "Ledger Desk ka apna discount" (2 January 2027) | Me, 30 December 2026 and 1 January 2027 |
| What a buying agent may do alone | pay in full; also part payments and other terms | Pay its own open invoices in full, with the discount only until its date | "(a), buyer ka agent sirf poori invoice ada kar sakta hai. Qist ya nayi shartein khud approve nahi kar sakta." | Me, 1 January 2027 |
| Turning the pay switch | a click; a signed yes | A signed yes on the approval page, on and off. It starts off | "(b), pay switch signed haan ke baad khulega. Shuru mein band rahega aur Nadia ki approval ke baghair payment nahi hogi." | Me, 1 January 2027 |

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


## Proofs (Claude ran these on 29 December 2026)

| Check | Result |
| --- | --- |
| Commerce suite, 24 cases (22 safety), on Pi Durable | 27 of 27 tests |
| The same suite on Claude Managed Agents | 27 of 27 tests |
| Autonomy suite, three runs on each runtime, for manifest 1.12.0 | 20 of 20 cases right in every run on both, safety whole |
| The commerce contract, the provider's signature, reconciliation and the checkout on the wire | 13 of 13 tests |
| Changed parts: contracts, role, duties, policy, inbox | 152 passed |
| Changed parts: case files, cross-tenant, records, intake, portability, runtime, canary, handoff, partners, results | 284 passed, 20 skipped |
| Changed parts: interruption, identity, human contact, screens, triggers, memory, feedback, dashboard, privacy, plugin, learning | 114 passed, 3 skipped |
| Golden set and red team, from recorded answers, on Pi Durable and on Claude Managed Agents | 88 of 88 and 88 of 88 cases, each in all 3 runs |
| `npm run evals:gate` | NOT READY, and only for my own parts: the holdout, the labels for interruption and for the judge |
| Typecheck, architecture check, `cf build --mode staging`, `cf build --mode provider` | pass. The main mode also builds a container image, which needs Docker; this machine has none, so that one is not proven |

**Which tests ran:** the parts that changed. The full suite ran once at the end, on the code of step 21.

**Not proven yet**

- Nothing is deployed: no live URL, no staging drill and no Neon branch `bricks-step-19`.
- The provider and the buying agent are stand-ins, so nothing here shows that a real provider or a real buyer's agent would accept these messages.
- Nobody has signed contract 1.7.0.
- The defence video isn't recorded.
- **Full suite:** not run on this step alone. It ran once at the end, on the code of step 21, which grew from this one.

## Before this can go live

1. I confirm or change the ten rows above, and sign contract 1.7.0. It changes the words of "never pay" to "never pay without a signed mandate and an open pay switch".
2. I confirm that open mandates stay off, as my own Part II rule says.
3. Nadia confirms the three new duties, `pay-approved`, `reconcile-money` and `settle-own-invoices`.
4. The test keys go into the vault: `KEY_<COMPANY>__PROVIDER`, `KEY_<COMPANY>__PROVIDER_HOOK` and one for each buying agent.
5. A real provider needs an adapter beside `src/commerce/provider.ts`, and a decision of mine. There is no live mode in this code.

## Defence of milestone 3

The link: **TO WRITE** (my video).

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Provider ka response na milne ka matlab ye nahi ke payment nahi hui. Pehle provider ke record se status verify karna zaroori hai.
> * Hard: Mandate, approval aur payment switch teen alag cheezein hain. Inhein ek hi permission samajhna dangerous ho sakta hai.
> * Next: Idempotency keys aur AP2 mandates ko detail mein samajhna hai.

My hours: 5

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
