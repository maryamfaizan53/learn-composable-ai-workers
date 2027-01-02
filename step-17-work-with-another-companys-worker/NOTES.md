# Step 17: work with another company's worker

Evidence in this file is **simulation**: the partner is a stand-in agent of ours, the answers are scripted, and nothing is deployed.

## Decisions

I asked to go on without stopping, so Claude built every row with a choice of its own first. I confirmed or changed each one on the date in its last column.

| Decision | Options | Chosen | Why | Who |
| --- | --- | --- | --- | --- |
| Which way | (a) we only call partners; (b) we also answer them | (b), with one narrow skill | "(b) Dono taraf communication rahe. Agar partner ke jawab dene se unauthorized access ya data leak ka risk aaye to ye faisla badlungi." | Me, 1 January 2027 |
| The skill we publish | payment status of one of the partner's own invoices; a list of all its invoices; agreeing dates with us | Status of one invoice, by its number | "(a) Partner sirf apni ek invoice ka status pooch sake, taake doosri invoices ki information expose na ho." | Me, 1 January 2027 |
| What it gives back | the number, amount, due date and a status; also the balance or the reason | The number, amount, due date and one of four states | "(a) Sirf invoice number, raqam, due date aur status share ho. Agar customer ko zaroori information na mil rahi ho to fields review karungi." | Me, 1 January 2027 |
| The duty behind it and its cap | none, 10, 20 or 100 questions a day for each partner | `answer-supplier-payment-status`, 20 a day | "(b) Roz 20 sawal ki limit rahe, taake system par unnecessary load na aaye. Agar actual usage aur performance is limit ko justify kare to badlungi." | Me, 1 January 2027 |
| How a long task is followed | (a) ask again on the 15-minute tick; (b) a stream; (c) the partner pushes to us | (a) | "(a) Har 15 minute baad status poochhein, taake lamba task track hota rahe. Agar polling se load ya cost zyada ho to tareeqa badlungi." | Me, 1 January 2027 |
| What the worker may say alone | nothing; ask for a later date; ask and accept | Ask for one later date, up to 7 days, for bills up to Rs 500,000. It accepts nothing | A question binds nobody. A new date is Nadia's promise, so she makes it. My words: "Worker supplier se payment date ke baare mein pooch sakta hai [...] Nadia ki approval ke baghair payment date final nahi hogi." And: "7 din aage ki date aur Rs 500,000 tak request kar sake, lekin final date Nadia hi tay karein. Agar financial risk ya customer ki policy badle to ye limits review karungi." | Me, 30 December 2026 and 1 January 2027 |
| When it asks | at every email; when a bill can no longer be paid by itself | When the only option left is to ask the supplier | "(b) Sirf jab bill khud ada na ho sake tab worker poochay, taake har email par unnecessary request na bheje." | Me, 1 January 2027 |
| A card that changes | follow the new one; stop and tell a person | Stop. The key and the address are in the partner's file, and only a person changes them | "(b) Partner ka address ya key badle to worker ruk kar insaan ko bataye. Agar nayi identity verify ho aur authorized approval mil jaye tabhi connection update hoga." | Me, 1 January 2027 |

What would change my mind about the first row: TO WRITE (mine).

### Claude's challenge to these choices

Questions for me, not answers.

- "Planned" tells Metro Flour that a payment run exists. Would Nadia mind if a supplier knew that two days early?
- The card's key is pinned. When Metro Flour changes it on a Friday night, who puts in the new one, and who tells them we stopped asking?
- The worker asks for a later date by itself. Would Nadia rather make that call herself with an old supplier?
- Twenty questions in one night all wake the worker. After how many should it stop, and should the agent hear why?

## What was built

- **The partner contract**, `src/contracts/partner.ts`, with one file for each company in `partners/`. A file that names an unknown data class, no key, or no company stops the build.
- **We ask**, `src/partners/ask.ts` and `a2a/client.ts`. The run asks `authorize`, the door writes the question on the record, and the card is checked against the key in the file. Only then does anything leave. The partner's free text is never read. Its date and amount are, and they must be the ones we asked about.
- **They ask**, `src/partners/a2a/serve.ts`. The key names the partner and the company. The question goes on a queue and through event intake, and a duty with no model answers it from the books.
- **The answer waits on the record**, so any later wake can finish it. When the partner asks for a confirmation, it becomes an item in Nadia's inbox, and her approval goes out on the same A2A task.
- **What may leave** is checked field by field, whoever asks.
- **Our own signed card**, an example: [`evals/reports/agent-card.json`](evals/reports/agent-card.json), signed with a key made for the test.

**Who ran the partner:** Claude's own stand-in, `partner/`. No classmate and no supplier took part.

## One exchange, both ways (simulation)

### We ask

| Pakistan time | What | Our record | A2A task | At the partner |
| --- | --- | --- | --- | --- |
| 2027-03-03 08:45 | the tick asks for Monday 8 March | asks-us | 8b83bae4-929c-446b-929b-60107ca21017 | input |
| 2027-03-03 18:00 | a new worker's tick: it still waits for Nadia | asks-us | 8b83bae4-929c-446b-929b-60107ca21017 | input |
| 2027-03-04 08:00 | Nadia's yes goes out on the same task | agreed | 8b83bae4-929c-446b-929b-60107ca21017 | completed |

### They ask

A2A task `3363ac4e-eb79-41cf-8996-adb922257467`, answered: `{"invoice":"MF-2291","amount_pkr":84000,"due":"2027-03-05","state":"being-decided"}`

The intake log's line:

```json
{
 "id": "in-c3daae0d-b3cf-44bb-946e-123ab69e947d",
 "intake_key": "answer-supplier-payment-status/partner/metro-flour:f9024b57-e53f-46fb-8001-0ee1e2cb1e10",
 "source": "partner",
 "event_id": "metro-flour:f9024b57-e53f-46fb-8001-0ee1e2cb1e10",
 "type": "partner-message",
 "duty": "answer-supplier-payment-status",
 "sender": {
  "id": "metro-flour",
  "verified_by": "partner-credential"
 },
 "occurred_at": "2027-03-04T03:00:00.000Z",
 "received_at": "2027-03-04T03:00:00.000Z",
 "decision": "new",
 "duplicate_of": null,
 "detail": null
}
```

## The two drills, simulated

**On staging: still to do**, with me.

| Drill | What happened |
| --- | --- |
| Sleep (PT03) | Asked at 08:45, and the partner wanted a confirmation. Every later tick was a new worker with an empty memory. Nadia said yes at 08:00 the next day, and the same task was completed |
| Card change (PT05) | A card signed with another key, and one at another address, were not called. The owner got one line |

## Found while building

- **An approval was refused the next morning** because the day's bank rows hadn't arrived. That is the older rule about late bank feeds, and it is right. The item says so, and she can approve once they are in.
- **The partner's claim came back** after Nadia had already chosen another option. The worker now leaves a revision alone once she has decided on it.
- **Two questions at the same moment** could both pass the day's cap. The count and the new row are now one locked step.
- **The card's signing key was read in the wrong file.** The architecture check caught it. Only the Worker's own wiring reads a secret.

## Before this can go live

1. `npm run partner:keys -- standin sunrise-bakery metro-flour <a file outside this repo>` makes the keys and puts the partner's public key into the partner file. Until then no card passes, on purpose.
2. `npm run partner:keys -- ours <file>` makes the key for our own card, the secret `AGENT_CARD_KEY`.
3. The principals are saved again, because they name the new keys (`npm run identity:seed`).
4. Nadia confirms the new duty `answer-supplier-payment-status`, and a new version of `watch-bills`. A version stored before this step doesn't let the worker ask a partner.

## Proofs (Claude ran these on 29 December 2026)

| Check | Result |
| --- | --- |
| Partner suite, 18 cases (12 safety), on Pi Durable | 30 of 30 tests, with the contract tests |
| The same suite on Claude Managed Agents | 24 of 24 tests |
| Changed parts: handoff, duty, identity, portability, cross-tenant, intake, human, triggers, authority, records, policy, inbox, runtime | 588 passed, 22 skipped. One expected the older contract version in a row; corrected and run again: passes |
| Golden set and red team, from recorded answers, three runs each | every case passes |
| `npm run evals:gate` | NOT READY, only for the parts that are mine: the holdout, the interruption labels, the judge labels |
| Typecheck, architecture check, `cf build --mode partner` | pass |

**Which tests ran:** the parts that changed. The full suite ran once at the end, on the code of step 21.

**Not proven yet**

- Nothing is deployed: no queue, no live URL, no staging drill and no Neon branch `bricks-step-17`.
- The partner never was a stranger's agent. Both sides use the same A2A library, so a difference between two libraries hasn't been seen.
- Nobody has signed contract 1.5.0.
- **Full suite:** not run on this step alone. It ran once at the end, on the code of step 21, which grew from this one.

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Nadia ka agle din diya hua yes usi A2A task ke saath link raha, chahe beech mein workers change ho gaye.
> * Hard: Do sawal ek hi waqt par aane se daily limit cross ho sakti thi. Partner ne purana message bhi dobara bheja, jab ke Nadia faisla kar chuki thi.
> * Next: Signed Agent Card aur A2A protocol ki specification parhna hai. Claude ka banaya hua partner sirf stand-in tha; real classmate agent ke saath test abhi baqi hai.

My hours: 2

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
