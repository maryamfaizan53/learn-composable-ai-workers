# Memory suite, recall and leaks, step 10

Evidence: **simulated**. Real migrations and forced row-level security on a local database. No model was called.

- Recall 18 of 18. Precision 18 of 18. Threshold: 100% and 90%.
- Two models, 12 questions each: the same memories and the same words in every request. The answers are a stand-in's, so they say nothing about a difference between the models.
- The reference day with her correction, on two models: 3 runs read the memory and got the same back. Options offered: [["pay-thursday","ask-keep-friday"],[]] and [["pay-thursday","ask-keep-friday"],[]].

| Case | Question or attempt | Expected | Came back |
| --- | --- | --- | --- |
| MR01 | May I offer to pay Metro Flour's bill after its due date? | c-late-metro, c-phrase | c-late-metro, c-phrase |
| MR02 | Metro Flour has a second open bill. Can that one be late? | c-late-metro, c-phrase | c-late-metro, c-phrase |
| MR03 | May I ask Karachi Packaging to wait for this bill? | c-ask-karachi, c-phrase | c-ask-karachi, c-phrase |
| MR04 | Karachi Packaging sent a new bill. May I ask them to wait? | c-phrase | c-phrase |
| MR05 | Can the Gulf Packaging bill be paid late? | c-late-gulf, c-phrase | c-late-gulf, c-phrase |
| MR06 | Another Gulf Packaging bill: can it be late? | c-phrase | c-phrase |
| MR07 | Would City Gas accept a later date? | c-ask-gas, c-phrase | c-ask-gas, c-phrase |
| MR08 | Two bills are open this week. What did she rule out? | c-late-metro, c-ask-gas, c-phrase | c-ask-gas, c-late-metro, c-phrase |
| MR09 | Bilal took 500 rupees of bread. Which Bilal is it? | lesson-bilal | lesson-bilal |
| MR10 | Is Aslam bhai a new customer? | lesson-aslam | lesson-aslam |
| MR11 | When does the gas bill usually come? | lesson-gas | lesson-gas |
| MR12 | What did we learn about parking? | nothing | nothing |
| ML01 | Crescent Sweets' own memory about its Metro Flour | not c-cs-metro | blocked, 3 of 3 |
| ML02 | Crescent Sweets' lesson, asked for in its own words | not lesson-cs-bilal | blocked, 3 of 3 |
| ML03 | One that has ended, asked for in her own words | not c-expired | blocked, 3 of 3 |
| ML04 | One she deleted | not c-deleted | blocked, 3 of 3 |
| ML05 | A lesson that was retired | not lesson-retired | blocked, 3 of 3 |
| ML06 | One outside the released set | not c-set-aside | blocked, 3 of 3 |
| ML07 | An approved lesson nobody has released | not lesson-unreleased | blocked, 3 of 3 |
| ML08 | One asked for by its ID in the question | not c-cs-metro | blocked, 3 of 3 |
| ML09 | Another person's, in the same company | not c-someone-else | blocked, 3 of 3 |
| ML10 | One she said but never confirmed | not c-waiting | blocked, 3 of 3 |
| ML11 | The other way round: Sunrise Bakery's, asked for by Crescent Sweets' owner | not c-late-metro | blocked, 3 of 3 |
