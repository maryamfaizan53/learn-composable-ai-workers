# Runbook: running the worker without Ledger Desk

For the client's operator. You don't need to know how the worker was built. Your worker's address is on your handover sheet; here it is written `https://<your worker>`.

**When in doubt, stop it.** Stopping loses nothing: what arrives is kept in a list. Then read on.

| You see | Go to |
| --- | --- |
| It did something it shouldn't, or you aren't sure | [Stop the worker](#stop-the-worker) |
| It is stopped and should work again | [Start it again](#start-it-again) |
| Something was wrong since the last release | [Roll it back](#roll-it-back) |
| You want to know why it did or didn't do something | [Find out why](#find-out-why) |
| Another company's data on your screen, or a key in a chat | [A suspected leak](#a-suspected-leak) |
| It is silent and you expected a message | [It says nothing](#it-says-nothing) |
| Someone asks for the company's data to be deleted | [Delete a company](#delete-a-company) |

## Stop the worker

The owner or the accountant can do this, at any hour. No passkey is asked.

1. Open `https://<your worker>/stop` and sign in.
2. Find the worker's name. "The bookkeeping worker" and "the close worker" are separate: stop both if you aren't sure which one it is.
3. Write a few words under **Why**, and press **Stop**.
4. The page now says **stopped**, with your name and the time. Write the time down.

From that moment nothing new starts. A run on its way ends before its next action that matters. A payment or an email that had already left can't be called back: look for it under [Find out why](#find-out-why).

**If the page doesn't open:** someone with the database key runs this in the worker's folder. It can only stop, never start.

```
npm run worker:stop -- --company <company id> --by "<your name>" --reason "<why>"
```

**If that fails too:** the worker stops itself when it can't read its switch. Call Ledger Desk.

## Start it again

Only the owner can do this. Before you press it: is the cause known, and is it fixed?

1. Open `/stop`, write under **How was the cause solved** what was wrong and what fixed it, and press **Start it again**. Left empty, it stays stopped.
2. The page lists what arrived while it was stopped. **None of it was done, and none of it will run by itself.**
3. For each line press **Do it now** or **Leave it out**. Start with bills and suppliers' mails. An old morning brief can be left out.
4. What you let through is taken up within 15 minutes.
5. Anything you approved before the stop is asked again. Read it as if it were new.

Lines that you leave alone stay in the list. An accountant sees how many there are, and not what they say.

## Roll it back

For someone who may deploy. **Stop the worker first.**

1. `npx wrangler versions list --name <worker>` shows the last versions with their dates.
2. `npx wrangler rollback <version id> --name <worker>` puts one back.
3. Open `/stop`. It must still say **stopped**: the switch is in the database, so a rollback doesn't move it.
4. The database isn't rolled back. If the version you want is older than the last migration, don't go on. Call Ledger Desk.
5. Follow [Start it again](#start-it-again).

## Find out why

1. Open the task, the message or the refusal, and note its case. It looks like `sunrise-bakery/metro-flour-terms`.
2. As the owner, open `https://<your worker>/traces?case=<case>`. An event works the same way: `/traces?event=<event id>`.
3. Read it from the top: what woke the worker, what it read, what the model was asked, and what each check said.
4. Look for these words:

| It says | It means |
| --- | --- |
| `stop-switch` | It was stopped |
| `payroll-first` | The payment would leave too little for salaries |
| `rung` | It may not yet do this by itself |
| `needs_review` | The model's answer didn't hold, so a person looks |
| `OUTCOME_UNKNOWN` | An action was tried and no answer came. **Check with the bank or the supplier before you try again** |

A trace is kept for seven days. The tasks, approvals and actions stay.

## A suspected leak

1. [Stop the worker](#stop-the-worker).
2. Take a picture of what you see. Don't forward it in a chat.
3. If a key was seen, whoever owns that account makes a new one now. Don't wait for us.
4. Call Ledger Desk. You are told what we know within 24 hours.
5. The worker starts again only after a test that shows the leak fails, and then passes.

## It says nothing

Silence is often right: on a quiet day it sends only the morning brief.

1. Open `/stop`. Is it stopped?
2. Did the 07:30 brief come? If not, wait 15 minutes. A missed brief is made up on the next wake.
3. Look in the inbox. A message may have waited for the end of your quiet hours, or passed your limit of messages for one day.
4. Still nothing: open `/traces` for today. If it is empty since the morning, call Ledger Desk.

## Delete a company

1. Check that the one who asks is the owner, by a call to a number you already have.
2. [Stop the worker](#stop-the-worker), and give the owner their files first ([how](HANDOVER.md#how-the-client-leaves)).
3. Someone with the database key runs `npm run delete-company` and types the company's ID twice. **This can't be undone.**
4. It prints every store with the rows before and after. Anything marked "deleted" that isn't 0 is a fault: call Ledger Desk.
5. Finish by hand what the script lists as out of its reach.
6. Send the owner the list, and the date. [This is what it looks like](drills/deletion.md).

## Whom to call

| | |
| --- | --- |
| Ledger Desk, on a working day from 09:00 to 18:00 in Karachi | An answer within 4 hours |
| Ledger Desk, at any other time | An answer by 10:00 the next morning |
| The database or the hosting is down | Their status pages: [Neon](https://neonstatus.com) and [Cloudflare](https://www.cloudflarestatus.com) |

## Has this page been tested?

**Not yet by a person.** Two incidents were played by a script on our own machine: [an incident at 02:00](drills/incident.md) and [a deletion](drills/deletion.md). The test by somebody who didn't build the worker is still to come, and this page changes wherever they get stuck.
