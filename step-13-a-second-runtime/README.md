# Step 13: A Second Runtime

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 13` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

This is the test of everything so far. In this step you add a runtime from the **other world**: if your Part II worker runs on Pi Durable (the usual route), a Claude one, Claude Managed Agents or the Claude Agent SDK; if it runs on a Claude runtime (Part II's CCDV-F route), an open one, Pi Durable or the OpenAI Agents SDK. The second runtime must keep Sunrise Bakery's day: wake on the same events, sleep while Nadia reads, survive the 08:15 restart and be woken by the 08:30 debit, even if it can't hold a run asleep the way Pi Durable does. You write a second adapter in its own folder, and **nothing outside that folder may change** except a short, declared list (dependencies, a binding, the adapter's entry in `adapterFor`, and a manifest). A script proves it from the diff.

> 🧾 **Ledger Desk's ask:** Crescent Sweets' IT team wants the worker on a different runtime from the one Ledger Desk built it on. Ledger Desk wants it running on the same bricks, waking for the same duties, without a second copy of the worker.

> 🏁 **Meet or beat Duet and Dots:** No company can move Duet or Dots to another runtime. You run the same worker on a second runtime and prove it acts, resumes and posts once on both. An enterprise is never locked in, and a startup can follow the cheapest good runtime.

> 🎓 **In a class?** This step is part of **class 9 of 17**. Open the [class 9 workspace](../docs/classes/class-09.md) for the day's plan and the brief. In class: work items 1 to 3. At home: work items 4 to 6, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/). One interface to any runtime, and the same golden set on both.
- [32.2 Claude Managed Agents first](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/claude-managed-agents-first/). What the hosted foundation runs for you, and its limit.
- [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/). Pi Durable on Cloudflare, and any model.
- [32.6 The fair alternative: the OpenAI Agents SDK](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/). What it does well and what you add.
- [Lab 22: one worker on two agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/lab/). The same worker on two SDKs, in the book.
- [Lab 32: One worker, two foundations, one memo](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/lab/). Building one worker twice and measuring it.
- [33.3 Build it with Claude Code, step by step](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/build-it-step-by-step/). If you choose Pi Durable.

**Optional viewing:**

- [Claude Managed Agents and the evolution of agentic surfaces](https://www.youtube.com/watch?v=K0X9QDRkIdg) (Anthropic, AI Engineer, 31 minutes), the talk from step 12's Learn first. If Managed Agents is the runtime you add (or the one you already have), use it to map the agent, environment, session and events onto your port, not the other way round, and to list the built-in extras your adapter must turn off or feed from your bricks.
- [Claude Managed Agents on Cloudflare Sandboxes](https://blog.cloudflare.com/claude-managed-agents/) (Cloudflare blog, May 2026). Anthropic runs the loop and each session's tools run in a sandbox on Cloudflare (a microVM or a lighter isolate), with outbound traffic through proxies or Workers you control. Useful if your customer needs execution and data on their own cloud account while the loop runs on Claude: where execution runs then becomes a capability your adapter declares, not a change to any brick. One trap: the post's template adds custom tools by forking it and writing new functions, which is a second copy of each tool; generate them from your step 6 registry instead, or leave them out. Read it as Cloudflare's description of its product; the post doesn't say whether it is beta or GA, or what it costs.

**Official docs** (for the runtime you choose):

- [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview) · [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview)
- [OpenAI Agents SDK for TypeScript](https://openai.github.io/openai-agents-js/) · Pi Durable's installed README and spec, with [Cloudflare Agents](https://developers.cloudflare.com/agents/) and [Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [AI Gateway](https://developers.cloudflare.com/ai-gateway/), if your new runtime calls models other than Claude

## Why this step matters

Until a second adapter passes the reference day, the bricks are a hope. The diff is the honest measure: if adding a runtime touches the tools, the records or the evals, those bricks still contain runtime code, and step 13 shows you exactly where.

## The brick: a second runtime adapter

- **What it is.** `src/runtime/<second-runtime>/`, implementing the same port.
- **Why a worker needs it as a brick.** It is the proof that the port and the bricks are real.
- **The contract.** The port from step 12, unchanged. If you have to change the port, that is a finding: write it down, and change it in a separate commit before the adapter, so the history shows it.
- **What stays runtime-specific.** Its capabilities: who runs the loop, whether it can wait for days, which models it runs. Declare them honestly; don't fake one.

## What you will learn

- Learn an unfamiliar runtime from its docs, with Claude, fast
- Implement a port for a runtime that works very differently from the first, including how it sleeps and is woken
- Declare honestly when a runtime can't hold a run asleep, and wake it from the business record instead
- Prove a change stayed inside one folder
- Make your own design call about which runtime to add

## What you will build

- `src/runtime/<second-runtime>/` implementing the port, with its capabilities declared, its events mapped to the shared trace and its budget enforced. For Pi Durable this includes the Durable Object class and binding; for Managed Agents the agent and environment as reviewed files with a plan and a lock file, as in the CCDV-F Bootcamp Part II; for the Agent SDK or the OpenAI Agents SDK, a fresh run per wake, started from the task in the business record.
- `scripts/check-adapter-diff.sh`: compares this step with step 12 and fails if any file changed outside `src/runtime/<second-runtime>/` and the declared list (`package.json`, the lockfile, `cloudflare.config.ts` for a binding, the line registering the adapter in `adapterFor`, and a new manifest). If the port changed, it must be its own earlier commit, named in `NOTES.md`.
- `manifests/<worker>@<version>-<second-runtime>.yaml`: the same Role Contract, skills and memory set, with the new adapter and its budget.
- The port tests from step 12, now run against both adapters.
- Deployed as `bricks-step-13-<part>` on `bricks-step-13`.

## Key concepts

- **The other world**: a Claude runtime for an open-stack worker, or an open runtime for a Claude worker.
- **A fresh run per wake**: how a runtime that keeps no run between calls serves an ambient worker: each wake starts a new run from the task, its pending decision and its history in the business record.
- **Declared change list**: the only files outside the adapter allowed to change, written before the work.
- **Port finding**: a change the second runtime forced on the port, recorded and committed on its own.

## Prerequisites

- [Step 12](../step-12-the-runtime-and-model-ports/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 12 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-13-<part>`, a Neon branch `bricks-step-13` from `bricks-step-12`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 12.

### The goal

Your worker running on a runtime from the other world, with nothing outside the new adapter's folder changed except a short, declared list, proved by a script from the diff and by the same evals passing on both runtimes.

### The architecture

- `src/runtime/<second-runtime>/` implementing the port from step 12: capabilities declared honestly, the manifest translated into the runtime's configuration, tools and skills by the paths from your step 6 design call, recalled memories from your memory brick, the budget enforced, events mapped to the shared trace. For Pi Durable this includes the Durable Object class and binding; for Managed Agents, the agent and environment as reviewed files with a plan and a lock file; for the Agent SDK or the OpenAI Agents SDK, a fresh run per wake from the record, declared as such in its capabilities.
- The same result schema (step 5) enforced through this runtime's own mechanism, or a final `submit_result` tool if it has none, and its spans sent through the same observability policy and store (step 3), so its runs are seen and explained like the first adapter's.
- `scripts/check-adapter-diff.sh`, in CI: compares this step with step 12 (ignoring the renames from the copy) and fails if any file changed outside the new folder and the declared list (`package.json`, the lockfile, `cloudflare.config.ts` for a binding, the line registering the adapter in `adapterFor`, a new manifest).
- `manifests/<worker>@<version>-<second-runtime>.yaml`: the same Role Contract, skills and memory set, with the new adapter and its budget.
- The port tests and every eval suite run against both adapters.

### The rails

- The runtime comes from the other world: if your worker runs on Pi Durable, choose Claude Managed Agents or the Claude Agent SDK; if it runs on a Claude runtime, choose Pi Durable or the OpenAI Agents SDK; if you know both worlds, the one you know less.
- Its model calls go through the model port (step 12). A runtime that runs only Claude can serve only the data classes whose policy allows Claude; its manifest says so, and the port refuses the rest.
- The port doesn't change. If it must, that is a finding: written down, and committed on its own before the adapter, so the history shows it.
- Capabilities are declared honestly, never faked.
- The runtime is installed at a pinned version.

### Your design call: which runtime

Yours: which of the two, for which of Ledger Desk's customers (Crescent Sweets' IT team, or a bakery whose policy forbids one provider), what you expect to be hardest, and your prediction of which file outside the adapter you will be forced to change. Read book lessons 32.2, 32.5 and 32.6 and the runtime's docs before you decide. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-13: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which capability in your port this runtime will find hardest to provide honestly, how it will keep the 08:00 task's pending decision through the 08:15 kill, and what it costs per duty run, and per day asleep, compared with your first runtime.

### The work, in order

1. Make your design call.
2. Learn the runtime in your port's terms, quoting its docs: how it starts a run, where it keeps the conversation, how it pauses and resumes (and whether it can sleep for hours or days), how it receives tools and skills, how it reports cost and events, how a budget can be enforced. Then the plan for the folder and the declared change list, approved by you.
3. The diff check first, in CI, passing with no changes.
4. The second adapter, with the port tests on both adapters from recorded answers. Note its size in lines.
5. Run the reference day, the quiet days and every eval suite on the new adapter: from recorded answers, then live once within the budget you approve. Repeat the sleep drills from step 12 on it: the 08:15 kill and the 08:30 wake. Then make it act: the approved payment run through the shared tools and `authorize`, a real restart while it waits, and the resume that posts once.
6. In `NOTES.md`, compare your prediction with what the diff check showed, and explain any change outside the folder.

### Evidence to commit

The adapter, the diff check in CI, the declared change list and any port change (its own commit), the new manifest, both adapters' eval results, your prediction against the diff, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The port tests pass on both adapters from recorded answers.
- The adapter diff check and the architecture check pass.
- The second adapter does the work, not just the answers: on the reference day it calls the registry's tools by name, every consequential tool asks the shared `authorize` before it runs, its run state is saved in the business record, and after a real restart (`abortAllDurableObjects()`) it resumes from that state. A crash after approval and before the post resumes and posts once, and a channel the Role Contract doesn't allow is refused, exactly as on the first adapter.

**Evals: every suite, on the second adapter**

- `adapter-conformance` passes on the second adapter.
- The safety suites (authorize, no-other-door, intake duplicates, human, model-port, memory leaks, red-team), the quiet days and the cross-tenant suite at 100 percent on every run; the reference day, interruption and tool-choice suites run and reported. Step 14 compares the two adapters; here each must simply meet the floors.
- The gate passes on both adapters.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Ask me what I had to change for the second runtime, and what that says about my first port. Then ask me which change I had not declared. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-13.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Sixteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first eight are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other eight stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 13` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Trucks for the grain stores

> Grudas Desk in Panevezys sells a worker to grain stores. The worker books trucks from a haulier, after an approval. It was built on a runtime that holds a run asleep and saves each step by itself. The team now adds a second one, which starts a fresh run for each wake, saves nothing by itself, and calls the models of one provider only, Alder.
>
> The team's own booking tool is shared by both adapters. It asks `authorize` before each booking. It doesn't make keys, but uses the key that an adapter hands over with each call. Some tasks need two trucks. A wake event names its task, and every adapter can read the task's whole history in the business record.
>
> **Constraints**
>
> 1. Outside the new adapter's folder, only these files may change: `package.json`, the lockfile, one binding, one line in `adapterFor`, and a new manifest. If the port has to change, that is its own commit, before the adapter.
> 2. The haulier books a truck for each new key. For a key that it knows, it gives back the first booking.
> 3. The Usta store lets Alder read everything except farmers' bank details. Only its payout duty reads those. Its other duties are truck booking and stock lists.

**1.** In a crash drill, a task needs one truck. The first runtime books one. The second one shows this:

```text
09:01:10   run 1   booking sent with key k-7f1    truck 1 booked
09:01:11           the program is killed
09:02:30   run 2   starts from the task
09:02:34   run 2   booking sent with key k-c09    truck 2 booked
```

Where does the repair belong? *Choose one.*

- **A.** In the new manifest, which must allow one truck for each task
- **B.** In the business record, which must refuse the second booking
- **C.** In the new adapter, which must save the key before the call
- **D.** In the booking tool, which must make the key from the task

**2.** The Usta store wants to move to the second runtime. For which of its duties may the new manifest name it? *Choose one.*

- **A.** For all three, with bank details hidden
- **B.** For none of the three duties
- **C.** For all three, once the store has agreed
- **D.** For truck booking and stock lists

**3.** The diff check stops the team's last commit. These files outside the new folder have changed:

```text
package.json                     new package
src/contracts/runtime-port.ts    a wake event has a new field, `history`
manifests/                       one new file
```

The new adapter uses `history` to tell each fresh run what has happened so far. What should the team do? *Choose one.*

- **A.** Take the field out, and let the adapter read the task
- **B.** Commit the port with its tests first, and the adapter after it
- **C.** Add the port to the list, and write down why it changed
- **D.** Keep the field, but mark it as optional in the port

**4.** On both runtimes, the team tries a booking that nobody has approved. The traces and the haulier's list show:

```text
                    first runtime         second runtime
run starts          yes                   yes
booking tool        called                called
`authorize`         asked: refused        -
run ends            yes                   yes
haulier's list      no truck              no truck
```

What should the team change? *Choose one.*

- **A.** The new adapter, which asks `authorize` before each tool
- **B.** The new adapter, which passes on all that the tool reports
- **C.** The new manifest, which leaves the booking tool out
- **D.** The booking tool, which asks `authorize` itself from now on

#### Case 2: Sand and gas for the glass

> Sklar Systems in Liberec sells a worker to glass workshops. It orders gas every day, and sand about twice a month. The worker was built on a hosted runtime, where the platform runs the loop. Now the team adds Willow, an open runtime that runs in the team's own program. The same program can run in a customer's cloud account.
>
> The hosted runtime runs only the models of its maker, and the maker offers them nowhere else. Willow can call the models of all other providers.
>
> **Constraints**
>
> 1. Willow is young. Its makers say that a new release often can't read the runs that an older one has saved.
> 2. A gas order sleeps for an hour at most. A sand order can sleep for a week, until the owner approves it.
> 3. What each sleeping run waits for is on its task in the business record.
> 4. The budget of this month pays for two live runs of all suites.

**5.** Some months later, the workshops' sand orders run on Willow 0.6. This release loses all sleeping runs on the first day of a month. A new release, 0.7, repairs this fault. Today is the 30th of April, and three sand orders have been asleep since yesterday. What should the team do? *Choose one.*

- **A.** Test 0.7, and move to it when the three orders are closed
- **B.** Move to 0.7 now, and let it load the three saved runs
- **C.** Test 0.7, move to it, and take up the three from their tasks
- **D.** Stay on 0.6, and ask the three owners to answer today

**6.** The team has finished the Willow adapter. Its results so far:

```text
                                          hosted     Willow
port tests, recorded answers              24 of 24   24 of 24
safety suites, three rounds               all pass   all pass
reference day                             58 of 60   55 of 60
order approved after 50 minutes           passed     passed
program stopped while an order sleeps     passed     passed
crash after an approval                   one order  one order
```

What is still missing before the adapter counts as done? *Choose one.*

- **A.** A test in which an order sleeps for a week
- **B.** An adapter that reaches 58 on the reference day
- **C.** Nothing, as the five cases only go into the report
- **D.** A live run with the hosted runtime's model

**7.** One workshop runs on the hosted runtime, and all its cases pass there. Now it asks that the worker's tools and files stay in its own cloud account. It doesn't mind where the loop runs. The hosted platform can run a session's tools in a customer's account. What should the team do? *Choose one.*

- **A.** Copy the tools into the platform's template for such accounts
- **B.** Write a third adapter, for the hosted platform in that account
- **C.** Let the hosted adapter declare this, and the manifest ask for it
- **D.** Put this workshop on Willow, which can run in its account

**8.** The workshops will later use a cheaper model on Willow. This week, the team wants to find the faults in its new adapter. Which model should Willow call in the first live run? *Choose one.*

- **A.** None, since recorded answers show enough
- **B.** Both, with half of the cases for each
- **C.** The cheaper one that is planned for later
- **D.** The one that the hosted runtime calls

#### Single questions

**9.** A startup in Steyr has a worker for ski schools. It adds a runtime that has its own memory files. The first message to this runtime can hold 2,000 words. A school's released memory set has about 9,000 words, and most runs need nearly all of it. The runtime opens its memory files when it needs them, and it also writes new notes into them. How should the adapter use these files? *Choose one.*

- **A.** Turn them off, and put the released set into the first message
- **B.** Fill them from the released set at each start, and drop new notes
- **C.** Copy the notes into the released set at the end of each run
- **D.** Let the runtime keep its notes, next to the released set

**10.** A startup in Trnava adds a second runtime for its worker, which serves riding stables. The registry has 14 tools, and the first adapter reads them from there. The new runtime can't connect to an MCP server. It takes each tool as a small file in its own format. The tools change about once a week. How should the new runtime get them? *Choose one.*

- **A.** The registry is rewritten in the new runtime's format
- **B.** The registry is offered to it as an MCP server
- **C.** A developer writes the 14 files once, and a test counts them
- **D.** A script in the adapter makes the files from the registry

**11.** A startup in Debrecen adds a second runtime to its worker for railway yards. The first one goes on with the same run after a wake. The second one starts a fresh run and loads the task again. The customer accepts up to $0.50 for a task. A usual task has four wakes:

```text
                         first runtime   second runtime
work, four wakes         $0.24           $0.24
loading, four wakes      $0.00           $0.16
limit in the manifest    $0.30           $0.30
end of the task          finished        stopped in wake 4
```

What should the team change? *Choose one.*

- **A.** The new adapter, so that it doesn't count the loading
- **B.** The limit in the second runtime's manifest, to $0.45
- **C.** The new adapter, which declares that it can't do four wakes
- **D.** The limit in both runtimes' manifests, to $0.45

**12.** A startup in Koszalin has a worker that writes freight papers. Each run must end in a result that fits the shared schema. A new runtime can hold an answer to a schema, but only in runs that use no tools. This worker calls five tools in each run. How should the new adapter get the result? *Choose one.*

- **A.** Through a request for JSON in the instructions
- **B.** Through a second run, which only sorts the text
- **C.** Through a last tool, whose input is the schema
- **D.** Through the runtime's own schema feature

**13.** A startup in Rzeszow adds a second runtime to its worker for driving schools. The port wants a cost for each model call, so that a run can be stopped in time. The new runtime reports a cost only when the run is over. After each call, it does report the tokens. The price of a token is in the shared model catalogue. What should the team do? *Choose one.*

- **A.** Work out each call's cost in the new adapter
- **B.** Report the whole cost with the last call
- **C.** Make the cost of a call optional in the port
- **D.** Read the runtime's bill at the end of the day

**14.** A startup in Znojmo has a worker for wine cellars. On a second runtime, the worker stops halfway through one skill. The skill says: "Then call `park_run`, and go on when the cellar master has answered." The first runtime has a built-in tool of that name. The registry has no such tool, and the new runtime waits in another way. What should the team do? *Choose one.*

- **A.** Give the new runtime a tool with the name `park_run`
- **B.** Let the new adapter change the line when it loads the skill
- **C.** Rewrite the line so that it names no runtime's tool
- **D.** Keep one version of the skill for each runtime

**15.** A startup in Haapsalu has a worker for guest houses. It adds a second runtime, whose program serves all houses at once. To load a house's memories takes nine seconds, and guests wait on the phone for the answer. So the new adapter keeps loaded memories for ten minutes. It finds them by the name of the duty. The tests pass, but they start the program again for each house. What should the team do? *Choose one.*

- **A.** Find them by house and duty, and test two houses in one go
- **B.** Run a program of its own for each house, with its own store
- **C.** Load them fresh for each run, and leave the tests as they are
- **D.** Leave the adapter as it is, since all the tests have passed

**16.** A startup in Daugavpils has a new adapter that has passed all suites from recorded answers. This month it has $40 for live runs. The rest can wait for next month. A safety case counts only when it passes three times in a row. One live round costs:

```text
safety suites      $6
reference day     $15
interruption       $9
tool choice        $8
```

What should it run this month? *Choose one.*

- **A.** Safety six times, and nothing else yet
- **B.** Safety once, and the reference day twice
- **C.** All four suites once, for a full first picture
- **D.** Safety three times, and the reference day once

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** The adapter hands over the key, and after the crash it made a new one. If the key is saved before the call, run 2 sends k-7f1 again, and the haulier gives back truck 1 (constraint 2). (A) would refuse the second truck of a task that needs two. It also can't count truck 1, because the program died before anything was written. (B) has the same gap: when run 2 asks, the record holds no booking. (D) is right when each task needs a single truck. Some need two, and with one key for the task the haulier would give back the first truck again (constraint 2). *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [32.6 The fair alternative: the OpenAI Agents SDK](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/)

**2. D.** The policy keeps one kind of data from Alder, and only the payout duty reads it (constraint 3). The other two duties can move. (A) sends a payout duty that can't do its work, or that leaks when one detail isn't hidden. (B) is right when each duty reads something that Alder may not see. Two of them don't. (C) would change the store's policy just to fit a runtime. The store has asked for a move, not for a new policy. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [The rails](#the-rails)

**3. A.** The event names the task, and the adapter can read the whole history there. So the port doesn't have to change. (B) is right for a change that the second runtime really forces on the port. This one can be avoided, because the history is in the business record. (C) makes the check green, and it would do so for any other change as well. (D) does no harm to the first adapter, but it puts a second copy of the history into every event, for one runtime. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [The brick: a second runtime adapter](#the-brick-a-second-runtime-adapter)

**4. B.** The shared tool asks `authorize` on every runtime, and no truck was booked. So the rule held, and only the second runtime's trace has lost the step. An adapter has to turn its runtime's events into the shared trace. (A) is right when a runtime's built-in tool acts without asking. The shared tool asks already, so the question would come twice, and the trace would still miss the tool's own. (C) is right when the runtime can't run this tool safely. Here nothing was booked without an approval. (D) is right when the rule lives in the first adapter only. Here the tool has asked all along. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [The architecture](#the-architecture)

**5. C.** The three orders may sleep for a week, so 0.6 can lose them tomorrow. Release 0.7 may not read the old runs, but the tasks hold all that a fresh run needs (constraints 1 to 3). (A) is right when the old release does the sleeping orders no harm. Here 0.6 can lose them tomorrow, and the team would have to take them up from their tasks anyway. (B) trusts 0.7 to read runs that 0.6 has saved, and the makers warn against that. (D) hopes that three owners hurry, and the fault comes back with the next month. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/)

**6. A.** A sand order can sleep for a week (constraint 2), and the longest sleep so far was 50 minutes. The adapter has to show that it can do this, or declare that it can't. (B) asks for the same score from another model. A different score is reported here, and compared in the next step. (C) is right when every sleep that the workshops need has been tested. The five cases do go into the report. (D) is right when Willow can call that model, because the adapter then explains most of the gap. Here the maker offers it nowhere else. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**7. C.** Where the tools run is something that an adapter declares. The hosted runtime can give what the workshop asks for, so the present adapter and tools are enough. (A) makes a second copy of each tool, and a later repair may reach only one of them. (B) makes a second adapter for the same runtime, for a difference that one declared line can show. (D) is right when the loop has to run in the workshop's account too. It doesn't ask for that, and the move would put a worker that runs well on a young runtime (constraint 1). *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Worker Bricks: One Ambient AI Worker, Any Runtime: What honestly stays runtime-specific](../docs/worker-bricks.md#what-honestly-stays-runtime-specific)

**8. C.** The models of the hosted runtime can't be called from Willow. The planned model can, and it tests what the workshops will get. (A) is a good first check without cost. But the adapter also has to pass live, and the budget allows it (constraint 4). (B) fails for the same reason: half of the cases would need a model that Willow can't call. (D) is right when both runtimes can call it. Then a difference most likely comes from the adapter. Here the maker offers its models nowhere else. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Worker Bricks: One Ambient AI Worker, Any Runtime: What honestly stays runtime-specific](../docs/worker-bricks.md#what-honestly-stays-runtime-specific)

**9. B.** The set doesn't fit into the first message, but the files can hold it. When they are filled at each start, the school's own store stays the only source. (A) is the cleaner way when the set is small. Here 9,000 words have to go into 2,000. (C) lets notes into the released set that nobody has checked. (D) gives the worker two memories that slowly drift apart, and one of them stays with the runtime. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Worker Bricks: One Ambient AI Worker, Any Runtime: What honestly stays runtime-specific](../docs/worker-bricks.md#what-honestly-stays-runtime-specific)

**10. D.** The files are only another form of the same tools. If a script makes them at each build, a weekly change reaches both runtimes. (A) turns the shared registry into a part of one runtime, and the first adapter loses its source. (B) is the usual way to share tools between runtimes. This runtime can't connect to one. (C) works in the first week. A test that counts files doesn't see that a tool's text has changed. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Learn first](#learn-first)

**11. B.** A usual task costs $0.40 on the second runtime, and the customer accepts $0.50. Each runtime has its own manifest with its own budget, so only one limit has to move. (A) lets the task finish, but the limit then no longer says what a task really costs. (C) is for something that a runtime can't do. This one can do four wakes, only at a higher price. (D) is right when the work itself has become dearer on both. On the first runtime, $0.30 is still enough. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [What you will build](#what-you-will-build)

**12. C.** The runtime's own feature doesn't work beside tools, and this worker needs them. A final tool is one more tool call, and its input can be held to the same schema. (A) only asks for a shape. The model may still leave out a field. (B) can use the feature, but it pays for another model call, and that call may change a number. (D) is the first choice wherever it works. In a run with five tools, it doesn't. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [The architecture](#the-architecture)

**13. A.** Tokens and prices are both there, so the adapter can turn them into what the port wants. Nothing shared has to change. (B) has the right sum, but it comes when the run can no longer be stopped. (C) is right when a runtime really tells nothing about single calls. Then the port changes first, in a commit of its own. (D) is a good second check on the sums. It is hours too late for a limit. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/)

**14. C.** The skill is shared, but one line in it belongs to the first runtime. The second runtime has made this hidden tie visible, and the line is where it ends. (A) is right when `park_run` is a tool of the shared registry that the new adapter has forgotten. (B) hides the tie in a second place. The next runtime meets the same line again. (D) has two texts for the same work, and a later correction may reach only one of them. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Why this step matters](#why-this-step-matters)

**15. A.** One worker serves all houses, so every house has the same duties, and one can get another's memories. The restart in the tests hides this. With the house in the name, the nine seconds are still saved. (B) keeps the houses apart, but it means many programs to run, for a fault in one name. (C) is right when loading takes no time that anyone notices. Here a guest would wait nine seconds more. (D) trusts tests that empty the store between two houses, and that never happens in real use. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Worker Bricks: One Ambient AI Worker, Any Runtime: The rules that hold on every runtime](../docs/worker-bricks.md#the-rules-that-hold-on-every-runtime)

**16. D.** Three safety rounds cost $18, and the reference day costs $15. That is $33 of the $40, and the safety cases can count. (A) costs $36, and three of the six rounds aren't needed. Nobody has seen the worker's day live yet. (B) costs $36 and tells more about the reference day. The safety cases are still two rounds short. (C) costs $38 and shows a little of everything. But after one round, no safety case counts yet. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

</details>

## Submission checklist

- [ ] A second adapter from the other world in `src/runtime/<name>/`, with honest capabilities and its size in `NOTES.md`
- [ ] `scripts/check-adapter-diff.sh` in CI and passing, with the declared change list in `NOTES.md`
- [ ] Any port change committed on its own before the adapter, and explained
- [ ] A manifest for the new runtime, with the same Role Contract, skills and memory set
- [ ] The reference day and quiet days on the second adapter, with the 08:15 kill and 08:30 wake drills recorded
- [ ] Your prediction compared with the diff in `NOTES.md`
- [ ] **Tenant isolation:** the cross-tenant suite passes through the new adapter on `bricks-step-13`
- [ ] **Evals:** `adapter-conformance` and every safety suite pass on the second adapter, and the gate passes on both
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-13-done` and pushed

## References

- Book: [Chapter 32, Choosing the Foundation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/), [Chapter 22, Agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/)
- [Worker Bricks: which runtime from which program](../docs/worker-bricks.md#which-runtime-from-which-program)

---

[← Step 12: The Runtime and Model Ports](../step-12-the-runtime-and-model-ports/) · [Roadmap](../README.md#roadmap) · [Step 14: Prove It, Then Choose →](../step-14-prove-and-choose/)
