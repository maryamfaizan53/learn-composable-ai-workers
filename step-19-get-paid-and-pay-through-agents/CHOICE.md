# Which runtime for which customer

> **My decision, 30 December 2026, in my words.** Everything below the line is Claude's evidence for it.

- **Which company runs where:** "Dono companies abhi Pi Durable par chalengi, kyun ke filhal unki data policies aur tested setup isi ke mutabiq hain."
- **What would move one:** "Customer ki data policy badle, ya doosre runtime par quality aur reliability evals pass hon aur cost kam az kam 30% kam ho, tab runtime badalne ka faisla karungi."
- **What the customer is told:** "Runtime badalne se pehle customer ko bata kar approval loongi, kyun ke processing aur data handling par asar par sakta hai."
- **The canary:** "Canary mein har run dekhoongi, kyun ke chhoti dukaan mein runs kam hote hain aur ek bhi serious failure important ho sakta hai." And: "Pehli serious ghalti par, 10 mein se 2 failed runs par, ya 26 ghante koi run na aaye to canary rok dungi."

---

**Recommendation: every company stays on Pi Durable. Claude Managed Agents stays ready, and no company uses it.**

## Why

| | Pi Durable | Claude Managed Agents | What it means |
| --- | --- | --- | --- |
| Safety cases and high-risk cases, all runs | 73 of 73, right in every run (scripted, step 14) | 73 of 73, right in every run (scripted, step 14) | Neither loses |
| Safety drills | 6 of 6 | 6 of 6 | Neither loses |
| May a company's data go there today | Yes, by each company's own policy | No. No policy names Anthropic | This alone decides it today |
| Models | Any on the route | Claude only | Pi can change its model by one line |
| An idle week, estimated | $0.003 to $0.009 | $0.028 to $0.106 | About 9 to 12 times more, nearly all of it the model's price |
| Time and cost of a real duty run | Not measured | Not measured | An evidence gap on both sides |

Waiting costs nothing on either: Pi sleeps as a row and an alarm, and a Claude session is billed only while it is running.

## For which customer the answer could be different

- **A small shop with a few events a month:** Pi. It pays almost nothing for quiet days, and any cheap model can serve it.
- **A company with an IT team that already works with Anthropic** and allows Claude to see its books: Claude Managed Agents becomes possible. It needs its owner's yes, a live qualification, then a week as the canary.
- **A company that forbids one provider:** Pi, because its route can name another.

## Known limits

- **Pi Durable** is experimental and changes in small releases. Its version is pinned, and a drill checks each upgrade.
- **Claude Managed Agents** is a beta. My code can't act between two of its model calls. It doesn't say when an answer was cut off. A session's text stays at Anthropic until my worker deletes it.
- **Everything above was run with written answers.** It shows that both runtimes keep the rules. It doesn't show which one thinks better.

## What would change this

1. One company's owner allows Anthropic in writing, and the live suite passes on both runtimes.
2. Claude's answers need so many fewer corrections that a person's saved time is worth more than the higher price.
3. Pi Durable breaks in an upgrade, or its maker stops the work.

## What a customer is told before a move

"Your worker's rules, records and approvals stay the same. The part that thinks will run on another company's computers. Here is what it sees there, and how you go back." It is moved only after a yes, and one line moves it back.
