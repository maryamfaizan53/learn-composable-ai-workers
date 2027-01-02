# Step 06 notes

Hours: 4

## Where the tools and skills were defined (Claude's findings, 28 and 29 December 2026)

| What | Copies before | Now |
| --- | --- | --- |
| The credit book's tools | `src/tools/udhaar.ts`, `src/pi/udhaar-worker.ts` and `src/mcp/server.ts`, with different words for the same tool | `src/tools/book.ts` |
| Inbox, month's close, shop rules | `src/inbox/mcp.ts` and `src/mcp/server.ts` | `src/tools/inbox.ts`, `close.ts`, `shop-rules.ts` |
| The four source tools | `src/duties/level0.ts` | `src/tools/sources.ts` |
| The five computer tools | `src/computer/surface.ts` | `src/tools/computer.ts` |
| `count_entries_today` | `src/pi/worker.ts` and `src/openai/worker.ts` | `src/tools/entries.ts` |
| The guide to the credit book | A string in `src/skills/shared.ts` | `skills/using-ledger-desk/SKILL.md` |
| Business or personal (draft) | Outside this repo, copied into a string | `skills/business-or-personal/SKILL.md` |
| How to prepare the close | A prompt in `scripts/computer.ts` | `skills/month-end-close/SKILL.md` (draft) |

What an MCP client sees didn't change: the names, descriptions, input schemas, hints and screens of all 17 tools were compared before and after, and are the same.

Two copies stay on purpose. `src/models/qualify.ts` holds an exam question, and the models' recorded answers were given to exactly those words. `sources/` stands in for somebody else's MCP server, which has words of its own.

## Which runtimes read `SKILL.md` themselves (read 29 December 2026)

| Runtime | Skills | Its docs |
| --- | --- | --- |
| Claude Agent SDK | Yes, from files on disk (`.claude/skills/`). There is no way to register one in code | [Skills in the SDK](https://code.claude.com/docs/en/agent-sdk/skills) |
| Claude Managed Agents | Yes, but each skill is uploaded to the workspace first and attached by its ID and version | [Skills](https://platform.claude.com/docs/en/managed-agents/skills) |
| OpenAI Agents SDK 0.23.2 | Only through the shell tool: a local folder, or a hosted container | [Skills with the shell tool](https://developers.openai.com/api/docs/guides/tools-skills) |
| Pi Durable 1.8.0 | Its README names no skill support, so it uses our `load_skill` tool | The README in `node_modules/@earendil-works/pi-durable/` |

An uploaded skill or a file on disk is the same for every company in that workspace or folder. A company's own rules must not go that way unless each company has its own.

## Proofs (Claude ran these on 29 December 2026, scripted answers)

- **The exposure test** (`test/contract/exposures.test.ts`) compares every tool and skill on both exposures. On its first run it found a real difference: the schema of `inbox_act` said `"type": "object"` over MCP and not in process.
- **`authorize` runs first** for every tool, on both exposures. After a no, the handler touches nothing. The one exception is `stop_computer`: the no is written down and the computer still stops.
- **The whole test suite:** 1,456 passed, 27 skipped, before the architecture rule below. The type check passes.
- **Evals:** 52 of 52 cases pass, one run each. The 12 new ones are `tool-choice`, and each runs with the tools in process and over MCP. Both scored 12 of 12, with no case that differs.
- **The older live recording** of the MCP tools (64 requests to one model) still fits the tool list: 60 of 64, as the recording scored, and my gate is 90 percent.
- **The architecture check** now fails on a tool defined outside `src/tools/`, and on a handler run without `authorize`. Three such lines are planted by its tests, which pass (94).

### The drift experiment

One word changed in the registry, and both exposures changed. Then it was put back.

```text
in process: DRIFT TEST. Calendar entries: payment runs, close deadlines, the owner's own entries.
over MCP:   DRIFT TEST. Calendar entries: payment runs, close deadlines, the owner's own entries.
```

Then a description was changed in the MCP exposure alone, and the exposure test failed. That was put back too.

### A mistake found on the way

The tenant envelope of step 04 refused a company ID with capital letters, and Better Auth makes such IDs. A shop that really signed up would have been refused. It is fixed in steps 04, 05 and 06, with a test. The worker's own identity, its browser list and its computer still accept small letters only, so a shop that signs up can't use those parts yet.

**Not proven yet**

- **No live model has chosen a tool in this suite.** The scripted answers prove the two paths and the scorer, not a choice.
- On WhatsApp the model now reads the same tool descriptions as an MCP client. They are longer, and one names a tool that WhatsApp doesn't offer. That needs a live check.
- The knowledge documents that the skills name (`ksor_document`) aren't in the KSoR yet. Step 07 is about that.
- `business-or-personal` still waits for an accountant, and `month-end-close` for my yes. Neither is served.
- Nothing is deployed, there is no Neon branch `bricks-step-06`, and the cross-tenant suite ran on a local test database. The three runs of each case (`--k 3`) weren't repeated.
- The gate passes on GitHub since 2 January 2027, with my sealed days, on scripted answers. The live baseline of step 02 isn't made yet.

## Decisions

My design call, decided on 30 December 2026 from a list of options Claude wrote.

| Runtime | Tools: over MCP or in process | Skills: native or over MCP | Why, and what would change it | Who |
| --- | --- | --- | --- | --- |
| Pi Durable | In process | `load_skill`, or over MCP | "(a) aur (d) Pi Durable mein tools in-process aur skills MCP ya load_skill se, kyun ke registry aur authorization ek hi rehni chahiye." (30 December 2026) | Me |
| OpenAI Agents SDK | In process | From the shared source | "(a) aur (d) OpenAI Agents SDK mein bhi tools in-process aur skills shared source se load karungi, taake business logic alag na ho." (30 December 2026) | Me |
| Claude Agent SDK | In process | From the shared source | "(a) aur (d) Claude Agent SDK mein bhi yahi tareeqa rakhungi, taake runtime badalne se worker ke rules na badlein." (30 December 2026) | Me |
| Claude Managed Agents | As step 13's adapter does | From the shared source | "Claude Managed Agents ka adapter step 13 ke mutabiq rahega. Skills aur tools ke rules common source se hi aayenge." (30 December 2026) | Me |

**What would change my mind, for the whole step:** "Agar kisi runtime par tools ya skills same tarah kaam na karein, to unka raasta badlungi." (30 December 2026)

### Provisional, Claude's, so the build could go on

Where the table above now holds my own choice (30 December 2026), my choice counts and this value matches it. The other values here are still Claude's.

| What | Value now | Where to change it |
| --- | --- | --- |
| Pi Durable's tools | In process | `expose` in `src/duties/level0.ts`; `src/tools/over-mcp.ts` is the other way |
| Pi Durable's skills | A `load_skill` tool. The model is told only each skill's name and when to use it | `src/tools/skills.ts` |
| Contract 1.1.0 | Names the inbox tools and `load_skill`, because every tool now asks the contract. Nobody may do more than before | `manifests/contracts/` |
| Manifest 1.2.0 | Three duties may load a skill | `manifests/` |

### Claude's challenge to these choices

Questions for me, not answers.

- Over MCP the company comes from a verified token, and in process from the code that calls. On each path, what would someone have to steal or change to be taken for another company?
- If a hosted runtime reaches my tools over the internet, what happens to a duty's run when that connection is down for ten minutes at 07:30?
- Who is told when a skill I uploaded somewhere is older than the one in this folder?
- A model must choose to load a skill. What in the shop's rules is too important to depend on that choice?

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Tool ka description bhi model ko instructions dene ka kaam karta hai. Is liye us ke words bhi important hain.
> * Hard: Tools ko match karte waqt company ID ki ek purani problem mili. Capital letters ki wajah se valid shop reject ho sakti thi.
> * Next on my own: Main MCP specification parhungi taake tools ke connection ko behtar samajh sakun.

## After the live run of 2 January 2027

`run.md` and `trace.png` were made before one fix in `src/duties/bills.ts`, and the day wasn't run live again here. Step 07's live run showed the fault: when no "ask the supplier" option was kept at 08:00, the 08:30 draft was addressed to the word "supplier". The worker now reads the sender again from the message that opened the task. The test is R17 in `test/evals/resume.test.ts`. Claude made the fix and wrote this note.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
