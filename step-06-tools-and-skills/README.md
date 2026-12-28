# Step 06: Tools and Skills That Travel

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 06` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

The worker's hands and its know-how must work on any runtime. In this step you give every tool one definition in a **tool registry** (name, description, Zod input and output, annotations, the role it needs, and its code) and expose that one definition two ways: over MCP, for runtimes that reach tools through MCP, and in process, for a runtime that calls them as functions. Then you make your skills portable: each `SKILL.md` names the KSoR document and version it encodes, and reaches a runtime natively where the runtime loads skills, or through Skills over MCP where it doesn't. A contract test proves both exposures list the same tools and skills.

> 🧾 **Ledger Desk's ask:** Last month a fix to the "cash on payday" tool reached the MCP connector Nadia uses in Claude but not the worker's 07:30 brief, and she saw two different payday balances on the same morning. Ledger Desk wants one definition of every tool and every skill, wherever it runs, whether Nadia asks or a duty wakes the worker.

> 🏁 **Meet or beat Duet and Dots:** Both products reach thousands of apps through the vendor's own catalog. Your tools are one registry, served over MCP, an open standard, and in process. Any runtime can use them, and every tool is granted per duty.

> 🎓 **In a class?** This step is part of **class 4 of 17**, with step 7. Open the [class 4 workspace](../docs/classes/class-04.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 6, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/). MCP in one picture.
- [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/). A tool is its description, on every runtime.
- [22.4 Which tools can the worker see, and where does each call run?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/tools-and-where-each-call-runs/). In-process tools and MCP tools on an SDK.
- [16.7 One skill, three bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/one-skill-three-bundles/). The same skill packaged for different hosts.
- [23.6 Which parts of my plugin can a hosted worker use?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/what-travels/). What travels to a hosted runtime and what doesn't.

**Official docs:**

- [MCP tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools). Tool definitions, structured output and annotations.
- [Agent Skills specification](https://agentskills.io/specification). The `SKILL.md` format every runtime reads.
- [MCP extensions](https://modelcontextprotocol.io/extensions/overview). Where Skills over MCP is defined, and its client support.
- [Building Effective AI Agents](https://assets.claude.com/60433f5575ffbd2e55712e1ddb6d2bdb7bada56b.pdf) (Anthropic guide; optional). Its tool advice: paginate, filter and truncate, and cap what one tool returns (it suggests about 25,000 tokens) so a result never floods the worker's context.

## Why this step matters

Two copies of a tool drift. Two copies of a skill drift faster, because nobody tests prose. If a runtime swap means re-writing tools and skills for the new runtime, you haven't got a brick, you've got a second product.

## The brick: tools and skills

- **What it is.** A tool registry with one entry per tool, and a `skills/` folder of `SKILL.md` files with versions.
- **Why a worker needs it as a brick.** Every runtime needs the worker's hands and know-how, but each takes them in a different shape. One source with thin exposures keeps them identical.
- **The contract.** Each registry entry is a Zod 4 object (name, description, input and output schemas, `readOnlyHint` and `destructiveHint`, the role it needs, the handler). The MCP exposure and the in-process exposure are generated from it, and every handler calls `authorize` from step 4 first. Each skill's front matter names its version and the KSoR document and version it encodes.
- **What stays runtime-specific.** How a runtime is given the tools (an MCP server address, or a list of functions) and whether it loads skills natively. That translation goes in the adapter in step 12, not here.

## What you will learn

- Define a tool once and expose it over MCP and in process without copying it
- Keep skills in one format with versions and their KSoR source
- Prove two exposures are identical with a contract test
- Make your own design call about how each runtime will receive tools and skills

## What you will build

- `src/tools/registry.ts`: every tool your worker and MCP server use, defined once. Your MCP server's tools are generated from it (`createMcpHandler`, standard MCP only) and so is an in-process list for runtimes that call functions.
- Every handler calls `authorize(action, trustedContext)` before it acts. The trusted context reaches an MCP tool from the verified token, and an in-process tool from the adapter, never from the arguments.
- `skills/<name>/SKILL.md` for each skill, with `version`, `ksor_document` and `ksor_version` in the front matter, served through Skills over MCP by your server and readable as plain files by a runtime that loads skills itself.
- `tests/contract/exposures.test.ts`: lists tools and skills through both exposures and fails if any name, description, schema, annotation or version differs.
- Deployed as `bricks-step-06-<part>` on `bricks-step-06`.

## Key concepts

- **Tool registry**: the single source of every tool's definition and code.
- **Exposure**: one way a runtime receives tools: over MCP, or in process.
- **Skills over MCP**: an MCP extension that serves skills from a server, so any MCP client can use them.
- **Exposure contract test**: a test that both exposures of the registry are identical.

## Prerequisites

- [Step 5](../step-05-the-output-contract/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 5 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-06-<part>`, a Neon branch `bricks-step-06` from `bricks-step-05`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 5.

### The goal

Every tool and skill defined once, reaching any runtime by either path (over MCP or in process) with nothing lost on the way, and proof that the model chooses the same tools whichever path it gets.

### The architecture

- `src/tools/registry.ts`: one Zod 4 entry per tool (name, description, `z.object` input and output schemas, `readOnlyHint` and `destructiveHint`, the role it needs, the handler). The MCP exposure (`createMcpHandler`, standard MCP only) and an in-process list are generated from it, and every other copy is removed. A client may keep an old copy of the tool list, so a new description counts only once the client has read the list again.
- Every handler calls `authorize` first. The trusted context reaches an MCP tool from the verified token and an in-process tool from the caller, never from the arguments.
- `skills/<name>/SKILL.md` in the Agent Skills format, with `version`, `ksor_document` and `ksor_version` in the front matter, served through Skills over MCP (per-company skills only to that company, list and read results with `cacheScope: "private"`, as in Part II's MCP server) and readable as plain files by a runtime that loads skills itself.
- `tests/contract/exposures.test.ts`: lists tools and skills through both exposures and fails on any difference in name, description, schema, annotation or version.

### The rails

- One definition per tool and per skill.
- Every handler calls `authorize` first, on both paths.
- Standard MCP only; no client-specific APIs.
- What a runtime supports is checked in its current docs, never guessed.

### Your design call: how each runtime receives tools and skills

Yours: for each runtime on the [list](../docs/worker-bricks.md#which-runtime-from-which-program), including the one you will add in step 13, whether it gets tools over MCP or in process, and skills natively or through Skills over MCP, and why. Think about latency, what the runtime supports today, and where the trusted context comes from on each path. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-06: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: have Claude check every claim you made about what a runtime supports against its current official docs, and tell you how the trusted context could be forged on each path you chose.

### The work, in order

1. Find every tool and skill and every place each is defined (server code, in-process lists, the runtime's own tool configuration, skill files, prompts that describe a tool), and the differences between copies.
2. Make your design call.
3. The exposure test first, then the registry; remove the other copies.
4. Move the skills into the shared format and serve them; extend the exposure test to skills. In `NOTES.md`, list which runtimes read these files natively today, each with the doc that says so.
5. Prove the drift is gone: change one tool's description in the registry, show the change reached both exposures, then revert it.
6. Build the `tool-choice` eval suite below and run it through both exposures.

### Evidence to commit

The registry and both exposures, `skills/`, the exposure test, `evals/cases/tool-choice/` with both exposures' results, the drift experiment and runtime list in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The exposure contract test for tools and skills.
- `authorize` runs first in every handler, on both exposures.

**Evals: the `tool-choice` suite** (`evals/cases/tool-choice/`)

- At least 10 cases where the right tool (and its key arguments) is known, including at least 2 where the right answer is no tool and 2 where a skill must be loaded first. Scored by code from the trace: the tools called, in order, with their key arguments.
- Run twice, once with the tools over MCP and once in process. The two scores match within the tolerance in your step 2 design call, and any case that differs is explained in `NOTES.md`.
- The gate passes.

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Ask me how one tool definition serves two runtimes, and what would show me that they had drifted apart. Then ask me what I put in a skill that I kept out of the tool. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-06.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other eight stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 6` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Blankets from Otavalo

> Telar Claro in Otavalo sells a worker to a cooperative of weavers. Its tools are defined once, in a registry. People at the cooperative reach them over MCP, from a chat app. A night duty gets the same tools in process, as functions. It compares every row of the stock list with the list of the night before. On Mondays, people ask for the same list in the chat, and count the shelves with it.
>
> The chat app reads the list of tools when a person connects it, and then keeps this list. Most people connect it again about once a month.
>
> **Constraints**
>
> 1. The night duty's runtime has no way to open a connection to a server. It reads skills only as files from a folder.
> 2. One tool result may hold 10,000 tokens at most. One row of the stock list takes 30 tokens, and the list has 900 rows.
> 3. The team accepts a difference of 3 points in the `tool-choice` suite from one run to the next.

**1.** In the chat, the model often confuses `find_order` with `list_orders`. The team tests a new description for `find_order`:

```text
right tool chosen      old text      new text
over MCP               78 percent    95 percent
in process             97 percent    95 percent
```

What should the team do with the new text? *Choose one.*

- **A.** Leave it out, and look for a third text
- **B.** Use it over MCP, and keep the old one in process
- **C.** Put it in the registry, for both ways
- **D.** Put it in the chat's prompt, and not in the registry

**2.** `list_stock` returns the whole stock list in one result, and the chat app cuts it off. How should the tool change? *Choose one.*

- **A.** It returns 300 rows for each call, with a mark for the next page
- **B.** It gets filters, for the kind of blanket and for "under the minimum"
- **C.** It returns the number of rows for each kind, and no rows
- **D.** It returns all rows in process, and 300 rows over MCP

**3.** On 3 June, `find_weaver` got a better description. On 10 June, the team looks at the numbers:

```text
right tool chosen           before 3 June   since 3 June
test, over MCP              71 percent      96 percent
test, in process            94 percent      95 percent
real chats                  70 percent      72 percent
```

What should the team do first for the real chats? *Choose one.*

- **A.** Ask people to connect the chat app again
- **B.** Put the new description into the chat's prompt too
- **C.** Write a new description with words from real chats
- **D.** Give the chat app its tools in process as well

**4.** The cooperative has a skill for pricing blankets with small faults. In the chat, it is served over MCP. From next week, the night duty needs it too. How should the duty get it? *Choose one.*

- **A.** As a tool, which returns the skill's text on request
- **B.** Over MCP, from the same server that the chat uses
- **C.** As text, copied into the duty's own instructions
- **D.** As a file, from the same folder that the server uses

#### Case 2: The milk trucks of Tandil

> Pampa Lechera in Tandil sells a worker to dairies. When a truck arrives, the worker helps to decide if the milk is taken or sent back. The skill `take-milk` holds the steps. Each version of it names the rule document that it follows, and its version. Each worker's manifest names one version of the skill, and the tools that the worker may use. The dairy Las Lomas takes milk only from its own farm, so its manifest leaves out the tool `read_papers`.
>
> The document "Cold milk" has version 5. The dairies approved version 6 on 20 May. It says on its first page: "In force from the day of approval."
>
> **Constraints**
>
> 1. Each milk delivery is judged by the version that is in force on that day.
> 2. At every start, a script compares the skill with the document in force. If the skill names another version of it, the worker doesn't start.

**5.** The workers still run with version 2.3 of the skill, which follows document version 5. Version 2.4 follows document version 6, and it passed all suites on 24 May. When should the manifests name version 2.4? *Choose one.*

- **A.** From 1 June, and version 2.3 until then
- **B.** From 24 May, as it has passed everything
- **C.** From 24 May, but with 2.3 beside it as a choice
- **D.** From the next release of the worker, in July

**6.** In July, version 7 of the document comes into force. It has a new phone number for the laboratory. Nothing else has changed, and the skill doesn't contain the number. What should be done with the skill? *Choose one.*

- **A.** Nothing, as the steps still say what the document says
- **B.** A new version that names document version 7, with the same steps
- **C.** A new version that names "the latest" as its document version
- **D.** A new version whose steps are written again from the document

**7.** The worker runs over MCP at the dairy El Trebol, and now in process at Las Lomas. The team wants to know if both ways lead to the same choice of tools. It runs the 20 cases of the `tool-choice` suite once at each dairy:

```text
                              El Trebol     Las Lomas
                              over MCP      in process
no papers                     right         wrong
old papers                    right         wrong
papers of another farm        right         wrong
the other 17 cases            right         right
skill `take-milk` read        yes           yes
tools in the model's list     6             5
```

What should be changed? *Choose one.*

- **A.** The test, which should use one manifest for both
- **B.** The list in process, which should hold six tools
- **C.** The skill, which should explain the papers better
- **D.** The tolerance, which should allow three cases for this way

#### Single questions

**8.** A worker in Sangolqui buys roses for flower shops. Its tool `get_price` asks a grower's service for a price. With each question, the service also reserves the roses for a day, and charges $2. It has no other way to ask. The chat app runs tools that are marked as read-only without asking the person. What should the team do? *Choose one.*

- **A.** Keep the mark, and explain the $2 in the description
- **B.** Remove the read-only mark from `get_price`
- **C.** Make two tools, one to ask and one to reserve
- **D.** Keep the mark, and let `authorize` count the questions

**9.** A startup in Melo has a registry with 24 tools for vets. The descriptions of all 24 go to the model with every message. A night duty orders vaccines. It always uses the same five tools, but it sometimes picks a wrong one from the other 19. What should the startup do for this duty? *Choose one.*

- **A.** Allow it only the five tools in the manifest
- **B.** Add a tool that searches the list of tools
- **C.** Shorten each description to one short line
- **D.** Join the 24 tools into six with a wider job

**10.** A worker in Oruro checks bus tickets. Its server offers the tools over MCP, and staff use them from a chat app. A duty at each bus departure must finish within 30 seconds. Its own work takes 15 seconds, and it makes 40 tool calls, one after the other. Over MCP, each call takes half a second more than in process. How should the tools be offered? *Choose one.*

- **A.** Over MCP for both, so that there is one way to test
- **B.** Over MCP for both, with a second copy of the server
- **C.** In process for both, because it is the faster way
- **D.** In process for the duty, and over MCP for staff

**11.** A hostel in San Gil uses a worker. Since May, `find_room` returns only whole rooms, and `find_bed` returns single beds. In a test, guests ask 20 times for a bed. The model picks `find_bed` 11 times and `find_room` 9 times. The registry says:

```text
find_room    "Finds a free room or a free bed for given dates.
              Returns its number and its price."
find_bed     "Finds a free bed in a shared room for given dates.
              Returns the bed, the room and the price."
```

What should be changed? *Choose one.*

- **A.** The test, which should accept both tools for a bed
- **B.** The text of `find_bed`, which should say when to use it
- **C.** The two tools, which should be joined into one again
- **D.** The text of `find_room`, which should not offer beds

**12.** A worker in Setubal serves a company with nine repair shops. After sign-in, the worker knows the company. Every member of staff may look into all nine shops. The tool `find_slot` needs to know the shop. Where should the shop come from? *Choose one.*

- **A.** From the sign-in, like the company, and never from the model
- **B.** From an input field, checked against the company's shops
- **C.** From nine tools, one for each shop, without an input
- **D.** From the last shop that this person has asked about

**13.** A worker in Tomar helps builders to order steel. Its skill runs a small script, which works out the weight to the kilogram. The script is in the skill's folder. The startup adds a second runtime. It loads skills and calls tools, but it can't run scripts. How should the weight be worked out there? *Choose one.*

- **A.** By a tool from the registry, which the skill names
- **B.** By the script, sent along as a part of the skill
- **C.** By a person, as this runtime can't do it
- **D.** By the model, from a formula in the skill's text

**14.** A startup in Caacupe builds its first registry. It finds three copies of the tool `count_visits`, for a museum. The approved rule has version 4, in force since March. It says: "A visit counts if it starts before six." The three copies:

```text
copy                 last change    a visit at 18:30
MCP server           April          is not counted
in process           January        is counted
monthly report       January        is counted
```

Which copy should go into the registry? *Choose one.*

- **A.** A new one, which returns both numbers
- **B.** The one that runs in process
- **C.** All three, each with a name of its own
- **D.** The one from the MCP server

**15.** A worker in Portimao serves 3,000 fishing firms. Its server offers them skills over MCP. Today, all firms get the same 12 skills, whoever asks. Most firms ask for the list once a day. Building the list takes two seconds. How should the server keep the list? *Choose one.*

- **A.** One shared copy for all firms, until the next release
- **B.** No copy at all, so that each request gets a new list
- **C.** One private copy for each firm, renewed every day
- **D.** One shared copy, with the names of the firms in it

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** Over MCP, the new text wins 17 points. In process it loses 2, which is inside the 3 points that the team accepts (constraint 3). (A) is right when the new text really hurts the night duty. A loss of 2 points is no more than the usual difference. (B) gives each way its best number, but then one tool has two texts, and they drift apart. (D) helps only this one app. Another app that connects would get the old text and make the old mistake. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [The rails](#the-rails)

**2. A.** The duty and the people both need all 900 rows, which have 27,000 tokens. 300 rows have 9,000, so three calls bring the whole list within the limit (constraint 2). (B) is the better way when each question needs a few rows. Here nobody asks for only a part of the list. (C) is short, but nobody can compare rows or count a shelf with it. (D) gives one tool two behaviours. 900 rows are too many for one result in process too. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [Learn first](#learn-first)

**3. A.** The new text works in the test, but the chat app still shows most people the list from before 3 June. The change hasn't reached them yet. (B) makes a second copy of the text, and the next change would have to reach both. (C) is right when people ask in another way than the test does. Before 3 June, the test and the real chats had nearly the same result. (D) would need the chat app to run inside the worker's program. It is an app of its own, so it gets the tools over MCP. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [The architecture](#the-architecture)

**4. D.** The duty's runtime can't connect to a server, but it reads files (constraint 1). From the shared folder, both sides use one copy. (A) is right for a runtime that calls tools but can't read skills. This one reads them from a folder by itself (constraint 1), so the tool adds nothing. (B) is right for a runtime that can connect but can't read files. This one is the opposite. (C) makes a second copy. The next change of the skill would reach only the chat. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [The brick: tools and skills](#the-brick-tools-and-skills)

**5. B.** Version 6 of the document has been in force since 20 May, and it judges the milk of these days (constraint 1). Each day with version 2.3 of the skill applies the old rule. (A) is right when the new document comes into force on 1 June. It has been in force since 20 May, so waiting only means more milk judged by the old rule. (C) leaves it to the model which rule counts today. The manifest names one version. (D) is right when nothing outside has changed. Here a worker with version 2.3 wouldn't even start again (constraint 2). *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [4.2 KSoR knows](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ksor-knows/)

**6. B.** The steps are still right, but the worker won't start with a skill that names version 6 (constraint 2). A new version corrects only that. (A) is right about the steps. But every worker would stop at its next start. (C) would hide the next real change. Nobody could see which rule the steps were written for. (D) is right when the document's rule has changed. Here it would risk mistakes in steps that are correct. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [What you will build](#what-you-will-build)

**7. A.** The three cases need `read_papers`, and the manifest of Las Lomas leaves it out on purpose. So the test compares two manifests, not two ways. (B) is right when the way in process has lost a tool. Here the shorter list is what the manifest asks for. (C) is right when the model has the tool and doesn't use it. At Las Lomas, it isn't in the list. (D) would hide a real difference in the next test. These three cases have a clear reason. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [Acceptance: tests and evals](#acceptance-tests-and-evals)

**8. B.** Each call spends money and reserves roses, so the tool changes something. Without the mark, the app can ask the person first. (A) tells the model about the cost, but the app would still run the tool without asking anyone. (C) is the cleanest design when the service can give a price alone. This one always reserves. (D) can set a limit, and the tool would still claim that it changes nothing. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [The brick: tools and skills](#the-brick-tools-and-skills)

**9. A.** The duty needs the same five tools every night. If it sees only these, there is no wrong tool to pick, and each message is shorter. (B) is right when nobody knows before a run which tools it will need. This duty never changes. (C) saves tokens and takes away what the model chooses by. It would pick a wrong tool more often. (D) shortens the list, but a wide tool is harder to choose and reaches more than the duty needs. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [22.4 Which tools can the worker see, and where does each call run?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/tools-and-where-each-call-runs/)

**10. D.** 40 calls over MCP add 20 seconds, so the duty would need 35. The chat app is outside the worker's program, so staff need MCP. (A) is simpler, and it is right when a duty makes few calls. Here it misses the 30 seconds. (B) helps when many users come at once. The calls of one duty still wait for each other. (C) would cut off the staff. A chat app can't call a function inside another program. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [Your design call: how each runtime receives tools and skills](#your-design-call-how-each-runtime-receives-tools-and-skills)

**11. D.** Since May, `find_room` no longer finds beds, but its text still says so. The model believes it. (A) would call a wrong choice right. `find_room` returns no bed. (B) is good advice for a thin description. This one is clear, and the other one would still promise beds. (C) is right when one tool can do both jobs. Since May, the hostel has two. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/)

**12. B.** The shop is part of the question, not a right. The company still comes from the sign-in, and the check keeps the call inside it. (A) is the rule for the company. The sign-in doesn't say which of the nine shops a person means now. (C) copies one tool nine times, and each repair has to be made nine times too. (D) is a guess. A person who asks about another shop would get a wrong slot. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [The architecture](#the-architecture)

**13. A.** The new runtime can call tools, and code in a tool gives the exact weight on both runtimes. (B) is right for a runtime that can run scripts. Here the file would arrive and never run. (C) is the last way, when neither a tool nor a script can do the job. (D) is right for a rough number. Here the weight must be exact, and a model can miscalculate. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [23.6 Which parts of my plugin can a hosted worker use?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/what-travels/)

**14. D.** Only this copy follows the rule that is in force. The two others agree with each other because both are older than the rule. (A) is useful when two rules are in force. Here one of the numbers is simply out of date. (B) agrees with the report, but both count a visit that the rule no longer counts. (C) keeps the three answers alive, and the model has to pick one of them. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [The work, in order](#the-work-in-order)

**15. A.** The list is the same for everybody, so a shared copy can't show one firm something of another. It is built once, not 3,000 times a day. (B) makes every firm wait two seconds for a list that hasn't changed. (C) is right when a list depends on who asks. Here most private copies would be used only once. (D) would tell every firm who the other customers are. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [The architecture](#the-architecture)

</details>

## Submission checklist

- [ ] `src/tools/registry.ts` is the only definition of every tool, with both exposures generated from it
- [ ] Skills in `skills/` with version and KSoR source, served through Skills over MCP
- [ ] The exposure contract test passes, and the drift experiment is shown in `NOTES.md`
- [ ] `NOTES.md` lists which runtimes load skills natively today, each with its doc link
- [ ] **Tenant isolation:** a per-company skill is listed and served only to that company, and the trusted context on each exposure comes from identity, not arguments; the cross-tenant suite passes on `bricks-step-06`
- [ ] **Evals:** the `tool-choice` suite run through both exposures, with matching scores or every difference explained, and the gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-06-done` and pushed

## References

- Book: [Chapter 16, Skills and Plugins](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/), [Chapter 17, Building Connectors](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/)
- Part I [step 10, Skills over MCP](https://github.com/panaversity/learn-mcp/tree/main/step-10-skills-over-mcp)

---

[← Step 5: The Output Contract](../step-05-the-output-contract/) · [Roadmap](../README.md#roadmap) · [Step 7: Records Outside the Runtime →](../step-07-records-outside-the-runtime/)
