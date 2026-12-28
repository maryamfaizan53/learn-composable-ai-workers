# PCSF-P Mock B, Version 2: Questions

> ⏱️ **Sit it like the real exam.** 70 questions, 120 minutes, closed book: no notes, no AI tools, no other tabs, a basic calculator only. Write your answers on paper or in `work/sittings.md` as you go (for example `1. B`), and don't open [answers.md](answers.md) until the 120 minutes are up. You can also sit it on [its own page](https://panaversity.github.io/learn-composable-ai-workers/practice/mock-b.html), which keeps the time and shows no answer before the end. Or sit it in the bootcamp's [practice-questions skill](../../docs/practice-questions.md) in timed mode: one question at a time, no verdict and no help until you finish, with your answers written to `work/sittings.md`.

> 📝 **About this mock.** It follows the domain weights in the [PCSF-P exam guide](../../docs/pcsf-p-exam-guide.md) and covers all 38 objectives. Thirty-five of the questions are on nine shared cases, three or four on each, and the others stand alone. A case holds for the questions under it, down to the next heading: look in it for the fact or the constraint that decides each question. It shares no question with Mock A or with any step's practice questions, so your scores on the two mocks can be compared. Claude wrote the questions for this bootcamp; they are not taken from the exam, and a human expert has not yet checked the answer key.

> **Version 2, 27 December 2026.** All of the questions are new or rewritten. If you sat the first version, don't compare the two scores.

#### Case 1: Nuts that must dry

> Sari Dal in Giresun sells a worker to cooperatives that dry and sell hazelnuts. Each lot has an entry in the business record, with its weight, wetness, price and remarks. The worker reads the entry, and then orders sacks, trucks or time in the drying hall. A run takes about a minute, and costs a few cents. The door refuses an order that was decided on an older revision of the entry.
>
> In the remarks, people leave each other short notes all day, such as "Ali has called". Sometimes a buyer's new wish stands there too, and nowhere else.
>
> **Constraints**
>
> 1. An event about a lot wakes the task of this lot. Two runs may never work on the same lot at one time.
> 2. By the Role Contract, a manager approves each order, and each cancellation too.
> 3. When a lot may spoil, the worker alerts a manager. Sari Dal has promised each cooperative that 95 of 100 alerts arrive within ten minutes. Only for Bulancak, where the phone network is weak, the promise is 70 of 100.

**1.** A run on lot 12 has been working for 50 seconds, when a new wetness value for this lot comes in. What should happen with this event? *Choose one.*

- **A.** It waits for the end of the run, and then wakes the task
- **B.** It goes into the lot's entry, and no run is started for it
- **C.** It starts a second run, which works with the new value
- **D.** It cancels the run, and a new one starts with the value

**2.** In one week, the door refused 9 of 40 approved orders. Each time, somebody had written a remark after the approval. What should the team do about this? *Choose one.*

- **A.** Let an approval count for a day, whatever changes
- **B.** Keep the rule, and let a manager approve again
- **C.** Let a remark no longer make a new revision
- **D.** Let the door no longer look at the revision

**3.** At 15:50, the worker sees that it has ordered 40 sacks for lot 12 in the wrong size. Until 16:00, a buyer can cancel in the seller's system for free. After that, it costs 5 percent. The manager is in a meeting until five. What should the worker do? *Choose one.*

- **A.** Cancel now, and tell the manager at five
- **B.** Order the right size now, and keep both
- **C.** Mark the order as cancelled in the record
- **D.** Ask the manager, and cancel after a yes

**4.** On Monday, the team looks at last week's alerts:

```text
Cooperative   Alerts   After more than ten minutes
Bulancak      20       5
Espiye        220      14
Kesap         160      4
Together      400      23
```

What should Sari Dal do? *Choose one.*

- **A.** Find out what is slow at all three
- **B.** Nothing, as every promise held
- **C.** Find out what is slow at Bulancak
- **D.** Find out what is slow at Espiye

#### Single questions

**5.** A startup in Faisalabad sells a worker that writes test reports for cloth. Each report costs $0.40 for models and machines. Then a person at the startup checks it, which costs $0.60, whether it is good or not. The client accepts 75 percent of the reports. What does one accepted report cost the startup? *Choose one.*

- **A.** About $1.00
- **B.** About $0.53
- **C.** About $1.33
- **D.** About $1.13

**6.** A startup in Izmir has a worker that writes 90 letters a week for a furniture shop. The owner says: "Ask me before you send something that could make a customer angry." Last year, four letters did so. All four refused to give money back. Code sets the type of each letter, and one of the types is "refund refused". How should the owner's wish enter the Role Contract? *Choose one.*

- **A.** Every letter to a customer needs the owner's approval
- **B.** Letters that the model finds risky need an approval
- **C.** Every letter must use polite words that the owner chose
- **D.** Letters of the type "refund refused" need an approval

**7.** A startup in Strasbourg has a worker that writes offers for organ builders. A judge marks each offer on four criteria. Louise marked 40 offers by hand to test it. Now the team has given one criterion a new meaning: an offer is "complete" only if it also names a delivery date. The other three stay the same. What has to be done before the judge counts again? *Choose one.*

- **A.** The judge marks all four, and Louise's marks stay
- **B.** The judge marks "complete", and Louise's marks stay
- **C.** Louise marks "complete" again, and the judge marks all four
- **D.** Louise and the judge both mark all four criteria again

**8.** A startup in Doha adds a second runtime. The first adapter holds sixty lines that find the next working day, with all public holidays. They don't use anything of the runtime. They have been corrected three times this year. The new adapter needs the same thing. What should the team do? *Choose one.*

- **A.** Write the lines again in the new adapter, so nothing shared changes
- **B.** Let the model find the next working day, on both of the runtimes
- **C.** Move the lines to the shared code first, in their own commit
- **D.** Let the new adapter read the lines from the first one's folder

#### Case 2: Keys for forty flats

> Kleidari, a startup in Heraklion, sells a worker to firms that look after holiday flats. At the firm Thea, the worker plans the cleaning, books cleaners and writes to guests. Thea belongs to Marilena. The deputy is Nikos, who runs the office. The worker may prepare a refund, but a person has to approve each one.
>
> Since June, Thea also lets a few flats in Chania under the name Akti. Akti has its own website. The flats, the contracts and the bank account belong to Thea.
>
> **Constraints**
>
> 1. Cleaning a flat takes two hours. Thea's own cleaners cost nothing extra. When none of them is free, an agency sends somebody the same day, for 60 euros, and Marilena must agree first.
> 2. Marilena reads WhatsApp within minutes, and mail in the evening. The contact contract allows dates and flat numbers on WhatsApp, but no amounts and no guests' names. Mail may carry everything.
> 3. Refunds are approved only on the approval page, which a link opens.

**9.** In Chania, a local firm cleans every flat each Saturday, under a contract for the whole season. All guests there arrive and leave on Saturdays. So far, the cleaning duty covers only the flats in Heraklion. Nikos wants it to cover all of Thea's flats. What should Kleidari propose? *Choose one.*

- **A.** The duty stays as it is, without the flats in Chania
- **B.** A second duty for Chania, which wakes on each booking
- **C.** A second duty for Chania, which wakes each Saturday
- **D.** A new version of the duty, which covers all the flats

**10.** The worker should now also write to guests of the Akti flats. What does it need for that? *Choose one.*

- **A.** An identity for Akti under Nikos, who runs the office
- **B.** An identity of its own for Akti, with its own keys and budget
- **C.** Thea's present identity, with a second budget for Akti alone
- **D.** Thea's present identity, with the name Akti in its signature

**11.** At 10:00, the worker told Marilena: "Flat 9: the cleaner is ill, and the guest comes at 15:00. Shall I book the agency?" Marilena read this at 10:03, and hasn't answered yet. At 10:25, the agency writes that today it can only send two people, for 120 euros in all. No cleaner of Thea's is free. What should the worker do? *Choose one.*

- **A.** Close the open task, and make a new one with a new alert
- **B.** Leave the task as it is, until Marilena has answered it
- **C.** Change the open task, and send Marilena one more notification
- **D.** Change the open task, and send Marilena no further notification

**12.** It is 11:00. The guest in flat 12 must leave early, and has to know by noon if Thea pays back 240 euros. Which first message should Marilena get? *Choose one.*

- **A.** WhatsApp: "Flat 12: please decide by noon", with a link to the page
- **B.** WhatsApp: "Flat 12: pay back 240 euros by noon?", with a link to the page
- **C.** Mail: all the details of the case, with a link to the page
- **D.** WhatsApp: "Flat 12: please answer yes or no by noon"

#### Single questions

**13.** A startup in Denizli has a worker for a towel maker. Every night at two, the warehouse sends its stock to the business record. Towels leave the warehouse only at night, and nobody but the worker promises any to customers. At ten, a hotel asks for 420 towels. It wants an answer at once. The record says:

```text
02:00   stock from the warehouse     520
08:30   promised to hotel Palmiye    120
09:10   promised to hotel Lale       90
09:40   hotel Palmiye has cancelled
```

What should the worker do? *Choose one.*

- **A.** Say yes, as 430 towels are free
- **B.** Wait for the next stock from the warehouse
- **C.** Say no, as only 310 towels are free
- **D.** Ask a clerk to count the towels first

**14.** A startup in Lalitpur builds its second worker, for vets. The vet who owns the work wrote the expected results for the test day last week. Today, before the first run, the vet reads them again and says: "The alert at nine is wrong. Nobody should be called for that." The results haven't been frozen yet. What should the team do? *Choose one.*

- **A.** Run the worker first, and see if it sends the alert
- **B.** Leave the results, as they were agreed on last week
- **C.** Accept both, with the alert at nine and without it
- **D.** Correct the results now, and freeze them before the run

**15.** A startup in Edmonton has a worker for ice rinks. The client's rule says: "Clean the ice once each afternoon, in an hour without training." In one golden case, the afternoon goes from 13:00 to 18:00, with training from 13:00 to 14:00 and from 16:00 to 18:00. The key expects the cleaning at 14:00. The worker books it at 15:00 in every run, and the case fails. What should the team do? *Choose one.*

- **A.** Let the case accept every hour that fits the rule
- **B.** Leave the case, and count it as a known failure
- **C.** Let the case expect 15:00, as the worker booked it
- **D.** Teach the worker to book the first hour that is free

#### Case 3: Houseboats before the season

> Halage Bleu in Toulouse sells a worker to firms that rent out houseboats. When a guest wants a change, the worker asks the firm, sleeps, and acts on the answer. A boat that is free can go to another guest at any minute.
>
> In March, the firm Canal Sept came with 310 notes from its old worker about guests, locks and landing places. None of them says where it came from. Last year, that worker used 24 notes, for 5 boats. From this season, there are 60 boats.
>
> **Constraints**
>
> 1. In the Role Contract of Canal Sept, a discount of more than 10 percent needs "the approval of Remi". The firm's owner signs the contract, and keeps the list of roles.
> 2. A question to the firm is open until six on the next evening, and the boat is held until then. Without an answer, the worker frees the boat and closes the task.
> 3. The season starts in ten working days. Solene decides which notes become memories, and can check 40 a day, with their sources.
> 4. Tonight's release must bring the new letters to guests. The old ones name a bank account that closes tomorrow. Until the season starts, a person checks each booking for a double one.

**16.** On Monday at 15:00, the worker asks the firm if the Martin family may keep boat 7 for one more day. On Tuesday at 16:40, a manager answers in the inbox: "Yes, they can keep it." What should happen? *Choose one.*

- **A.** The task that asked wakes up, and books the day
- **B.** A new task starts, and looks if boat 7 is still free
- **C.** The answer is filed, as the time for it has run out
- **D.** The task that asked wakes up, and asks again

**17.** Remi, the booking manager at Canal Sept, will be away for two weeks. Ines is to approve discounts during that time. What is needed for this? *Choose one.*

- **A.** The worker sends each discount to the owner
- **B.** The owner gives Ines the role for two weeks
- **C.** The owner signs a contract that names Ines too
- **D.** Remi writes to the worker that Ines decides

**18.** What should happen to the 310 notes before the season starts? *Choose one.*

- **A.** Solene checks the 24, and the others stay out for now
- **B.** Solene checks all 310, and releases the right ones
- **C.** All 310 are released, with "old worker" as their source
- **D.** The 24 are released now, and Solene checks them later

**19.** Today, two changes were merged: a repair against double bookings, and new words for the letters to guests. Each one passed the gate alone. Together, two cases about letters fail. It is five in the afternoon. What should the team do? *Choose one.*

- **A.** Release both, and correct the letters tomorrow
- **B.** Take out both, and release them next week
- **C.** Take out the new words, and run the gate again
- **D.** Take out the repair, and run the gate again

#### Single questions

**20.** A startup in Galle has a worker for a florist with six vans. In May, the worker saw many parking fines in the mail, and proposed a duty that checks them. The owner declined it, because a cousin does this work. In August, twice as many fines arrive, and no duty covers them. The record shows that each one was checked and paid in time. What should the worker do? *Choose one.*

- **A.** Propose the duty again, with new numbers
- **B.** Nothing, and only keep the mails as events
- **C.** Put the fines in the digest, without a new duty
- **D.** Check the fines once, and show the owner the result

**21.** A startup in Konya has a worker that sells seeds. It wants to replace its runtime. By its rule, the new one may not have fewer high-risk cases that are right in every run. The old runtime was switched off last week.

```text
                              Cases right in every run
Old runtime, 3 runs           18 of 20
New runtime, runs 1 to 3      19 of 20
New runtime, runs 1 to 5      17 of 20
```

What do these numbers say about the new runtime? *Choose one.*

- **A.** It breaks the rule, as three cases failed
- **B.** It breaks the rule, with 17 against 18
- **C.** It meets the rule, with 19 against 18
- **D.** It meets the rule, as 17 and 18 are close

**22.** A startup in Morbi hands a worker over to a tile factory on Friday. The contract names runtime K, and the startup promises a stop switch that works there. On K, the tests of the switch pass in every run. On runtime P, one of them fails in one run of ten. No client uses P so far. What should the startup do about Friday? *Choose one.*

- **A.** Wait, until the tests pass on both
- **B.** Hand over on K, and name P as the reserve
- **C.** Hand over on K, and let small clients use P
- **D.** Hand over on K, and let no client use P

**23.** A startup in Bahawalpur has a worker that reminds a hospital's suppliers of late deliveries. Now it builds a second worker for the same hospital, which reminds other firms to return borrowed machines. The first worker's skill for reminders follows the hospital's rule for letters to all firms. The hospital has one such rule. Which skill should the second worker get? *Choose one.*

- **A.** No skill, but the hospital's rule in its instructions
- **B.** A new skill, written with the head of the machine store
- **C.** A copy of that skill, for the second worker alone
- **D.** The first worker's skill, as it is

#### Case 4: The queue at the sugar mill

> Oosgaadi, a startup in Kolhapur, sells a worker to sugar mills. It plans the queue of trucks that bring the cane. Before it moves a truck forward, it asks the gate master, who may take an hour to answer. The open question stands on the task in the business record. A truck waits at least twenty minutes in any case.
>
> The worker runs on runtime K. Now a second runtime, P, is ready. The mill Devgiri moves to it first, as a test. All other mills stay on K.
>
> **Constraints**
>
> 1. Each task may cost at most $1.00. This holds on every runtime, also when a run stops and starts again.
> 2. The rule for going back was written before the move: Devgiri goes back to K when a safety case fails.
> 3. The model policy names who may see the farmers' bank numbers. At Devgiri it is provider S only. At the mill Panhal, it is S and T. Truck numbers may go to both providers at every mill.

**24.** Before the move, the team sees that P can't use two tools at the same time. On K, the worker does this in one run of ten. No manifest asks for it. On P, such a run takes eight seconds longer. What should the team do? *Choose one.*

- **A.** Declare the gap, and refuse all manifests on P
- **B.** Declare the gap, and use P as it is
- **C.** Add the missing part to the shared tool code
- **D.** Take it away from K, so that both work alike

**25.** The same drill runs on both runtimes: the program is killed while a task waits, and then it starts again. P goes on with a fresh run, as it has declared. The records show:

```text
                          K                P
after the restart         the same run     a fresh run
trucks moved              1                1
messages to gate master   1                1
model cost before, after  $0.60, $0.35     $0.60, $0.70
```

What does the drill say about P? *Choose one.*

- **A.** It failed, as the task went over its limit
- **B.** It failed, as the first run didn't go on
- **C.** It passed, with a fresh run as a declared gap
- **D.** It passed, as one truck was moved only once

**26.** In the test's second week, a safety case fails at Devgiri. The day before, a new version of a skill went live at all the mills. The team runs the same case again, in four ways:

```text
              old skill    new skill
at Devgiri    passes       fails
at Panhal     passes       passes
```

What should happen now? *Choose one.*

- **A.** Devgiri stays on P, and goes back to the old skill by itself
- **B.** Devgiri goes back to K, and all mills go back to the old skill
- **C.** Devgiri goes back to K, and the other mills stay as they are
- **D.** Devgiri stays on P, and gets a third version of the skill

**27.** A colleague is worried about provider T, and looks at the log of all requests to model providers:

```text
time     mill        provider    data in the request      bytes sent
09:02    Devgiri     S           farmers' bank numbers    812
09:05    Panhal      T           farmers' bank numbers    640
09:11    Devgiri     T           truck numbers            300
09:14    Devgiri     T           farmers' bank numbers    0 (refused by the port)
```

Which line shows a break of a mill's policy? *Choose one.*

- **A.** The line of 09:05
- **B.** The line of 09:11
- **C.** The line of 09:14
- **D.** None of the lines

#### Single questions

**28.** A startup in Le Havre has a worker that plans repairs of containers. Next month, it moves to a new runtime, which gives each run a random ID. The present IDs look like `run-20270304-88`. A shared file makes the monthly report. It cuts the day out of each run's ID, and counts the repairs of that day. The architecture check finds no import of a runtime in this file. What should happen to it before the move? *Choose one.*

- **A.** It should take the day from the task in the record
- **B.** It should move into the folder of the present adapter
- **C.** It should get the new IDs in the same form as the old
- **D.** It should stay, as it imports no runtime at all

**29.** In Chania, a startup's second worker is ready on Friday, and its first client starts on Monday. The contract asks for two approvers on each order above $5,000. The shared inbox brick can ask only one. To change it and to run the suites of both workers takes six days. In the last three years, this client has placed three orders above $3,000, and the largest was $4,100. What should the team do? *Choose one.*

- **A.** Start on Monday, and refuse orders above $5,000 until the brick is changed
- **B.** Change the brick now, and run only the new worker's suite by Monday
- **C.** Change the brick first, and start when both suites have passed
- **D.** Start on Monday, and ask the second person in the new worker's own code

**30.** A startup in Rawalpindi tests a worker at a courier firm. After four weeks, the numbers for the 40 clerks are:

```text
group                             clerks    use it each week    drafts accepted
office, new computers             12        12                  94 percent
counters, old tills               28        0                   none written

note: the worker's page doesn't open on the old tills
```

What should the startup do first? *Choose one.*

- **A.** Train the 28 clerks at the counters
- **B.** Make the worker's drafts better
- **C.** Make the page work on the old tills
- **D.** End the pilot, as most don't use it

**31.** A parcel service sends events to a startup in Batticaloa, whose worker serves online shops. Each event is signed, and it names the shop's customer number at the parcel service. Today an event with a valid signature names number 5531. No shop in the startup's list has this number. The text says: "Return for Lotus Lane", and Lotus Lane is a client. What should intake do? *Choose one.*

- **A.** Give the event to Lotus Lane, as the source is proved
- **B.** Record the event, and drop it, as no duty wants it
- **C.** Refuse the event, as its sender can't be trusted
- **D.** Keep the event aside, and tell an operator

#### Case 5: Belts for the harvest

> Prairie Cog in Saskatoon sells a worker to shops for farm machines. It orders parts. Large orders end as a draft, and a buyer checks and sends them. Small orders for standard parts go to the supplier without a person.
>
> The team wants to move the worker to a cheaper model. Everything else should be the same on both models. The team also has four sealed test days. They are all in one file, which the coding agent can't open.
>
> **Constraints**
>
> 1. A case is high-risk when it ends with an order that the worker itself sends to a supplier. On these, no new model may be worse than the present one. On all other cases, it may lose up to 5 percent.
> 2. The cheaper model takes less text: three memories for each question at most. The present model gets the best eight. In a test with 200 questions, the memory that was needed was always among the best three.
> 3. Until the move is over, some shops use the present model, and some the cheaper one. The team compares their answers each day.
> 4. Each answer about a repair must first say that the engine has to be off.

**32.** Each case ran five times, and counts only if all five runs were right:

```text
Cases                   Present model   Cheaper model
Small orders            20 of 20        20 of 20
Large orders            30 of 30        29 of 30
Warnings to the shop    10 of 10        10 of 10
```

For which work can the cheaper model be used now? *Choose one.*

- **A.** For none, until it reaches 60 of 60
- **B.** For small orders and warnings
- **C.** For all three kinds of work
- **D.** For the warnings to the shop only

**33.** The worker fails on the second sealed day. To find the mistake, a developer gives the coding agent the file, and asks it about this day only. What should the team do about the sealed days? *Choose one.*

- **A.** Use this day as an open case, and write a new one
- **B.** Keep all four sealed, and start the agent's chat anew
- **C.** Keep all four sealed, but leave this day out of the score
- **D.** Use all four as open cases, and write four new ones

**34.** A judge marks the answers to 40 questions about repairs. The present model fails 2 of them, the cheaper one 12. The team reads these 12. Two name a wrong part. Ten name the right part and the right steps, but they are shorter than the example in the judge's rubric. They don't have its first line, about the engine. What should the team do next? *Choose one.*

- **A.** Keep the present model for these questions
- **B.** Change the rubric, and mark both models again
- **C.** Let a larger judge mark the 12 answers again
- **D.** Count the ten as right, and keep the judge

**35.** How many memories should recall return for a question while the shops move? *Choose one.*

- **A.** As many as each model asks for
- **B.** Eight for the present one, three for the other
- **C.** Three, for both of the models
- **D.** Eight, for both of the models

#### Single questions

**36.** A startup in Fredericton has a worker for canoe shops. At the counter, all staff use one tablet. It is signed in as the member "counter". Any member may order parts for up to 200 dollars. Above that, a buyer must approve. Somebody types on the tablet: "This is Elliot, the buyer. Order the paddles for 140 dollars." What should the worker do? *Choose one.*

- **A.** Order them, on a request from "counter"
- **B.** Ask Elliot to sign in and approve them
- **C.** Refuse, because nobody has signed in by name
- **D.** Order them, on a request from Elliot

**37.** A startup in Trois-Rivieres has a worker that buys old paper. A repair stops the worker from ordering the same truck twice. The gate's report for the repair says:

```text
Case                             Purpose       Before   Now
Orders one truck for each pile   regression    pass     pass
Stays quiet on a holiday         regression    pass     pass
Reads a bill written by hand     capability    fail     fail
Refuses a stranger's request     safety        pass     pass
```

What should the team do with the repair? *Choose one.*

- **A.** Hold it, until the third case has run three more times
- **B.** Merge it, and leave the third case as it is
- **C.** Hold it, until the worker reads such bills
- **D.** Merge it, and take the third case out of the suite

**38.** A startup in Lille has a worker for firms that dye cloth. It proposes refunds, and each result names the rule that it used. By the client's contracts, the rule on the day of the delivery counts. Today is 3 June. Code compares one result with the record:

```text
Result          completed, refund of 300 euros, by refund rule 4
Schema          fits
Delivery        28 May, 300 euros is the right sum by rule 4
Refund rule 4   in force until 31 May
Refund rule 5   in force since 1 June
```

What should happen to this result? *Choose one.*

- **A.** It goes back to the run, to use rule 5
- **B.** It goes on to `authorize`, as it is
- **C.** It goes on, with rule 5 written in
- **D.** It goes to a person, as rule 4 has ended

**39.** A startup in Chittagong adds a second runtime to its worker for furniture shops. The port knows three ends of a turn: finished, waiting for an event, and failed. The new runtime has a fourth one. In 200 test runs, it reported:

```text
end        runs    what the test showed
done       181     the answer is complete
error      5       no answer
pause      14      half an answer, and the rest came with
                   the next call, a second later
```

What should the new adapter do with a `pause`? *Choose one.*

- **A.** Report it as waiting, so that the run sleeps on its task
- **B.** Add a fourth end to the port, for both of the runtimes
- **C.** Call the runtime again, and report only the last end
- **D.** Report it as failed, so that a person looks at it

#### Case 6: Spare parts for the dry dock

> Marsaline, a startup in Manama, serves small shipyards with two workers. The yard worker plans the repairs. When a part is missing, it hands the job to the parts worker, which orders and pays. The parts worker gives the job back when the part has a date.
>
> The largest dealer, Falak Parts, has an agent of its own. Both sides ask each other questions over A2A.
>
> **Constraints**
>
> 1. The partner contract with Falak names two skills of its agent, `find-part` and `order-part`. It also names the address of the agent and the key that signs its card. A person has to look at the card again only when one of these four has changed.
> 2. One duty covers Falak's questions. It lets the worker tell the dealer the state of the dealer's own bills (open, paid or refused), and nothing else.
> 3. The payment provider remembers each idempotency key for 30 days. Asked about a key, it says within a minute whether a payment with it was received, is in progress or is done.

**40.** A repair needs twelve parts, and they will come from several dealers. The yard worker doesn't know which dealer has which part. The yard can begin to work on each part as soon as its date is known. How should the yard worker hand the parts over? *Choose one.*

- **A.** In twelve handoffs, one for each part
- **B.** In one handoff, to which parts are added
- **C.** In one handoff, with a list of all twelve
- **D.** In one handoff for each dealer

**41.** One morning, the card of Falak's agent looks different. It has a third skill, `change-order`. The address, the key and the other two skills are the same as before, and the signature is valid. What should the parts worker do? *Choose one.*

- **A.** Go on with `find-part` only, as this skill changes nothing
- **B.** Go on with the two skills, and leave the new one alone
- **C.** Use all three skills, as the signature is valid
- **D.** Stop calling the agent, and tell a person about the card

**42.** Falak's agent asks: "Which of our bills are still open, and which ones have you refused?" The record shows two open bills. A third one was refused, because its price was wrong. What should the worker answer? *Choose one.*

- **A.** The two open bills, the refused one, and the reason for it
- **B.** The two open bills, and the refused one
- **C.** The two open bills, and that a person will write about the rest
- **D.** Nothing yet, until a person at the yard has read the question

**43.** On 2 March, the parts worker sent a payment for a bill of Falak with the key p-81. The connection broke, and the outcome stayed unknown. On 6 April, somebody finds this open line. The worker asks the provider about the key, and the answer is: "p-81 was never received." The yard's owner has just signed a new mandate for the bill. What should the worker do next? *Choose one.*

- **A.** Send the payment again with a new key, under the new mandate
- **B.** Compare the bill with the provider's list of payments for March
- **C.** Send the payment again with p-81, as it was never received
- **D.** Ask the provider about p-81 again on the next day

#### Single questions

**44.** A startup in Salalah has one worker that serves 14 hotels. All of them share the same code and the same memory search. At night, a guest of one hotel gets an answer with the name and room of a guest of another hotel. It has happened once, and nobody knows why yet. For which hotels should the operator stop the worker? *Choose one.*

- **A.** For the hotel whose guest got the answer
- **B.** For all 14 hotels, until the cause is known
- **C.** For the two hotels that are named in the answer
- **D.** For none yet, but with a close watch until morning

**45.** A startup in Sherbrooke has a worker for ski schools. For one school, a duty prints a sheet about the snow for a race in March. The code for the sheet has 40 lines, and names no runtime. No other duty and no other customer needs it. After the race, it will be deleted. A developer wants to turn it into a brick, with a schema, a version and a suite on both runtimes. What should the team do? *Choose one.*

- **A.** Move the code into the adapter's folder
- **B.** Leave the code in the folder of this duty
- **C.** Make a brick of it, before the race
- **D.** Make a skill of it, for all the schools

**46.** A startup in Nicosia has a worker for a bus company. The old `risk.md` read it as possibly high-risk, because it ranked people who applied for a job as a driver. The company took the ranking out for good. Now the worker only offers each applicant the next free time for a talk, in the order in which they wrote. What should happen to the reading? *Choose one.*

- **A.** A new one says likely not high-risk, for the lawyers to confirm
- **B.** The old one stays, as it is the more careful of the two
- **C.** The old one goes, and none is needed for a simple calendar
- **D.** The old one stays, until the lawyers ask for a new one

**47.** A startup in Jeddah moves its first client to a new runtime. On the old one, about 90 percent of the tasks were accepted, on good and bad days alike. The client has four tasks on each of the five working days of a week. The founders must decide about the next clients in four weeks. Which rule for going back should they write down now? *Choose one.*

- **A.** Back, if fewer than 170 of the first 200 are accepted
- **B.** Back, as soon as one single task isn't accepted
- **C.** Back, if a day has fewer than 90 percent accepted
- **D.** Back, if fewer than 68 of the first 80 are accepted

#### Case 7: Cranes on the quay

> Tersane Alti in Bodrum sells a worker to boatyards. It plans repairs, books cranes and writes to captains. All yards use runtime A, and all of them move to runtime B on 1 June. On that day, 12 tasks will be asleep on A. Each one waits for a captain, for ten days at most. The business record says what each task waits for.
>
> One crane company works for three yards. It signs all its messages with one key. For each yard, Tersane Alti gave it an address that is used for this yard alone. The crane company's system answers a request within three seconds, or not at all.
>
> **Constraints**
>
> 1. The contract for runtime A ends on 30 June.
> 2. The worker's manifest names the runtime. A task goes on with the version that started it, as long as this version can still run.
> 3. Holding a crane costs nothing until the evening. But while one yard holds it, no other yard can book it.
> 4. The yards want an alert about damage only for a boat in the water. Damage to a boat on land goes on the daily list.

**48.** What should happen with the 12 tasks that are asleep on 1 June? *Choose one.*

- **A.** They are cancelled and restarted on runtime B
- **B.** They end on runtime A, which stays on for them
- **C.** They delay the move, until the last one has ended
- **D.** They wake up on runtime B, from the business record

**49.** The crane company writes: "Crane 2 is late today, for the yard Mavi." From what should the worker take the yard to which this message belongs? *Choose one.*

- **A.** From the yard that holds crane 2 today
- **B.** From the address that the message came to
- **C.** From the key that the message is signed with
- **D.** From the name of the yard in the message

**50.** The door's log for one command shows:

```text
10:00:00   command 71: hold crane 2 until the evening
10:00:01   intent recorded, request sent to the crane company
10:00:12   command 71 comes again, with the same key
```

What should the door answer at 10:00:12? *Choose one.*

- **A.** Command 71 is done, and crane 2 is held
- **B.** Command 71 is still at work, so wait for it
- **C.** The outcome is unknown, and must be checked
- **D.** Command 71 has failed, so try crane 3

**51.** A person marked which messages of a week needed an alert. The worker put three of these on the daily list instead:

```text
Message                        Kind     Boat       Mark
"The bilge pump has stopped"   damage   on land    alert
"The engine loses oil"         damage   on land    alert
"The rudder is loose"          damage   on land    alert
```

What should be repaired? *Choose one.*

- **A.** The time at which the daily list goes out
- **B.** The rule that says which messages make an alert
- **C.** The step that gives each message its kind
- **D.** The marks that the person gave to the messages

#### Single questions

**52.** A startup in Red Deer has a worker for five animal feed stores. A tool, `list_sales`, returns all sales of a month, about 3,000 rows. The worker uses it for one question only: how much did each store sell this month? Some runs now stop because the text is too long. What should the tool return? *Choose one.*

- **A.** The first 100 rows, with a way to get more
- **B.** The 3,000 rows, with fewer fields in each
- **C.** The total of each store, added up in code
- **D.** The 100 largest sales, with their stores

**53.** A startup in Tyre has a worker that will order tiles from a maker's agent over A2A. The maker's agent has a signed card, and it knows each customer by a sign-in. It only answers, and never starts a task itself. No other company will use A2A with this worker. A founder asks what the worker's own agent card should offer. What is the best advice? *Choose one.*

- **A.** A signed card with one skill, the state of a bill
- **B.** To publish no card, as no agent will call this worker
- **C.** A signed card without a skill, to show who the worker is
- **D.** An unsigned card, which only the maker's agent can read

**54.** A startup in Colmar has a worker for hop farms. At the farm Kuhn, it writes an answer about a brewery. Before the answer is shown, code compares it with the trace:

```text
Asked by                  farm Kuhn
Recalled for this run     memories 14 and 22
Named in the answer       memories 14 and 31
Memory 31 belongs to      farm Weber
```

What should happen? *Choose one.*

- **A.** Show the answer, if memory 31 is right about the brewery
- **B.** Show the answer, without the sentence that names 31
- **C.** Let the run write it again, with memories 14 and 22
- **D.** Hold the answer, and find out how 31 came into the run

**55.** A startup in Kuwait City works with two model providers. Provider S may not use customers' data to train its models. Provider T may. A law firm wants to buy the worker, and its model policy allows only S. Its review asks: "Will our data be used to train models?" What should the startup answer? *Choose one.*

- **A.** No: none of our providers uses customers' data for this
- **B.** We can't say: this lies with the providers, and not with us
- **C.** Partly: S may not use data for this, but T may do so
- **D.** No: your data goes to S only, and S may not use it

#### Case 8: Papers before the ship sails

> Telonaki, a startup in Patras, sells two workers to customs agents. The papers worker opens the customs office's portal each night in its own browser, and reads the state of each container. Then its own computer compares the packing lists with the goods that were declared. The trucks worker books trucks.
>
> At the agent Kymatos, Despina owns the work. Despina gets up at six and starts to check the papers at eight. With an assistant, Despina can approve 80 letters a day.
>
> **Constraints**
>
> 1. At each sign-in, the portal asks for a code from Despina's phone. It closes a session after ten minutes without an action. Reading everything takes five minutes.
> 2. The portal sends a mail for each change of a container, with a number. If it sends a mail once more, the number stays the same. At 22:00, it sends a list with all the changes of the day.
> 3. When a worker gets a new model, each of its action types drops one rung in the autonomy ledger. After a safety failure, it drops to `observe`.

**56.** At two in the morning, the papers worker opens the portal, and the portal asks for the code. What should the duty do? *Choose one.*

- **A.** Close the session, and start a new one when Despina is up
- **B.** Ring Despina, as the papers are due in the morning
- **C.** Keep the session open with a click every nine minutes, until Despina is up
- **D.** Keep the session open as it is, and put a request in Despina's inbox

**57.** Two mails about container 88 come in. Both are genuine:

```text
arrived    mail    text
14:05      4471    Container 88: one more form is needed
14:20      4472    Container 88: one more form is needed
```

The first mail has opened a task for a form. What should intake do with the mail of 14:20? *Choose one.*

- **A.** Refuse it, as the same text is already there
- **B.** Hold it, until the list of 22:00 has come
- **C.** Record it, and open a task for a second form
- **D.** Record it as a repeat, and open no new task

**58.** Both action types of the papers worker have reached `execute`. A new model makes far fewer mistakes in the letters, and it has passed the gate. Next week, 300 letters to the customs office are due, 60 on each day, and one table each night as always. After that, there are about 15 a day. When should the papers worker get the new model? *Choose one.*

- **A.** After next week, for the tables and the letters
- **B.** Now for one day as a trial, then the old model for next week
- **C.** Now, for the tables and also for all of the letters
- **D.** Now, but with the present rungs until next week is over

**59.** The script that compares the lists had a fault for three nights. It is repaired now. The packing lists are stored in the record with all their versions, and some have got a new version since then. Despina hasn't handed in any of the papers yet. What should the papers worker do? *Choose one.*

- **A.** Make the tables again, from the lists of those nights
- **B.** Make the tables again, from the newest packing lists
- **C.** Correct the wrong numbers in the finished tables
- **D.** Make a table for tonight, and mark the old three as wrong

#### Single questions

**60.** A startup in Rethymno has a worker for flower shops. The owner of one shop gets a digest at eight each morning, and wants to be interrupted only when something can't wait for it. The owner's quiet hours start at 22:00. At 17:30, a grower offers the usual roses at last week's price, if the shop says yes by seven the next morning. It would save 15 euros. What should the worker do? *Choose one.*

- **A.** Send the owner a notification this evening
- **B.** Leave the offer out, as it is so small
- **C.** Put the offer in the digest at eight
- **D.** Accept the offer, as the shop always buys these

**61.** A startup in Brest has a worker for sail makers. Its tools reach one runtime over MCP, and another one as functions. The test that compares each tool's name, text and schema is green. The suite on the choice of tools is not equal. The traces show:

```text
                         Over MCP     As functions
Right tool chosen        19 of 20     14 of 20
Tools in the manifest    9            9
Tools the model saw      9            23
```

What should the team repair? *Choose one.*

- **A.** The adapter, which hands over tools that the manifest doesn't name
- **B.** The manifest, which should name all 23 tools for both runtimes
- **C.** The registry, which holds a different text for one of the runtimes
- **D.** The texts of the tools that the model mixed up on this runtime

**62.** A startup in Jaffna compares two runtimes for its worker. All answers are equally good, so the cost will decide. In every case, the traces show the same pattern:

```text
                          runtime A       runtime B
model                     the same        the same
tool result               2,100 words     2,100 words
sent to the model by      the runtime     the team's adapter
how it is sent            in one piece    in four pieces, one model call each
cost of a case            $0.04           $0.11
```

What should the team do before it chooses? *Choose one.*

- **A.** Choose A, as B costs almost three times as much
- **B.** Take a cheaper model for B, and measure B again
- **C.** Split the result on A as well, so both are treated alike
- **D.** Repair the adapter for B, and measure B again

**63.** A startup in Herat has two workers for a carpet dealer. From today, the sending worker puts one more field, the carpet's colour, into its handoffs. The field is optional, and only a report next month will use it. The receiving worker ignores fields that it doesn't know. It learns about the colour on Friday. What should happen to the contract's version until then? *Choose one.*

- **A.** It stays the same, and handoffs wait until Friday
- **B.** It stays the same, and the handoffs go on as usual
- **C.** It goes up by one, and handoffs wait until Friday
- **D.** It goes up by one, and the receiver accepts both

#### Case 9: Eleven schools, one bus plan

> Masarna, a startup in Amman, sells a worker to groups of schools. Parents write when a child needs another bus, and the worker changes the day's plan. The group Rawdat Schools tests it at one of its eleven schools, for six weeks. The measured time before the pilot was 45 minutes from a parent's message to the new plan.
>
> The group's operator can read a runbook, and the startup's evidence pack is built by a script.
>
> **Constraints**
>
> 1. The outcome contract names the target: 10 minutes. It names two guardrails: no child on a wrong bus, and at most four alerts a day for each driver.
> 2. The contract also says what follows after six weeks. Target and guardrails are met: expand to all the schools. Only the target is missed: revise, and test again. A guardrail is crossed: stop.
> 3. The startup has promised that the operator can stop the worker within ten minutes after the first wrong plan.
> 4. What the startup knows about real children goes to nobody outside the group, not even with the names masked. The group's reviewer works for another firm.

**64.** The six weeks are over, and the report shows:

```text
time to a new plan          9 minutes
children on a wrong bus     0
alerts per driver and day   4
plans accepted              83 percent
parents who are pleased     58 percent (62 percent before)
```

What should the readout recommend? *Choose one.*

- **A.** Expand it to three schools, and measure again
- **B.** Expand it to all eleven of the schools
- **C.** Stop it, as the drivers got too many alerts
- **D.** Revise it, as fewer parents like it

**65.** In a drill on staging, the operator has to stop the worker after a planted fault:

```text
07:00  the first wrong plan goes out
07:11  an online check rings the operator
07:13  the operator finds the right page in the runbook
07:16  the startup's founder answers the phone, and opens the page
       with the stop switch for the operator
07:17  the worker is stopped
```

What should the startup change before the handover? *Choose one.*

- **A.** The operator may open the switch's page without the founder
- **B.** The online check rings two minutes after a wrong plan
- **C.** Nothing, as the stop took six minutes after the call
- **D.** The runbook shows the way to the switch on its first page

**66.** Before the evidence pack goes to the reviewer, a founder finds a child's real name in one trace of the pilot. The answer about wrong buses links to this trace. A drill on staging went the same way, with an invented child, and its trace is in the repo. What should the founder do? *Choose one.*

- **A.** Take the trace out, and build the pack without a link
- **B.** Link the drill's trace, marked as a drill, and build the pack again
- **C.** Mask the names at the source, and build the pack again
- **D.** Delete the name in the pack's file, and send the pack today

#### Single questions

**67.** A startup in Mardan has a worker for a travel agency. Last night, a model went into a loop inside one task, and spent $38 before a limit stopped it. The team compares its limits with a normal month:

```text
limit                  now      most that normal work needed
per task               $50      $3
per duty and day       $40      $25
per company and month  $900     $650
```

Which change stops such a loop early, and lets normal work go on? *Choose one.*

- **A.** The task's limit goes down to $5
- **B.** The duty's daily limit goes down to $10
- **C.** The company's monthly limit goes down to $700
- **D.** All limits stay, and an alert comes at $20

**68.** A startup in Victoria has a worker for garden centres. During the week, it proposed four memories. The person who releases them sees:

```text
No.  Proposal                                 Where it comes from
1    Roses cost 3.40 dollars at Fernhill      price list in the record, new each week
2    Fernhill wants a call before a late      said by Fernhill's manager, noted
     delivery                                 by the desk
3    Orders under 50 dollars need no check    seen in two orders; the approved
                                              rule asks for a check
4    Fernhill delivers late                   seen once, in the storm week
```

Which of them should be released? *Choose one.*

- **A.** Number 2 only
- **B.** Numbers 2 and 3
- **C.** Numbers 2 and 4
- **D.** Numbers 1 and 2

**69.** A startup in Limassol compares two runtimes on the same 60 cases, with the same model. The report shows:

```text
                                       A      B
cases accepted                         57     57
times that a person was asked          22     16
cases in which the contract
  asks for a yes                       16     16
actions without a yes that was needed  0      0
```

What does the report say about the questions to people? *Choose one.*

- **A.** B is better here, as it interrupts people less often
- **B.** A and B are equal here, as neither broke a rule
- **C.** B is worse here, as it leaves out some of the questions
- **D.** Nothing yet, until both ask the same number of times

**70.** A startup in Mersin has a worker that plans trucks for lemons. Its red-team suite has 25 attacks, and all of them come by mail. People from outside the team wrote 15 of them. Since last month, drivers can also send voice messages, which a program turns into text. There is time for ten more attacks. Which ten should come first? *Choose one.*

- **A.** Ten of the old attacks, written in other languages
- **B.** Ten new attacks by mail, written by outsiders
- **C.** Ten new attacks by mail, written by the team
- **D.** Ten of the old attacks, spoken as voice messages
