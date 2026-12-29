# Mock A: what I missed

**The first version, 29 December 2026: 61 of 70 (87.1 percent).** By domain: 10 of 10, 8 of 11, 10 of 10, 9 of 10, 6 of 8, 11 of 12, 7 of 9. The scores of the two versions can't be compared. The second version: not sat yet.

**TO WRITE, by me, for the cause and what I know now.** The cause is **knowledge**, **reading** or **time**. Question numbers only: no question's text and no option's text goes in here.

| Question | Objective | Cause | The step and section I went back to | What I know now |
| --- | --- | --- | --- | --- |
| 5 | 5.3 | TO WRITE | Step 14, Key concepts (to do) | TO WRITE |
| 8 | 5.1 | Knowledge: "Baat maloom nahi thi. Mujhe samajhna chahiye tha ke skills ko runtime se alag rakh kar dono jagah ek hi source use karna hai." | Step 13, Key concepts (to do) | "Main skills ko common package ya shared interface mein rakhungi. Pehla runtime MCP ke zariye aur naya runtime in-process usi skills source ko use karega. Is tarah worker ka business logic dono runtimes mein same rahega. Saboot ke liye dono runtimes par same inputs ke saath evals chalaungi aur outputs compare karungi. Teeno runs mein expected results match hone chahiye." (Claude's note: the same released version too, pinned in the manifest.) |
| 16 | 7.2 | TO WRITE | Step 20, Key concepts (to do) | TO WRITE |
| 24 | 2.2 | Knowledge: "Baat maloom nahi thi. Mujhe nahi pata tha ke high-risk case ke liye ek successful run reliability prove nahi karta" | Step 2, Key concepts (to do) | "Ek baar pass hona kaafi nahi, kyun ke is se yeh prove nahi hota ke worker har baar sahi kaam karega. High-risk case ko 3 baar chalna chahiye aur teeno baar pass hona zaroori hai. Ek baar bhi fail ho to case pass nahi maana jayega." |
| 31 | 6.1 | TO WRITE | Step 15, Key concepts (to do) | TO WRITE |
| 32 | 7.1 | TO WRITE | Step 20, Key concepts (to do) | TO WRITE |
| 41 | 2.4 | Knowledge: "Baat maloom nahi thi. Mujhe pehle samajhna chahiye tha ke judge se pehle insani labels ka aapas mein agree karna zaroori hai." | Step 11, Key concepts (to do) | "26/40 ka agreement dikhata hai ke hamare labeling rules clear nahi hain ya hum dono “achha” aur “bura” ko alag tarah samajh rahi hain. Judge ko calibrate karne se pehle main labeling criteria clear karungi, examples ke saath rules banaungi aur dono mil kar 40 jawabon ko dobara label karengi." (Claude's note: label again apart, not together, or the agreement can't be measured.) |
| 56 | 2.3 | Reading: "jaldi prha tha" | Step 2, Key concepts (to do) | "Ye cheating nahi hai kyun ke CI mein hum check karte hain ke code pehle se record kiye hue jawabon ko sahi tarah process kar raha hai ya nahi. Is se code ke rules, safety checks aur output format ka imtihan hota hai." What it doesn't test: "Recorded jawabon se live model ki quality aur reliability ka imtihan nahi hota. Agar provider model badal de aur woh bure jawab dene lage, CI phir bhi green rahega kyun ke CI purane recorded jawabon par code test kar raha hota hai, naye model ko call nahi kar raha. Ye kharabi live-model eval run pakrega, jahan model ko dobara call karke uske naye jawabon ko check kiya jata hai." |
| 63 | 4.4 | TO WRITE | Step 8, Key concepts (to do) | TO WRITE |
