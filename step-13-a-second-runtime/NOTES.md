# Step 13 notes

Hours: 4

All evidence here is **simulation**: invented companies, a local database, and stand-ins for Anthropic's service and the model providers. No model was called, no agent was made at Anthropic, and nothing is deployed.

## The second runtime: Claude Managed Agents

It comes from the other world. Anthropic runs the agent's loop on its own servers, and my worker only talks to a session. In the port's terms, from its docs (read on 29 December 2026):

| The port's question | Pi Durable | Claude Managed Agents |
| --- | --- | --- |
| Where the loop runs | In my Durable Object | At Anthropic |
| How a run starts | My code calls it | A new session on a reviewed agent and environment (`platform/` in the adapter's folder, pinned versions) |
| How tools reach it | In process | Custom tools: the session stops and asks, my worker runs the tool behind `authorize` and answers |
| How it sleeps for days | A row and an alarm | It doesn't. The session ends, and each wake starts from the record |
| Can my code act between two model calls | Yes | No |
| How cost is known | The provider's token count | The session's token count, and $0.08 for each hour it is running |
| Which models | Any on my route | Claude only |

The two missing abilities are declared, not faked. A manifest that needs one of them is refused before anything runs.

## What I have now

- **The adapter**, `src/runtime/claude-managed-agents/`: 264 lines in 2 files. Pi's is 312 lines in 8 files.
- **The port file didn't change by one line.**
- **A diff check in CI**, `scripts/check-adapter-diff.sh`. It compares this step with step 12 and fails on any file that isn't in `scripts/adapter-changes.txt`. Today 48 files differ, and all are declared. Most are tests and the eval runner, which now run on either adapter.
- **A manifest for it**, `manifests/ledger-desk-worker@1.7.0-claude-managed-agents.yaml`. Only `runtime` differs.
- **No company can use it yet.** No company's model policy lets Anthropic see its data, so the port refuses every class.

## My prediction against the diff

What I expected to be forced to change outside the folder, and what I expected to be hardest: "Mere khayal mein sab se mushkil long-running task ko pause aur resume karna hoga. Is ke liye bahar ki task record aur resume state wali file bhi badalni par sakti hai." (Written on 30 December 2026, after the adapter was built.)

What the diff showed: the port's file stayed, but **what stands behind it had to change**, in one commit before the adapter (`78b38aa`, 78 lines added and 34 taken out). The model port could only call a provider directly. Anthropic answers inside a session, so the runtime now lends the port its way to the provider for as long as a run lasts. The policy, the key and the log are the same checks as before.

## Found while building

- **The dearest answer doesn't fit.** A run of `watch-bills` may cost $0.05. The most that Claude Opus 5.6 could write in one answer costs more than that, so the port refuses it before it starts. Claude Sonnet 5.6 fits.
- **A wrong tool argument stops at a different place.** Pi refuses an argument that isn't in the tool's schema by itself. Managed Agents passes it on, and the tool refuses it. Nothing got through on either. The score now ignores the arguments of a refused call.
- **This runtime doesn't say that an answer was cut off.** Such an answer ends as text that nobody can read, and it waits for a person. On Pi it is named "cut off".
- **A provider that is down hid an urgent bill.** That was step 12's fault, not this runtime's. It is fixed in both steps.
- **A limit, fixed in step 14:** here the door's book still says `pi-durable` for work done on the second runtime, because it reads the name from the manifest that is built in.

## Proofs (Claude ran these on 29 December 2026)

- `adapter-conformance` passes on both adapters: the same 16 cases.
- **The same evals on both:** 87 cases, 261 of 261 runs right on each adapter (k = 3, scripted answers, no model called). The gate still says NOT READY on both, only for the items that are mine to decide or label.
- **Acting once:** the approved email goes from inside a run, after a crash and with two clicks, and is sent once on each adapter (`test/evals/acts-once.test.ts`).
- **A real restart:** the Durable Objects are ended while the task waits, and the work goes on from the record, on each adapter (`npm run test:restart`).
- **The 08:15 kill and the 08:30 wake** pass on both (`AC12` and `AC11`).
- The duty, intake, identity, human, cross-tenant, resume, triggers and dedupe suites on the second adapter: 161 of 161 pass. A cross-tenant case first failed because it only listened to the first runtime's requests; nothing had leaked, and it now reads both.
- The adapter diff check and the architecture check pass.
- Full suite: not run on this step alone. It ran once at the end, on the code of step 21, which grew from this one.

**Not proven yet**

- No live run. It needs an Anthropic key, a budget and an agent made with `ant apply`.
- The stand-in service was written from the docs. The real one may behave differently.
- No Neon branch `bricks-step-13`.
- The gate isn't green on either adapter: it waits for my holdout and my labels of step 11.

## Decisions

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| The second runtime | Claude Managed Agents, or the Claude Agent SDK | "Main worker ko Claude Managed Agents ke saath bhi chalane ki koshish karungi." (from my brief, 30 December 2026) Why: "Claude Managed Agents ka adapter bana hua hai, is liye isay doosre runtime ke taur par test karna mumkin hai. Sirf adapter ban jana production ke liye kaafi saboot nahi." (30 December 2026) | One line for the whole step, under this table | Me |
| For which customer | No customer yet, or one whose policy fits | "Filhal koi customer nahi. Pehle aisa customer chahiye jiski data policy aur permissions is runtime ke saath match karti hon." (30 December 2026) | One line for the whole step, under this table | Me |
| What will be hardest, and which file outside I must change |  | "Mere khayal mein sab se mushkil long-running task ko pause aur resume karna hoga. Is ke liye bahar ki task record aur resume state wali file bhi badalni par sakti hai." (30 December 2026, after the adapter was built) |  | Me |
| May Anthropic see any company's data | No company, some classes, or all | "(a) Anthropic customer ka data nahi dekh sakta. Is shart ka saboot na ho to asli customer ka data is runtime par nahi chalaungi." (30 December 2026) | One line for the whole step, under this table | Me |

**What would change my mind, for the whole step:** "Agar doosre provider ki testing mein customer data ki privacy, security ya long-running tasks ka masla aaye, to main faisla badal dungi." (2 January 2027)

### Provisional, Claude's, so the build could go on

| What | Now | Where to change it |
| --- | --- | --- |
| The second runtime | Claude Managed Agents, because it is the furthest from Pi and tests the port hardest | `src/runtime/index.ts` |
| Its model | Claude Sonnet 5.6, because it fits the cost of one run. Not qualified yet | `src/runtime/claude-managed-agents/platform/`, `src/models/catalog.ts` |
| What the work needs of it | Only waiting for days, which the record does | The manifest's `needs` |
| Anthropic and customers' data | Nobody's | `model-policies/` |

### Claude's challenge to these choices

Questions for me, not answers.

- A bakery with three events a month and one with three hundred a day: which of them gains from a loop that somebody else hosts?
- Anthropic keeps a session's history until it is deleted. What do I tell a customer who asks where their balance was?
- My worker deletes each session when it ends. A failed delete is only a line in the log. Who reads it?
- Two adapters mean every suite runs twice, for good. What must the second one earn to be worth that?

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Sirf port ki file same rehne se runtime independence prove nahi hoti. Anthropic ke managed session mein jawab dene ke tareeqe ki wajah se Model Port mein tabdeeli karni pari.
> * Hard: Runtime ke sleep na kar sakne ka masla samajhna mushkil tha. Is ka hal task ki state runtime ke bajaye apne record mein rakhna tha.
> * Next: Claude Managed Agents ki documentation mein sessions aur unke lifecycle ko detail se parhna hai.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
