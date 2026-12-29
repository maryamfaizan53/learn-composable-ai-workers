# Step 22 notes: preparing for PCSF-P

This step deploys nothing and changes nothing in the worker. Everything is in `work/`.

- **The scorer** is `work/score.ts`. Its test is a made-up mock of eight questions with a result worked out by hand: `node --experimental-strip-types --test work/score.test.ts`.
- **Claude hasn't opened either mock.** So the scorer was never tried on the real key. It reads the form that the bootcamp's practice skill documents: `**12. B.**`, then the domain and the objective that the answer names. It counts the domains from those tags and stops if the counts differ from the exam guide's. If it stops on the first real sitting, the reading of the key is what to fix, not my answers.
- **How to score:** paste the lines that the mock's page gives into `work/sittings.md`, then `node --experimental-strip-types work/score.ts a`. Without a "Finished:" line it doesn't open the key.
- **Count Mock A by hand once** and compare it with the scorer: TO WRITE (mine).

| What | Mine to write |
| --- | --- |
| Verdict in two lines | TO WRITE |
| Reflection: what I learned, what was hard, what comes next | TO WRITE |
| Hours | TO WRITE |
