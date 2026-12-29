# Step 22 notes: preparing for PCSF-P

This step deploys nothing and changes nothing in the worker. Everything is in `work/`.

- **The scorer** is `work/score.ts`. Its test is a made-up mock of eight questions with a result worked out by hand: `node --experimental-strip-types --test work/score.test.ts`.
- **The scorer has read a real key once.** On 29 December 2026 I sat the first version of Mock A and gave my answers. Scored against the first version's key: 61 of 70, the same as a separate count. Claude first scored them against the second version's key by mistake (14 of 70, which made no sense), so it has seen that key and the start of its first case. It shows me nothing from them. It hasn't opened Mock B.
- It counts the domains from the tags in the key and stops if they differ from the exam guide's.
- **How to score:** paste the lines that the mock's page gives into `work/sittings.md`, then `node --experimental-strip-types work/score.ts a`. Without a "Finished:" line it doesn't open the key.
- **Count Mock A by hand once** and compare it with 61: TO WRITE (mine).

| What | Mine to write |
| --- | --- |
| Verdict in two lines | TO WRITE |
| Hours | TO WRITE |

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Sirf overall score dekhna kaafi nahi. Weak domains aur repeated mistakes ko alag samajhna zaroori hai.
> * Hard: Do options dono sahi lag rahe hon to scenario ke context ke mutabiq best option choose karna mushkil hota hai.
> * Next: Mock A ka second version solve karna hai, phir kam az kam do din baad Mock B dena hai. Har mistake ka reason bhi record karungi.
