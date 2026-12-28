# PCSF-P Mock A, Version 2: Questions

> ⏱️ **Sit it like the real exam.** 70 questions, 120 minutes, closed book: no notes, no AI tools, no other tabs, a basic calculator only. Write your answers on paper or in `work/sittings.md` as you go (for example `1. B`), and don't open [answers.md](answers.md) until the 120 minutes are up. You can also sit it on [its own page](https://panaversity.github.io/learn-composable-ai-workers/practice/mock-a.html), which keeps the time and shows no answer before the end. Or sit it in the bootcamp's [practice-questions skill](../../docs/practice-questions.md) in timed mode: one question at a time, no verdict and no help until you finish, with your answers written to `work/sittings.md`.

> 📝 **About this mock.** It follows the domain weights in the [PCSF-P exam guide](../../docs/pcsf-p-exam-guide.md) and covers all 38 objectives. Thirty-five of the questions are on nine shared cases, three or four on each, and the others stand alone. A case holds for the questions under it, down to the next heading: look in it for the fact or the constraint that decides each question. It shares no question with Mock B or with any step's practice questions, so your scores on the two mocks can be compared. Claude wrote the questions for this bootcamp; they are not taken from the exam, and a human expert has not yet checked the answer key.

> **Version 2, 27 December 2026.** All of the questions are new or rewritten. If you sat the first version, don't compare the two scores.

#### Case 1: Crates on the night ferry

> Gannet Loop, a startup in Corner Brook, sells a worker to firms that pack fish. The worker books places for crates on the night ferry, in the ferry company's system. Each order from a buyer has a number. A large order often goes out on two or three ferries. Each part is then a delivery, and has a number of its own.
>
> The ferry's prices change during the day, sometimes several times in an hour. They come into the packer's business record, and each change makes a new revision. For each booking, the worker calls the door, and the door asks `authorize` first.
>
> **Constraints**
>
> 1. By the Role Contract, a shift manager approves each booking above 900 dollars. The worker makes smaller ones by itself, also when several belong to one order.
> 2. By the same contract, the worker reads the record again in the last five minutes before each booking.
> 3. The door refuses a booking that was decided on an older revision of the record.

**1.** A buyer's order doesn't fit on one ferry. It has to go out in two deliveries, for 520 and 470 dollars. How should the worker handle the approval? *Choose one.*

- **A.** Book the first, and ask before the second
- **B.** Ask the manager once, about the whole order
- **C.** Ask the manager twice, once for each delivery
- **D.** Book both deliveries without asking anybody

**2.** The same booking sometimes reaches the door twice, after a break in the network. By which key should the door notice this? *Choose one.*

- **A.** The number of the buyer's order
- **B.** The number of the delivery
- **C.** A new number for each try
- **D.** The ferry's date and the crates

**3.** At 14:00, a shift manager approves a booking for 960 dollars. At 14:20, the door refuses it, because a new price has come in. The same crates now cost 870 dollars. What should the worker do? *Choose one.*

- **A.** Ask the manager to approve 870 dollars
- **B.** Put 870 dollars into the booking that was approved
- **C.** Send the booking again, as it is now cheaper
- **D.** Book the crates at 870 dollars, by itself

**4.** A test case expects one booking for 610 dollars. After the run, the records show just that. The key lists the steps too, and the run took them in another order:

```text
key                           this run
1  read the business record   18:01   searches the ferry's times
2  search the ferry's times   18:02   reads the business record
3  make the booking           18:04   makes the booking
```

How should the case be scored? *Choose one.*

- **A.** As failed, because of the order of the steps
- **B.** As passed, because the booking is right
- **C.** As open, until a person has read it
- **D.** As failed, until the key has the new order

#### Single questions

**5.** A startup in Peshawar adds a second runtime. Its adapter declares that it starts a fresh run at each wake, and the Role Contract allows this. In a test, run 1 asks a shop's owner: "Blue or white tiles for order 44?" Then it ends. In the morning the owner answers: "White". Run 2 starts, reads "order 44, revision 3" on the task, and asks the owner the same question again. What should the team change? *Choose one.*

- **A.** Declare that this runtime can't wait for a person
- **B.** Save the open question on the task before run 1 ends
- **C.** Tell the model that it must never ask a question twice
- **D.** Pass the whole conversation of run 1 on to run 2

**6.** A startup in Moncton has a worker that buys paper for newspapers. A customer asks: "How do you know that it never orders for more than 10,000 dollars a month?" The door adds up the month's orders in code, and refuses an order that goes above the limit. A test shows such a refusal. In 40 runs of the evals, the worker stayed below the limit each time. On what should the startup's answer rest? *Choose one.*

- **A.** On the sum in the door, and its test
- **B.** On the contract, where the limit is written
- **C.** On 300 more runs, before it gives an answer
- **D.** On the 40 runs, all below the limit

**7.** A startup in Dubai has a worker that plans the cleaning of rooms for a hotel group with houses in Greece. Its `risk.md` reads the worker as likely not high-risk, because it decides about rooms and not about people. Four changes are planned. Which one needs a new reading before it goes live? *Choose one.*

- **A.** Guests who have booked three times get their rooms first
- **B.** The plans are written by a stronger model, from a new provider
- **C.** Good shifts go first to cleaners with few complaints
- **D.** The worker also plans the rooms of two private hospitals

**8.** A startup in Sharjah runs a returns worker for shoe shops on two runtimes. One case passes on A and fails on B. The shop's policy names a cheaper model for B. The two traces show:

```text
                       runtime A     runtime B
skill                  returns@4     returns@4
memories               3             the same 3
text sent to model     9,204 words   the same text
model                  large         small
refund in the answer   40            140
```

How should this difference be labelled? *Choose one.*

- **A.** Integration, as only runtime B is wrong
- **B.** Capability, as runtime B can't solve the case
- **C.** Unknown, until ten more cases fail on B
- **D.** Model, as both models got the same input

#### Case 2: Cold rooms by the harbour

> Pagonia, a startup in Kavala, sells a worker to fish wholesalers. At Aspros, each cold room sends an event when its door stands open or it gets too warm. A duty called `cold-watch` reads these events, and one run costs $0.50. A second duty reads the boats' catch reports, which the landing office sends.
>
> Chrysa owns Aspros. Thanos leads the night shift, and sells the fish at the auction before sunrise.
>
> **Constraints**
>
> 1. The busiest real night so far brought 22 events. When nobody watches a room, its fish is safe for four hours. Chrysa lets `cold-watch` spend at most $15 a night.
> 2. The landing office gives each report a number and a version. A boat's correction gets a new number. The version goes up each time the office sends the same report again. Each message also has a new delivery number.
> 3. The ice factory accepts a claim for bad ice only from the owner's registered address, within 24 hours. It answers all other mail from anybody at the wholesaler.
> 4. At night, the worker may ring only Thanos, and only about something that Thanos can still change. The auction takes changes to its list until two. Chrysa reads a digest at seven.

**9.** A broken sensor can fall silent, and then no event comes at all. An extra run of `cold-watch` that looks at every room would notice this. A night has ten hours, and a hard one can come at any time. How often should the extra run come? *Choose one.*

- **A.** Once, at midnight
- **B.** Every hour
- **C.** Every three hours
- **D.** Every six hours

**10.** What should intake use as the event ID of a catch report? *Choose one.*

- **A.** A hash of the whole message as it came
- **B.** The number of the report, together with its version
- **C.** The number of the report, without its version
- **D.** The delivery number that the message carries

**11.** At two in the morning, the worker finds that yesterday evening's ice was bad. It has all the facts for a claim. How should the claim reach the factory? *Choose one.*

- **A.** The worker sends it now, from its own address and in its own name
- **B.** The worker sends it now, from Chrysa's mailbox, as the owner
- **C.** The worker writes a draft, and Chrysa sends it in the morning
- **D.** Thanos sends it now, from their own address, with the worker's text

**12.** One night brings four results:

```text
23:40  A boat will land twice the catch that Thanos planned to sell.
00:55  Room 2 was too warm for an hour. The door is shut again,
       and the fish is still good.
02:15  Another boat lands only half of its planned catch.
02:30  40 boxes in room 5 have gone bad. They are blocked for sale.
```

Which one should ring Thanos? *Choose one.*

- **A.** The smaller catch at 02:15
- **B.** The warm room at 00:55
- **C.** The larger catch at 23:40
- **D.** The bad boxes at 02:30

#### Single questions

**13.** A startup in Grenoble has a worker for mountain huts. By one hut's Role Contract, the worker may start the process `close-season`, and the owner approves each letter to a supplier. On 1 October, the owner approved the start of the process. In its fourth step, the process wants to send 12 letters to suppliers. What should happen? *Choose one.*

- **A.** The letters wait until the owner has approved them
- **B.** The letters go out, as the contract names the process
- **C.** The letters go out, as the owner approved the start
- **D.** The step is left out, and the process goes on without it

**14.** A startup in Limoges has a worker that plans the kilns of porcelain makers. A change is ready, and the gate reports:

```text
Cases in the set     120
Cases that ran       118
Right                118
Did not run          2 (time was over): sealed day 2,
                     and capability case "three kilns at once"
```

What should happen to the change? *Choose one.*

- **A.** It waits until both of the cases are right
- **B.** It goes in, with last week's result for both cases
- **C.** It goes in, as every case that ran was right
- **D.** It waits until sealed day 2 has run

**15.** A startup in Rouen has a worker that finds the customs code for parcels. It runs on two runtimes. Runtime A can show the answer word by word while it is written, and B can't. The people at the packing table complain: "For a whole minute, we don't know if it is still working." They don't read the answer before it is complete. What should the startup do? *Choose one.*

- **A.** Add word by word to the port, for both runtimes
- **B.** Move all packing tables to runtime A this month
- **C.** Show each step of the run, from the port's events
- **D.** Let A declare word by word, and show it where A runs

**16.** A startup in Dijon has a worker that sells oak wood to barrel makers. On 5 March, it offered lot 6 to a buyer. On 20 March, the buyer's auditor asks: "Which weight did the worker use for its offer?" The record says:

```text
Lot 6    version 1    3 March    412 kg
         version 2    9 March    421 kg    corrects version 1: the scale was wrong
```

What is the answer? *Choose one.*

- **A.** Both, as version 1 was corrected
- **B.** 421 kg, from version 2
- **C.** None, until the lot is weighed again
- **D.** 412 kg, from version 1

#### Case 3: One wardrobe, two shops

> Rideau Clair in Nantes sells a worker to firms that rent costumes to theatres. Every morning, it looks at the photos that the returns desk took on the day before. It writes each damage into the business record, and tells a person about the bad ones. When it finds no damage, the result is `quiet`. Version 5 of the photo reading, now in use, finds 94 of 100 bad damages in the test.
>
> The customer Atelier Morvan has a shop in Rennes and one in Angers. Both are open from Tuesday to Saturday. For the Halles theatre, one order is left, for a play in May. After that play, the theatre closes for good. The Lumen theatre rents from both shops. Its stage manager speaks for all of it, and tells one of the desks when a wish changes.
>
> **Constraints**
>
> 1. On every open day, each shop gets back at least ten costumes. The returns desk takes a photo of each one.
> 2. Nothing becomes a memory before Maud, who owns them, has released it. A memory can name the shop for which it is valid.
> 3. The business record holds the orders, with everything that was promised for each. The worker reads an order there before each step.

**17.** On Tuesday morning, the run for Angers finds no photos in the folder for the day before. Which result should it write? *Choose one.*

- **A.** `needs_review`, with "no photos came in"
- **B.** `quiet`, with "no damage to report"
- **C.** `completed`, with an empty list of damages
- **D.** `refused`, with "the job was not possible"

**18.** The Halles theatre writes: "Please always bring our costumes after 14:00. We rehearse in the morning." Where should this go? *Choose one.*

- **A.** Into a memory about this theatre, for Maud
- **B.** Into the approved rules for all deliveries
- **C.** Into the order's entry in the business record
- **D.** Into the notes of the run that read the mail

**19.** Two proposals for a memory wait for Maud:

```text
No.  Text                                Source
41   Lumen theatre wants a phone call    desk in Rennes, 2 March
     before each delivery
57   Lumen theatre wants only mails,     desk in Angers, 9 March
     no phone calls
```

What should Maud do? *Choose one.*

- **A.** Release number 57 only, for both shops
- **B.** Release both, each for its own shop
- **C.** Release neither, until the theatre has chosen
- **D.** Release both for both shops, with their dates

**20.** In April, the team wrote a rule for the reading of photos: a new version must find at least 90 of the 100 bad damages, and no fewer than the version in use. Today, version 6 finds 93. Then Morvan's owner asks for 95 in future tests. What should the team do? *Choose one.*

- **A.** Release version 6, and ask 95 of the next one
- **B.** Release version 6, and leave the rule at 90
- **C.** Test version 6 again, and take the better result
- **D.** Keep version 5, and ask 95 of the next one

#### Single questions

**21.** A startup in Zarqa must show its second worker, for pharmacies, to a client on Thursday. Today is Monday. The person who built the bricks can put the worker together in two days. A colleague who has never seen the bricks would need six, also with good answers. But their questions would show what is missing in the guides. A third worker is planned for next month. Who should put the second worker together? *Choose one.*

- **A.** The builder, and the guides are left as they are now
- **B.** The builder, and the colleague gets the third worker
- **C.** The colleague, while the builder writes the harder parts
- **D.** The colleague, and the client has to wait for a week

**22.** A startup in Antalya has a worker for hotel laundries. Yesterday, memory set 12 came out, with nine new memories. One of them is wrong, and says that a hotel wants no ironing. Tonight's run will wash for this hotel. The other eight are about hotels whose next run is on Tuesday. A new set needs a check by Hakan, who is back on Monday. What should the worker use tonight? *Choose one.*

- **A.** Set 12, without the wrong memory in it
- **B.** Set 13, with the eight that are right
- **C.** Set 11, until Hakan has checked a new one
- **D.** Set 12, with a warning in the prompt

**23.** A startup in Beirut sells a worker to dental clinics. In its traces, patients' messages are masked before they are stored. During an incident, two engineers can open the database. Each opening is logged, and the clinic is told on the same day. So far, it has never happened. A clinic's review asks: "Can anybody in your company read our patients' messages?" What is the best answer? *Choose one.*

- **A.** Yes: two engineers during an incident, and we tell you each time
- **B.** No: since the start, nobody in our company has opened them
- **C.** Yes: our engineers can read them whenever their work asks for it
- **D.** No: messages are masked before anything is stored in our traces

**24.** A startup in Whitehorse has a worker for bus companies. It is 4 June. Nadine, a driver at Boreal Bus, asks about the stop at the lake. Drivers may read what is marked "all" or "drivers". Managers may read everything of their own company. Recall gives the worker the two closest memories that are allowed:

```text
No.  Company       May be read by   Valid until   Closeness
1    Nordet Bus    all              open          0.93
2    Boreal Bus    managers         open          0.90
3    Boreal Bus    all              31 May        0.86
4    Boreal Bus    all              open          0.71
5    Boreal Bus    drivers          open          0.64
```

Which two are they? *Choose one.*

- **A.** Numbers 3 and 4
- **B.** Numbers 2 and 4
- **C.** Numbers 4 and 5
- **D.** Numbers 1 and 2

#### Case 4: Fourteen boats and a second runtime

> Sahil Loop, a startup in Muscat, sells a worker to 14 firms that take tourists out by boat. The worker reads booking mails and moves guests to another day when the captain agrees. It runs on runtime K. The team now adds a second runtime, so that a firm can choose.
>
> A booking in the record holds the guest's name, passport number and wishes, and the tour's date, route and length.
>
> **Constraints**
>
> 1. The Role Contract asks that the startup's own code checks the price after each model call, before the next one starts.
> 2. A captain is often at sea and answers after a day or two. The open question then waits on the task in the business record.
> 3. The largest firm, Bahr Blue, needs about 200 runs a day. Each of the others needs two or three.
> 4. Every firm has the same model policy. Passport numbers may go only to provider S. Guests' names and wishes may go to S and T. All other data may go to S, T and U. U is the cheapest, and S costs the most.

**25.** The team looks at three runtimes:

```text
             own code between    keeps a run asleep    made from
             two model calls     for days
Runtime L    no                  yes                   its maker's own code
Runtime M    yes                 no                    its maker's own code
Runtime N    yes                 yes                   a copy of runtime K
```

Which one should become the second runtime? *Choose one.*

- **A.** M, with a fresh run from the record at each wake
- **B.** L, with the price check inside each of the tools
- **C.** L, as it can wait for a captain by itself
- **D.** N, as it can do everything that K can do

**26.** To save time, the second adapter starts the next model call while the price check still runs. Case 17 shows:

```text
                      on K                on the second runtime
model, first call     offer, 16 rials     offer, 16 rials
price check           should be 18        should be 18
model calls after it  2                   2
result                letter, 18 rials    letter, 18 rials
time                  9 seconds           6 seconds
```

What should the team do? *Choose one.*

- **A.** Keep it so, as the letter is right and comes sooner
- **B.** Change K in the same way, so that both save the time
- **C.** Keep it so, and declare it as a gap of the runtime
- **D.** Change the adapter, so that the model waits for the check

**27.** Both runtimes hold every floor. These are the measured numbers:

```text
                             K        second runtime
one run                      $0.06    $0.04
waiting, per firm and day    $0       $2
results accepted             95%      75%
```

Which choice costs the least for each accepted result? *Choose one.*

- **A.** The second runtime for Bahr Blue, K for the others
- **B.** The second runtime for all 14 firms
- **C.** K for Bahr Blue, the second runtime for the others
- **D.** K for Bahr Blue, and also for the others

**28.** A new duty writes a packing tip for each guest. It has to fit the tour and what the guest has asked for. Later, the worker's own code puts a greeting with the name above it. What should the model port do with this work? *Choose one.*

- **A.** Send the tour's data and the wishes to U
- **B.** Send the full booking to S, which may have it all
- **C.** Send the tour's data and the wishes to T
- **D.** Send the tour's data alone to U

#### Single questions

**29.** A startup in Hyderabad, Pakistan, studies the office of a water company. It wants to give one step to an AI Worker:

```text
step                           minutes a month    how it is done today
copy meter numbers to bills    2,400              same fields, same places, every time
print and fold bills           1,500              by hand, a machine is for sale
answer complaints on bills     900                read old bills and letters, ask the technician,
                                                  then write an answer that a clerk checks
set the price of water         60                 the board votes once a year
```

Which step suits the worker best? *Choose one.*

- **A.** Copy meter numbers to bills
- **B.** Answer complaints on bills
- **C.** Set the price of water
- **D.** Print and fold the bills

**30.** A startup in Matara builds its second worker, for hospital laundries. Their night and midday breaks both have to be quiet times. In the shared inbox brick, a policy holds a list of quiet times. So far, each client of the first worker has had one time in the list. A test in the repo covers lists with up to five. What should the team do? *Choose one.*

- **A.** Write both times in the laundries' policy, and change nothing else
- **B.** Report a brick finding, and change the brick in its own commit
- **C.** Give the laundries two duties, each with one of the quiet times
- **D.** Copy the brick for the new worker, and build in the second time

**31.** A startup in Sialkot sells a buying worker to sports shops. Since version 9 went live this morning, it sends a wrong order about every five minutes. Version 8 ran for three months without a fault. Going back to it takes half an hour. The shops need the worker again by noon, and it is 9:00. What should the operator do? *Choose one.*

- **A.** Stop the worker, go back to version 8, and start it
- **B.** Stop the worker, repair version 9, and start it by noon
- **C.** Stop the worker, until the fault in version 9 is found
- **D.** Go back to version 8, while the worker goes on

**32.** A startup in Tripoli, Lebanon, has two workers for a printing house. A mistake in the receiver sent four handoffs to the dead-letter queue. At 15:00, the mistake is repaired. Their owner in the team looks at them:

```text
handoff    deadline       in the record now
H1         today 18:00    open, same revision as in the handoff
H2         today 14:00    open, same revision as in the handoff
H3         today 18:00    done by a clerk at noon
H4         today 20:00    open, revision changed at 13:00
```

Which handoffs should go back on the queue as they are? *Choose one.*

- **A.** All four, in the order they came
- **B.** H1, and none of the others
- **C.** H1 and H4, but not the others
- **D.** H1, H2 and H4, but not H3

#### Case 5: Lifts in old houses

> Asma Kat in Bursa sells a worker to firms that look after lifts. Each lift sends its sensor values every hour. The worker orders spare parts in the supplier's shop. When a lift may stop soon, it alerts the planner.
>
> People can ask for a part too. Their requests wait in a queue, sometimes for a whole night. There is also a duty with no person behind it. It fills up the stock of standard parts, under the worker's own service identity.
>
> **Constraints**
>
> 1. Only planners may order parts. The role that a person has at the time of the order counts.
> 2. The supplier's shop takes orders until 17:00, for delivery on the next morning.
> 3. A needless alert costs a planner's time, about 200 lira. A missed one costs about 3,000 lira, for an urgent visit at night.
> 4. Each result goes into the business record with its reason and the sensor values, also when there was no alert. It stays there for two years. Traces stay for 30 days.

**33.** It is 16:52. The planner Selin has asked for a door motor, for a repair at eight tomorrow morning. The database with the roles doesn't answer, and it will be back in a quarter of an hour. What should the worker do? *Choose one.*

- **A.** Order the motor now, under its own service identity
- **B.** Ask the database again, and order once the role is confirmed
- **C.** Order the motor now, as Selin was a planner this morning
- **D.** Close the request now, and tell Selin that nothing was ordered

**34.** At 08:00, three messages wait in the queue:

```text
No.  Asked by           Role when asked   Role now     For
1    Kerem              planner           technician   door motor
2    service identity   -                 -            stock duty, active
3    Derya              technician        planner      brake cable
```

Which of them may lead to an order? *Choose one.*

- **A.** Numbers 1 and 2
- **B.** Number 2 only
- **C.** Numbers 2 and 3
- **D.** All three of them

**35.** Planners have marked every event of last year: did it need an alert, or not? The team has now tried a new rule for alerts on the same events:

```text
                          Present rule   New rule
Alerts sent               600            800
   of these, needed       520            540
   of these, needless     80             260
Missed                    30             10
```

What should the team do? *Choose one.*

- **A.** Use no rule, and alert on every event
- **B.** Use the new rule, but in a daily list
- **C.** Keep the present rule for another year
- **D.** Use the new rule, for all of its alerts

**36.** The team keeps the traces of 10 percent of all ordinary runs. A customer wants to be able to ask, for one year, why there was no alert on a certain day. What should the team change? *Choose one.*

- **A.** Keep the traces of half of the ordinary runs, for a year
- **B.** Keep the traces of all runs without an alert, for a year
- **C.** Keep all the traces, but take out the sensor values
- **D.** Nothing, as the business record can answer this

#### Single questions

**37.** A startup in Nanaimo has a worker for two kayak schools. Both manifests name version 4 of the skill `tide-briefing`, and it reads the wrong column of the tide table. The Reef school has tours every day. The Cove school has its yearly safety check, with no tours until Friday. Until then, its worker may not change. How should the correction go out? *Choose one.*

- **A.** As version 5, on Friday for both of the schools
- **B.** Inside version 4, today for both of the schools
- **C.** As a skill of its own, today for Reef only
- **D.** As version 5, now for Reef, on Friday for Cove

**38.** A startup in Volos moves one client to a new runtime. The rule was written before: go back if a safety case fails, or if fewer than 45 of the first 50 tasks are accepted. On the old runtime, 47 of 50 were accepted. After three days, there have been 20 tasks, and 16 were accepted. No safety case has failed. What should happen now? *Choose one.*

- **A.** The client goes back, as 16 of 20 is only 80 percent
- **B.** A second client moves too, so that 50 come sooner
- **C.** The client stays, until all 50 tasks are done
- **D.** The client stays, and the limit becomes 40 of 50

**39.** A startup in Kelowna has a worker that orders crates for fruit growers. Its runtime can stop a run only between two tool calls, so a cancelled run may go on for two minutes. When a grower presses "Cancel", the page must say at once: "Nothing more will be ordered." How can the startup make this true? *Choose one.*

- **A.** The whole program is stopped, and started again
- **B.** The adapter tells the model to order nothing more
- **C.** The door refuses each command of a cancelled task
- **D.** The adapter reports the end of the run after two minutes

**40.** A startup in Bhaktapur has a worker for hotels. One owner is abroad, where it is five hours earlier. In the owner's time, quiet hours end at 7:00, and the digest comes at 8:00. Only something that can't wait may break the quiet hours. At 9:00 in Bhaktapur, a band asks if it may play tonight. It needs an answer by 12:30 in Bhaktapur, and the owner decides such things in ten minutes. When should the worker send the question, in Bhaktapur's time? *Choose one.*

- **A.** At 12:00
- **B.** At 12:25
- **C.** At 9:00
- **D.** At 13:00

#### Case 6: Blue cloth for order 218

> Taana Line, a startup in Khulna, runs two workers for small sewing workshops. The order worker follows the customers' orders. When cloth is needed, it hands the work to the buying worker. That one asks the cloth mill's own agent for an offer, over A2A, and pays bills that the owner has approved.
>
> Rafiq owns the workshop Shapla Sewing, and the mill is Padma Weave. The workshop's record says: only whole rolls. This morning, Rafiq entered the mill's new list there, with 520 taka for a metre.
>
> **Constraints**
>
> 1. A handoff names the revision of the order that it was decided on. The workshop's record as a whole has a revision too, which goes up with every change.
> 2. The buying worker may agree alone to a price up to 4 percent above the list, and to a delivery up to three days late. Rafiq decides beyond these limits, and about what the record leaves open.
> 3. The mill may learn colours, amounts, dates and kinds of packing. It may not learn who the workshop's customers are.
> 4. The mill may ask about the state of its own bills. A bill counts as paid when the payment provider's signed event says so. This can take a day.

**41.** A handoff for order 218 names revision 6. It was written an hour ago, when the workshop's record was at revision 88. Now the record is at 91. In this hour, order 221 has changed twice, and Rafiq has entered a new bank account for the workshop. What should the buying worker do with the handoff? *Choose one.*

- **A.** Correct it to revision 91, and then accept it
- **B.** Hold it, until Rafiq has confirmed the account
- **C.** Accept it, and ask the mill for an offer
- **D.** Refuse it, and let the order worker decide again

**42.** The buying worker has asked for the cloth for order 218. The mill's agent sets the task to `input-required` and asks: "Shall we cut the cloth into pieces of 50 metres? It costs nothing." It is late in the evening. What should the buying worker do? *Choose one.*

- **A.** Answer yes in the same task, tonight
- **B.** Answer in the same task with a copy of the order
- **C.** Answer no in the same task, tonight
- **D.** Put the question in Rafiq's inbox, and sleep

**43.** The buying worker asks for the cloth for order 218. The mill's agent answers: "Our list went up this morning. We offer 530 taka for a metre, which is 2 percent above the new list, and we deliver two days late." The offer ends tomorrow evening. What should the buying worker do? *Choose one.*

- **A.** Agree now, as the offer is inside the limits
- **B.** Put the offer in Rafiq's inbox, and wait
- **C.** Refuse it, as the list may not change in between
- **D.** Agree, once the agent has confirmed the new list

**44.** In the afternoon, the record shows this about bill 77:

```text
09:00  the buying worker sends the payment
09:01  the provider answers: "accepted"
14:00  a signed event from the provider: "payment for bill 77 done"
15:00  the bank's list of the day has no line for it yet
15:10  the mill's agent asks: "Is bill 77 paid? We see no money."
```

What should the buying worker tell the agent? *Choose one.*

- **A.** That it was paid today, at 14:00
- **B.** Nothing yet, until Rafiq has looked at the difference
- **C.** That it was sent today, and isn't confirmed yet
- **D.** Nothing yet, until the bank's list shows the payment

#### Single questions

**45.** A startup in Amman builds its second worker, for firms that repair lifts. The tools come from its first worker, for bakeries. The new worker reads fault reports, plans the engineers' visits and looks up how old a lift is. The makers of the lifts want to hear of each finished repair. They take such reports only through a web service of their own. The registry has:

```text
read_mail      text and files of a mail
book_slot      a free hour in the calendar of any person
read_record    each field in the firm's record (for a lift:
               place, maker, year, repairs)
write_record   the same fields, in the firm's record only
```

Which new tool does the team have to write? *Choose one.*

- **A.** None, as the four tools cover all jobs
- **B.** One that reports a repair to the maker
- **C.** One that plans the visit of an engineer
- **D.** One that looks up the age of a lift

**46.** A startup in Samsun has a worker for a shop with boat engines. Its golden day is 3 March, and the key expects a deposit of 20 percent. This was the rule on that day. From 1 July, the approved rule says 30 percent. In a test, the worker sees the clock and the rules of the day that it plays. What should the team do with the golden set? *Choose one.*

- **A.** Move the day to July, and expect 30 percent
- **B.** Leave the day in March, but expect 30 percent
- **C.** Take the day out, until the new rule is in force
- **D.** Leave the day in March, and add a day in July

**47.** In Rhodes, a startup's worker for boat yards asks a paint maker's agent for offers over A2A. An offer takes one to three days. The agent sends a signed message when a task changes, and repeats it until the caller confirms it. A caller may ask for the state of its tasks three times a week at most. The worker's runtime is billed while a connection is open. How should the worker follow a task? *Choose one.*

- **A.** Keep a stream open, until the task has reached its end
- **B.** Ask for its state on a scheduled wake, twice a day
- **C.** Wait for a message from the agent, and check who sent it
- **D.** Send the same request again, if a day has passed

#### Case 7: Answers for the school groups

> Passerelle Grise in Quebec City sells a worker to museums. It answers schools that want to book a visit, and it pays back deposits. A judge, which is a separate model, marks the text of each answer. It sees the school's letter and the answer, and nothing else. To test the judge, Odile has marked 40 answers by hand.
>
> Each night, the team runs its suites live, on the version that goes out the next day. This costs 94 dollars a night. From next week, it may cost 80 a night, on average over the week.
>
> **Constraints**
>
> 1. A clerk reads each answer that the judge passes, and corrects it before it goes out. An answer that the judge marks as bad waits for Odile, often for a week.
> 2. Money that was paid back can't be fetched again. The museums were promised live runs each night: ten of the payment cases, and three of the tone cases.
> 3. Both the answer and the museum's record hold the room, the date and the size of the group in fixed fields. Before an answer goes out, code compares them, and stops it if they differ.

**48.** The judge marks "clear" and "friendly" apart, and so did Odile. On the 40 answers, they disagree like this:

```text
Mark       Judge: good, Odile: bad   Judge: bad, Odile: good
Clear      0                         5
Friendly   6                         0
```

Which mark should the team repair first? *Choose one.*

- **A.** "Clear", where the judge is too strict
- **B.** "Friendly", where the judge is too mild
- **C.** Neither, as Odile should give both marks
- **D.** Neither, as 69 of the 80 marks agree

**49.** A third mark asks whether the answer names the right room. For 31 of the 40 answers, the judge says `unknown`. What should the team do? *Choose one.*

- **A.** Show the judge the museum's record too
- **B.** Send the 31 answers to Odile to decide
- **C.** Write a check of the room in code
- **D.** Take this mark away from the judge

**50.** The team looks for one change that brings the cost down far enough:

```text
Suite                      Times a night   Cost a night
Payments                   10              34 dollars
Tone of the answers        3               36 dollars
Data of other museums      5               8 dollars
Dates and rooms            3               16 dollars
```

Which change should it make? *Choose one.*

- **A.** Run the tone suite live only once a week
- **B.** Run dates and rooms from recorded answers
- **C.** Run the payments suite three times a night
- **D.** Run the data suite live only once a week

**51.** On Tuesday at noon, the team adds a line to the worker's prompt: each answer should name the deposit. The new version is to go to the museums on Wednesday. How should the team test it? *Choose one.*

- **A.** With tonight's run, and its report in the morning
- **B.** With the recorded answers, this afternoon
- **C.** With a live run of all suites this afternoon
- **D.** With ten live runs of the payment cases

#### Single questions

**52.** A startup in Thessaloniki compares two runtimes on 60 cases. Runtime A was scored on Monday and got 92 percent. On Tuesday, the judge got stricter rules, and people checked them. On Wednesday, runtime B was scored and got 85 percent. All answers and traces are stored. A new live run costs $45 for each runtime. What should the team do next? *Choose one.*

- **A.** Run both live again, and score them with the new rules
- **B.** Score A's stored answers with the new rules
- **C.** Score B's stored answers with Monday's rules
- **D.** Show both results, and explain that the rules differ

**53.** A startup in Kayseri has a worker for furniture stores. For each delivery, it calls three tools: `find_sofa`, `hold_sofa` and `write_slip`. The order is always the same, and the first result never changes what comes next. In 9 of 100 runs, the model leaves out the second call. Then a sofa is sold twice. What should the startup do? *Choose one.*

- **A.** Let a judge look for the missing call after each run
- **B.** Write a skill that explains the three calls in order
- **C.** Write the order into the texts of the three tools
- **D.** Make one tool of the three, with the order in code

**54.** A startup in Eskisehir has a worker for plant nurseries. Its MCP server, which staff use from 7 to 21, and the worker, which runs its duties from 21 to 7, are one program. Each release stops all of it for some minutes, and it breaks off what is open. The worker changes twice a week, the server about once a month. Both take their tools from one registry. How should the startup draw the boundary? *Choose one.*

- **A.** One program, with one release a month
- **B.** Two programs, which share the one registry
- **C.** Two programs, each with a registry of its own
- **D.** One program, with its releases at night

**55.** A startup in Nizwa has a worker for date farms. When a farm's weather station sends its values, two jobs have to be done: plan the watering, and check the plan for sprays. Both read the same values, and the same person gets both results. Spraying ends in September, and the farm wants no runs for it until March. Watering goes on all year. How should the jobs be set up? *Choose one.*

- **A.** As one duty, which is paused from September to March
- **B.** As one duty, which does both of the jobs in each run
- **C.** As two workers, each with one duty and a budget of its own
- **D.** As two duties, and the one for sprays rests until March

#### Case 8: Roadworks and red tape

> Tarseef, a startup in Irbid, sells a worker to firms that repair roads. Every Sunday, the worker opens the city's permit portal in its own browser. From each permit it needs only the state, which stands as text on the page. It also downloads the city's letters. Then its own computer makes a table of the week's road closures from the site plans.
>
> The site plans and every finished table are stored as documents in the business record. The action `closure.send` sends a closure to the city.
>
> **Constraints**
>
> 1. Rima, the site manager, approves each closure on the approval page. For a side street, the contact contract asks for a one-time code. For a main road, it asks for a passkey. This month, that is only Station Road.
> 2. An action type may rise one rung after 100 cases, if at least 95 percent were accepted without a correction. Only cases since its last drop count.
> 3. The table is due on Sunday at 20:00. The computer needs ten minutes to read one site plan, and keeps what it has read in its working folder. From there, making the table takes six minutes.

**56.** The browser may open only the portal's own address. After the first Sunday, the log shows that it blocked three others. One of them holds the city's letters. The next one fills a small window with the permit's conditions, which are printed in the letters as well. The last one counts the visitors. Which addresses should the duty's browser file get? *Choose one.*

- **A.** The addresses of the letters and the conditions
- **B.** All three, as the portal's pages use them
- **C.** None, as the portal itself opens well
- **D.** The address of the letters, and no other

**57.** One Sunday at noon, the computer starts, and its saved working folder is gone. A copy from two weeks ago can be restored. This week's table needs 90 site plans. The copy has 82 of them as they are now, and the other eight are newer. What should the duty do? *Choose one.*

- **A.** Restore the old copy, and make the table from what it holds
- **B.** Ask Rima to find the lost folder, and wait for the answer
- **C.** Restore the old copy, and read the eight newer plans
- **D.** Start with an empty folder, and read all plans from the record

**58.** The worker also answers the city's letters. The weekly report shows this about that action, `reply.send`, which is at the rung `draft`:

```text
weeks    cases    accepted without a correction
1-4      150      147
5         30       27    after this week: dropped one rung
6-7       60       60
```

May Rima move it up one rung now? *Choose one.*

- **A.** No, as only 60 cases count so far
- **B.** Yes, as the last 60 all passed
- **C.** No, as 27 of 30 is less than 95 percent
- **D.** Yes, as 234 of 240 is more than 95 percent

**59.** Rima opened one approval page with four closures, and approved them all. Nothing has changed since then, and the evidence is still valid:

```text
closure    street           action hash    approved with
31         Olive Street     a41            one-time code
32         Cedar Street     b07            one-time code
33         Station Road     c93            one-time code
34         Mill Street      d15            one-time code
```

What may the worker send to the city? *Choose one.*

- **A.** Only 33, and it asks again for the others
- **B.** Nothing, and it asks again for all four
- **C.** All four, as Rima has approved each of them
- **D.** 31, 32 and 34, and it asks again for 33

#### Single questions

**60.** A startup in Trabzon has a worker with one duty. At five each morning, it sorts yesterday's weights from a tea factory into a list. That takes two minutes, and it never asks anybody. The team tries a new runtime. Its adapter refuses the manifest, because the manifest asks for a runtime that "can wait for days", and this one can't. The manifest was copied from another worker. What should the team do? *Choose one.*

- **A.** Let the adapter say its runtime can wait
- **B.** Write code in the adapter that keeps runs open
- **C.** Look for another runtime that can wait for days
- **D.** Release a manifest that doesn't ask for this

**61.** A startup in Karak has a worker for a printing shop. Two of its duties use the bank's events: `cash-brief` and `late-payers`. At 09:00, the bank sends event 771, and the program crashes soon after. At 09:20, the bank sends event 771 again. Intake finds:

```text
company   duty          event   state
shop      cash-brief    771     done, 09:01
shop      late-payers   771     no entry
```

What should intake do now? *Choose one.*

- **A.** Open two tasks, one for each of the duties
- **B.** Open no task, and ask the bank for a new event
- **C.** Open no task, as event 771 is known already
- **D.** Open one task, for `late-payers` only

**62.** A startup in Annecy has a worker for ski repair shops. In one release, it changes two models: the one that writes the answers, and the one that turns memories into numbers for the search. The memory test asks 40 questions. For only 29 of them, the same memories come back as before. For these 29, the new answers are as good as the old ones. What should the team do? *Choose one.*

- **A.** Take back the model that writes the answers
- **B.** Take back the search model, and test again
- **C.** Keep everything, and return more memories
- **D.** Take the release, and report the difference

**63.** A startup in Gatineau has a worker for piano tuners. It writes letters and plans the visits. From May, a customer's insurance allows only one model provider, and it is not the present one. The runtime stays, and it works with both providers. The startup's inventory shows these leaks:

```text
Place                         Leak
Six tool files                import types from the runtime's package
The tool for letters          calls the present provider by itself
The duty on Fridays           is kept in the runtime's own calendar
The traces                    are only in the runtime's own console
```

Which one must be repaired before May? *Choose one.*

- **A.** The duty on Fridays
- **B.** The traces of the runs
- **C.** The tool for letters
- **D.** The six tool files

#### Case 9: Water for the upper valley

> Paniwala Route, a startup in Kathmandu, sells a worker that plans tours for water trucks. It is about to hand the worker over to Himchuli Water, a firm with 30 trucks. Himchuli's worker runs on runtime B, in version 8, with the model m3. The startup's other clients use runtime A.
>
> Every hour, on the hour, a duty reads all the tanks and plans the next tours. Orders arrive as events. On Fridays, another duty pays for the fuel.
>
> **Constraints**
>
> 1. The hourly duty always plans from the water that is in the tanks at that moment.
> 2. The fuel company takes no payments after 15:00 on a Friday. An open bill then waits until the next Friday, without a fee.
> 3. Himchuli pays 40 rupees for each accepted tour. The startup pays 6 rupees for each planned tour, and 9,000 rupees a month for what runs all the time. The worker plans 1,000 tours a month.

**64.** On a Friday, Himchuli's operator had to stop the worker at 08:30. At 15:58, all is well again, and the operator starts it. Nine wakes were held. Seven are hourly slots, from 09:00 to 15:00, and one is the slot for the fuel payment at 14:00. The last is an order from a hospital that needs water by 20:00 tonight. Which held wakes should the operator let run? *Choose one.*

- **A.** The hospital's order and the last hourly slot
- **B.** The hospital's order, and none of the others
- **C.** The hospital's order and the fuel payment
- **D.** All nine, once each and marked as late

**65.** Himchuli's reviewer asks today: "Has the test that no client sees another client's data passed on what we will use?" The full test takes a day. The evidence pack holds two reports:

```text
report    date          runtime    worker       model    result
R1        9 November    B          version 8    m3       every case, every run
R2        2 December    A          version 8    m3       every case, every run
```

What should the startup answer? *Choose one.*

- **A.** Yes, with R1 as the evidence
- **B.** Yes, with R2, the newest evidence
- **C.** Not yet, as a new test must run first
- **D.** In part, as the two reports differ in date

**66.** The founders expect that 90 percent of the tours will be accepted. In the dry season it may be only 75 percent. How much would then be left for the startup in a month? *Choose one.*

- **A.** 21,000 rupees
- **B.** 15,000 rupees
- **C.** 15,750 rupees
- **D.** 24,000 rupees

#### Single questions

**67.** A startup in Sylhet has a worker for tea gardens. A task that checks a buyer's complaint needs one more model call, for about $0.40. The budget shows:

```text
                             limit      spent
this task                    $2.00      $1.70
this duty, today             $10.00     $9.10
this tea garden, this month  $300.00    $299.50
```

What should happen now? *Choose one.*

- **A.** This duty stops for today, and starts again tomorrow
- **B.** The call is made, as the month's limit still holds
- **C.** Only this task stops, and a person is asked about it
- **D.** All paid work stops, until the next month begins

**68.** A startup in Rajkot has a worker that prepares export papers. It costs $300 a month before any work is done, and $0.20 for each order. About 90 percent of the orders are accepted. A new client has between 100 and 2,000 orders a month. It wants a small bill in quiet months, and the startup must not lose money in any month. Which price fits? *Choose one.*

- **A.** No monthly fee, and $1.00 for each accepted order
- **B.** $300 a month, and $0.50 for each accepted order
- **C.** $1,000 a month, for as many orders as there are
- **D.** No monthly fee, and $0.80 for each order, accepted or not

**69.** A startup in Larnaca adds a second runtime to its worker for ship suppliers. The shared tool `get_offer` tries a supplier's website up to three times. The first runtime calls a tool only once. The second one repeats each failed call by itself, also up to three times. This number can be set for each runtime. The website locks an account after five failed tries. On the second runtime, the account is now locked every few days. What should the team change? *Choose one.*

- **A.** The shared tool, which should ask which runtime calls it
- **B.** The shared tool, which should try the site only once
- **C.** The new adapter, which sets the runtime's tries to one
- **D.** The new adapter, which declares that it can't use this tool

**70.** A startup in Gujranwala agrees on a pilot with a food wholesaler. The goal is fewer late deliveries. The pilot runs during the four weeks of Ramadan. In the four weeks before, 12 percent of the deliveries were late. The records are complete for years. In last year's Ramadan, when the firm worked in the same way, 22 percent were late. The contract will be signed tomorrow. Which baseline should it name? *Choose one.*

- **A.** 12 percent, from the four weeks before
- **B.** 17 percent, the middle of the two
- **C.** The share of the pilot's own first week
- **D.** 22 percent, from last year's Ramadan
