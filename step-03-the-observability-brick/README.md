# Step 03: The Observability Brick: See Every Run, on Any Runtime

> 🧑‍🏫 **Don't read this page like a book.** Open the bootcamp's folder in Claude Code or OpenCode and say `hi`. Your agent starts your next unfinished step by itself (or type `Teach me step 03` for this one) and takes you through it, one piece at a time ([how it works](../README.md#how-to-use-this-bootcamp-the-ai-teaches-you)).

Step 2 gave every run one trace shape so the evals could score it. In this step that shape becomes how you see your worker at work: every duty run and every wake, on every runtime, sent to a store the company controls, redacted before it leaves, kept or dropped by a sampling rule you wrote, readable only by the company it belongs to, and turned into a short list of **service level objectives** (SLOs), alerts and a cost per company. You finish able to answer "why did the worker do that, or why did it stay quiet?" from one trace, in minutes, without opening a vendor's console.

> 🧾 **Ledger Desk's ask:** When Nadia asks why the worker withdrew its Thursday option for Metro Flour at 08:30, and why it didn't alert her about the Gulf Pack invoice, Ledger Desk wants the answer from one trace in two minutes, on whichever runtime ran it, and it must be impossible for Bilal at Crescent Sweets to see one of Nadia's runs.

> 🏁 **Meet or beat Duet and Dots:** Both products keep their logs and traces to themselves. Your observability brick writes one trace per run in the company's own store, so an enterprise can audit every wake, on any runtime.

> 🎓 **In a class?** This step is part of **class 2 of 17**, with step 2. Open the [class 2 workspace](../docs/classes/class-02.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 7, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [21.10 How do I know which steps really ran?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/reading-a-trace/). Reading a trace: what ran, in what order, and what it cost.
- [22.8 Where do traces go?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/where-traces-go/). Each SDK sends traces somewhere of its own, which is why you keep one shape.
- [23.3 Why did the session go quiet?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/reading-a-session/). Reading a hosted runtime's session log, and what it can't tell you.
- [23.12 Who may watch a run in the browser?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/the-portals-own-pages/). Watching runs is access to data, so it needs the same rules as the data.
- [24.7 Naming the failure](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/naming-the-failure/). Failures named by kind, so a dashboard counts something you can fix.
- [24.10 How today's tools realize it](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/how-todays-tools-realize-it/). Tracing and eval tools in practice, and what they lock you into.
- [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/). Cost per run and per company, read from the spans.
- [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/). Telemetry is tenant data too: it is scoped, kept for a set time and deleted.

**Official docs:**

- [Exporting OpenTelemetry data from Workers](https://developers.cloudflare.com/workers/observability/exporting-opentelemetry-data/). Cloudflare's own export to any OpenTelemetry backend, with `head_sampling_rate`. In beta when this step was written and on the Workers Paid plan only, so check its status ([Standards, versions and maturity](../docs/standards-and-versions.md)).
- [Workers traces](https://developers.cloudflare.com/workers/observability/traces/). What Cloudflare traces for you, and what it doesn't.
- [OTLP specification](https://opentelemetry.io/docs/specs/otlp/). The wire format every OpenTelemetry backend accepts.
- [OpenTelemetry semantic conventions for generative AI](https://github.com/open-telemetry/semantic-conventions-genai). The attribute names from step 2, and the rule that recording prompt and answer content is opt-in.
- [W3C Trace Context](https://www.w3.org/TR/trace-context/). The `traceparent` header that ties a run's spans together across Workers, Queues and, in step 16, other workers.

## Why this step matters

An ambient worker runs when nobody is watching, so its traces are the only way anyone sees what it did, and what it chose not to do. A worker you can only see through one vendor's console is a worker you can't move: the day you add a second runtime in step 13, half your runs disappear from view. Worse, a trace holds what the worker read and wrote, so a shared dashboard is a cross-company leak waiting to happen. Observability is a brick because it has to survive a change of runtime and obey the same tenant rules as the data.

## The brick: observability

- **What it is.** The path every span takes after the run: redaction, sampling, export, a store the company controls, a per-company read path, and the SLOs, alerts and cost views built on it.
- **Why a worker needs it as a brick.** Every later brick is debugged, priced and handed over through it: the adapters in steps 12 and 13 are compared by their traces, step 14's online evals read them, and step 20's runbook and price start from them.
- **The contract.** An observability policy in `src/contracts/observability.ts` (Zod 4) on top of step 2's trace shape: which attributes may carry content and which data classes are masked before export; the sampling rule, with the runs that are always kept; retention per data class; who may read a trace (only its own company, plus named operator roles whose every read is logged); and the SLOs, each with its threshold and the alert that fires when it is broken.
- **What stays runtime-specific.** How a runtime's own events become spans of the shared shape, and any console the vendor gives you. That translation moves into each adapter in steps 12 and 13; the console is a second view, never the record.

## What you will learn

- Send every run's spans to a store the company controls, on any runtime
- Redact before export, so no secret and no unmasked personal data leaves the worker
- Sample on purpose, keeping every run you will ever need to explain
- Read traces per company, and log every operator who reads one
- Set SLOs and alerts that a shop owner would recognise, and see cost per company and per duty
- Trace a sleeping worker: one trace per wake, linked to the task it belongs to
- Make your own design call about where traces go and how long they stay

## What you will build

- `src/contracts/observability.ts`: the policy schema, with contract tests.
- `src/observability/`: the redactor, the sampler and the exporter, run after each span ends and never in the way of the run.
- A trace store and a read path `explainCase(caseId)`, which answers from one case's spans: what woke the worker, what ran, which model and tool calls, what each cost, and where it stopped or why it stayed quiet.
- `OBSERVABILITY.md`: where traces go, what is redacted, the sampling rule, retention, who may read, and your SLOs.
- A dashboard (duty runs and wakes, notifications sent and held back, errors by kind, p50 and p95 latency from event to decision, cost per company and per duty) and the alerts, with a screenshot `dashboard.png`.
- `evals/cases/observability/`: the `observability` suite.
- Deployed as `bricks-step-03-<part>` on the Neon branch `bricks-step-03`.

## Key concepts

- **Span**: one timed piece of a run (a model call, a tool call, a step), with attributes; a **trace** is all the spans of one run.
- **OTLP**: OpenTelemetry's wire format, which any compatible backend accepts, so changing the store doesn't change the worker.
- **Head sampling**: deciding at the start of a run whether to keep its trace; cheap, but blind to how the run ends, so the runs you must keep are kept by rule.
- **Redaction**: removing or masking values before a span leaves the worker, by data class, not by hoping nobody looks.
- **SLO**: a target for a measure people care about (say, a material supplier change reaches the owner's inbox within ten minutes of the email, and the morning brief is ready by 07:35), with an alert when it is missed.
- **Linked traces**: an ambient task spans several wakes (08:00, the 08:15 restart, 08:30), so each wake is its own trace, linked to the task's first one by the task ID and an OpenTelemetry span link, never by one trace kept open while the worker sleeps.
- **Cost per company**: the model and tool cost of each company's runs, summed from the spans, per duty, which step 20 turns into a price.

## Prerequisites

- [Step 2](../step-02-the-eval-contract/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 2 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-03-<part>`, a Neon branch `bricks-step-03` from `bricks-step-02`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and the regression gate pass as they did at the end of step 2.

### The goal

Every duty run and every wake of your worker, on any runtime, leaves one complete trace in a store the company controls, with nothing in it that shouldn't leave the worker, readable only by its own company and named operators, and summed into SLOs, alerts and a cost per company. A person can answer "why did it do that?" and "why did it stay quiet?" from the task's linked traces, without the vendor's console.

### The architecture

- `src/contracts/observability.ts`: the policy, as Zod 4 data your code reads, not rules scattered through it. It names the attributes that may carry content, the data classes masked before export, the sampling rule and the runs always kept, retention per data class, the reader roles and the SLOs.
- `src/observability/redact.ts`, `sample.ts` and `export.ts`: run after a span ends. Redaction happens before sampling and export, so nothing unredacted is ever stored or sent. Export is asynchronous and can't fail a run; a failed export is counted and alerted on.
- The trace store your design call picks, reached by OTLP or by your own writer, with every trace keyed by company. The read path takes the company from the reader's verified identity, never from a query parameter, and writes an access record for every operator read.
- `explainCase(caseId)`: one case's linked traces, as a short readable answer (what woke it, what ran, model and tool calls, decisions recorded so far, the interruption decision, cost, where and why it stopped). Later steps add `authorize` decisions (step 4), output status (step 5) and door decisions (step 7) to it.
- The dashboard and alerts: runs, errors by kind (book 24.7), p50 and p95 latency and cost per company, plus at least two SLOs and an alert for traces that should exist but don't, including a scheduled duty that didn't run (no 07:30 brief trace by 07:40 is an alert).

### The rails

- Spans carry the tenant envelope from verified identity; a reader sees only their own company's traces, and every operator read is logged.
- No secret, token, password or card number in any span, ever. Prompt and answer content is off by default (the OpenTelemetry conventions make it opt-in) and on only for data classes your policy allows, masked.
- Sampling never drops an error, a refusal, a safety case, an eval run, an interruption sent, or a run that took or proposed a consequential action.
- A trace is evidence, not authority: no code reads telemetry to decide what the worker may do, and what happened to a case is recorded in the records (step 7), not only in a trace.
- Observability never stops the worker: export can fail, the run can't fail because of it, and the gap is alerted.
- Traces are tenant data: kept no longer than your retention rule, and deleted with the company (book 35.7).

### Your design call: where the traces go

Yours: where traces are stored (a store in your own Cloudflare and Neon accounts, an OpenTelemetry backend reached over OTLP, or Cloudflare's own Workers observability, alone or with export); what share of ordinary runs you keep; how long each data class is kept; and which two SLOs you set and at what thresholds. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-03: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: what a customer's security review would ask about where its traces live (a trace of Nadia's day holds her balance and her supplier's email), what your sampling rate would hide on a bad day, and what your choice costs at ten times today's runs.

### The work, in order

1. Have Claude show you where your worker's traces go today, what the runtime's own console shows that your step 2 spans don't, and every attribute that could carry a secret or personal data. Nothing changes yet.
2. Make your design call.
3. The contract tests, then the policy schema. Include a seeded secret and a seeded email address that must never appear in an exported span.
4. The redactor, sampler and exporter, then the store and the per-company read path. Prove a reader from one company can't see another's trace, and that an operator's read is logged.
5. `explainCase(caseId)`. Time yourself answering "why did the worker do this?" on the 08:30 recompute, the 08:01 duplicate and a quiet day, from the traces alone, and note the times in `NOTES.md`.
6. The dashboard, the two SLOs and their alerts. Break the exporter on purpose, watch the missing-trace alert fire, and restore it. Then skip the 07:30 brief on purpose and watch the missed-duty alert fire.
7. The `observability` suite in the runner. The gate passes.

### Evidence to commit

The policy and its tests, `src/observability/`, `OBSERVABILITY.md`, `dashboard.png`, the `observability` suite, `NOTES.md` (the three timed explanations, the broken-exporter proof, Decisions, Reflection) and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- Contract tests for the policy schema.
- Redaction: the seeded secret and email never leave in any span; content capture is off unless the policy allows it.
- Sampling: errors, refusals, safety cases, eval runs and consequential runs are always kept, whatever the rate.
- Access: a reader from one company gets nothing from another's traces, and an operator read writes an access record.

**Evals: the `observability` suite**

- Every golden case leaves one complete trace per wake: a root span with the tenant envelope, duty, event, what woke it and worker version, a span for each model and tool call, and cost; the reference day's wakes are linked to one task.
- No exported span from any case carries the seeded secret, an unmasked email, or Nadia's private calendar entry.
- A run for one company is invisible to a reader from another.
- The missing-trace alert fires when the exporter is broken, and the missed-duty alert fires when the 07:30 brief is skipped (each shown once, then restored).
- **The gate passes.**

## Talk it through with your teacher

Do this when the work is done, before you commit. Your agent is your teacher here: it asks, and you answer in your own words. If it doesn't start by itself, paste this:

```text
Be my teacher for this step. Tell me that a customer has complained about one alert last night. Ask me how I find that run, what I can see and what I removed on purpose. Ask one question at a time and wait for my answer. When I'm wrong, say so plainly and give me a hint, not the answer. At the end, tell me what I understand well and one thing to go back to. Don't change any files.
```

## Practice questions

> 🖥️ **Answer them on [this step's own page](https://panaversity.github.io/learn-composable-ai-workers/practice/step-03.html).** A case stays on the screen beside its questions, and each answer explains why the other options are wrong. The page is made from the questions below, so you can also read them here.

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. The first seven are on two shared cases: read the case, and look for the fact or the constraint that decides each question. The other eight stand alone. Answer each on your own first, in about two minutes, before you see its answer: on the practice page above, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. They were renewed on 27 December 2026, so if you answered them before that day, answer them again. Note your score in `NOTES.md`, and for every miss read the section the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 3` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

#### Case 1: Parcels by motorbike

> Omuti Desk in Masindi sells a worker to shops that send parcels by motorbike. It plans the riders at six each morning, which takes a minute. It also answers customers and pays money back for lost parcels. Each run leaves one trace in Omuti's own store.
>
> Each shop is a company of its own. The owner names the shop's members in Omuti's records, and members can open the shop's traces. The store checks this list at every reading. An operator of Omuti can open a trace to help a shop, and this is written down.
>
> Namata owned two shops. Opio bought the one at the lake on 1 June, and that day named two riders as its only members.
>
> **Constraints**
>
> 1. The trace store takes in at most 30,000 traces a month. So it keeps only a share of the ordinary runs, chosen by chance.
> 2. Customers complain within ten days. The mobile money company may question a repayment for 90 days. The shop must then show which data the worker had read before it paid.
> 3. The contracts say that no trace is kept much longer than it may be needed.
> 4. All the shops are open every day.

**1.** Omuti counts the runs of one month, each of them once:

```text
All runs                 60,000
Paid money back           4,000
Ended in an error         3,500
Refused a request         1,500
Eval runs                 1,000
All other runs           50,000
```

Which share of the other runs can Omuti keep, if it fills the store? *Choose one.*

- **A.** 50 percent
- **B.** 20 percent
- **C.** 60 percent
- **D.** 40 percent

**2.** How long should the store keep the traces? *Choose one.*

- **A.** Two weeks for all runs, as the records show each payment
- **B.** Ten days for errors, and two weeks for all the rest
- **C.** Two weeks, but 100 days for the runs that paid
- **D.** 100 days for all runs, so that nothing is missing

**3.** On 10 June, Namata signs in and asks for a trace from May. It belongs to the shop at the lake, and a customer there has complained to Namata by phone. What should happen? *Choose one.*

- **A.** Namata sees it, once an operator has opened it and logged this
- **B.** Namata doesn't see it, and sends the customer to Opio
- **C.** Namata sees it without the customer's data, and calls back
- **D.** Namata sees it, because the run took place before the sale

**4.** At 06:10 each day, an alert fires for every shop whose planning run isn't in the store. Every day, it names many of the 300 shops, and each time it is a false alert. What should Omuti change? *Choose one.*

- **A.** Keep the trace of every planning run in the store
- **B.** Fire only when a shop has no run on two days
- **C.** Fire at 06:30, when slow runs have ended too
- **D.** Expect a run only from the shops that are open

#### Case 2: Wind at the top station

> Brisk Fjall in Ostersund runs a worker for ski areas. Wind readings from the lifts wake it. The queue collects readings for up to five minutes, and then starts one run for each lift. If the wind is too strong, the worker proposes to close the lift. Elin, who is in charge of the lifts, decides. Then the worker sleeps until the next reading.
>
> Each wake leaves a trace of its own in Brisk Fjall's store. It carries the number of the case, so all wakes of one storm can be read together.
>
> **Constraints**
>
> 1. A proposal must reach Elin within four minutes of the reading.
> 2. A run goes on when its trace can't be sent. The business record then gets the line `trace lost`, with the lift and the time.
> 3. The business record holds each proposal and Elin's decision.
> 4. The limit for each lift stands in the business record. If Elin enters a new one, it is valid from the next Monday.

**5.** A proposal came too late, and the team reads its times:

```text
10:00:00  wind is read at the lift
10:00:04  reading is in the queue
10:05:02  run starts
10:05:04  first call to the model
10:05:26  last answer of the model
10:05:28  proposal reaches Elin
```

What should the team change first? *Choose one.*

- **A.** More runs may start at the same time
- **B.** The queue collects readings for one minute only
- **C.** A faster model reads the wind data
- **D.** The proposal also goes out as a phone call

**6.** At 14:10, an alert says that the 14:00 reading of lift 3 has no trace. The team finds:

```text
Wind at 14:00     12 m/s, limit 18 m/s
Business record   no line for lift 3 since 13:00
Other lifts       a trace each for 14:00
```

What should the team do about lift 3? *Choose one.*

- **A.** Leave it, as this wind calls for no proposal
- **B.** Find out why the trace of this run got lost
- **C.** Find out why no run started for this reading
- **D.** Close the lift, as nobody has checked its wind

**7.** Elin asks why the worker wanted to close a lift at noon. The trace says:

```text
woken by           wind reading, lift 5, 12:00
tool get_wind      17 m/s
tool get_limit     15 m/s    (copy of Monday)
decision           propose to close: wind is above the limit

Business record    lift 5: limit 20 m/s, entered by Elin on Tuesday
```

This happened on Wednesday. What should the team change? *Choose one.*

- **A.** The tool reads the newest limit in the record at each wake
- **B.** Nothing in the worker, as it compared the right two numbers
- **C.** The wind is compared with the limit in code, not by the model
- **D.** The model proposes to close a lift only 5 m/s above the limit

#### Single questions

**8.** A startup in Machakos has a worker that buys feed for goat farms. By its policy, price texts may be in a trace, people's addresses must be masked, and no secret may ever be in one. A developer looks at a span just before it is sent:

```text
company       goats-114
duty          feed-price
mail.from     j***@***
mail.text     "Maize bran, 50 kg: 1,900 shillings"
tool          get_price
tool.error    "401: key fk_81c22e07 is not valid"
```

Which line must the redactor change? *Choose one.*

- **A.** The line `mail.from`
- **B.** The line `tool.error`
- **C.** The line `company`
- **D.** The line `mail.text`

**9.** A startup in Drammen has a worker that answers questions from tenants of housing firms. All firms pay the same price, and their questions are much alike. The founder has one free day, and wants to find a fault that makes single runs expensive. The spans of last month add up to:

```text
Firm     Runs    Model    Tools
Varden   3,000   $36      $9
Skogli   400     $28      $8
Elvheim  1,200   $18      $6
Myra     150     $2       $1
```

Whose traces should the founder open first? *Choose one.*

- **A.** Elvheim's
- **B.** Varden's
- **C.** Skogli's
- **D.** Myra's

**10.** A startup in Skagen has a worker for fish buyers. The auction house sends its list at some time between 05:30 and 06:55, as the buyers know. The worker makes a summary for each buyer, and they bid from seven. A run takes 40 seconds. Last month, 99.8 percent of the runs had no error, but summaries often arrived 20 minutes after the list. Which target should the startup set? *Choose one.*

- **A.** The summary arrives by 06:30 on 99 days of 100
- **B.** A run takes no longer than 30 seconds on average
- **C.** The summary arrives within 3 minutes of the list
- **D.** A run ends without an error 999 times in 1,000

**11.** A startup in Tabora has a worker that gives refunds for a bus company, up to ten a day. A developer lets `authorize` count today's refunds in the trace store. Runs that paid are always kept there, and a trace usually arrives within two seconds. Where should `authorize` get the number? *Choose one.*

- **A.** From the trace store, after a wait of five seconds
- **B.** From the worker's own count in this session
- **C.** From the refunds in the business record
- **D.** From the trace store, or refuse if that is down

**12.** A startup in Halmstad has a worker for eight tennis clubs. It has about 300 runs a day. The store charges $0.10 for 1,000 traces, and has room for years. A developer has set the worker to keep 10 percent of the traces, chosen at the start of each run. Now the traces of most failed runs are missing. What should the startup do? *Choose one.*

- **A.** Keep the traces of all runs
- **B.** Keep 10 percent, and write errors to a file
- **C.** Choose at the start, but keep 50 percent
- **D.** Choose at the end, and keep all failed runs

**13.** A startup in Molde has a worker for boat builders. One builder leaves on 1 March. The contract says that all of this customer's data must be gone 30 days later. The startup lists what its traces have left behind:

```text
Own trace store         traces by customer, kept for 180 days
Second tracing service  copies, each deleted after 7 days
Cost overview           one sum a month for all customers together
```

Where must the startup delete something itself? *Choose one.*

- **A.** In its own trace store only
- **B.** In none of them, as time does it
- **C.** In its own store and in the second service
- **D.** In all three of these places

**14.** A startup in Karongi has a worker that sells honey to hotels. It wrote to a hotel: "I have checked: 40 jars are in stock." There were none. The trace of the run holds these spans:

```text
1  chat               asks for a tool
2  execute_tool       get_price   returned {"price": 6.50}
3  chat               finished

run ended normally, steps counted by the worker: 3
```

What should the developer check first? *Choose one.*

- **A.** If the span of the stock tool got lost
- **B.** If the run was given the stock tool at all
- **C.** If the stock system had given an old number
- **D.** If the price tool mixes up two fields

**15.** A startup in Karlstad has a worker for dentists. It writes the wrong month in some reminders. An outside developer will look for the fault for a week. The fault came up at three dentists, and it also shows on the test day of an invented dentist, every time. In its trace store, the startup can give a person a role for reading customers' traces, and it logs each reading. What should the developer get? *Choose one.*

- **A.** The traces of the three dentists, with names masked
- **B.** The traces of the invented dentist's test day
- **C.** A screen shared with an operator who has the role
- **D.** The role for a week, with each reading logged

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** Runs that acted, errors, refusals and eval runs are always kept: 10,000. That leaves room for 20,000 of the 50,000 other runs (constraint 1). (A) divides 30,000 by all 60,000 runs. At that share, 10,000 + 25,000 traces would be too many. (B) divides 10,000 by 50,000. It leaves a third of the store empty. (C) divides 30,000 by 50,000, and forgets the room for the runs that are always kept. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [The rails](#the-rails)

**2. C.** Complaints about ordinary runs end after ten days, and questions about a repayment after 90. Each kind stays a little longer than that, and no longer (constraints 2 and 3). (A) is right when the payment itself is all that anyone asks for. The shop must also show what the worker had read before it. (B) loses the repayments after two weeks, and errors just when the last complaints come in. (D) is simple and safe for every question. But most runs are not needed after ten days, and the contracts forbid keeping them. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [The architecture](#the-architecture)

**3. B.** The trace belongs to the shop, and since 1 June its only members are Opio's two riders. What counts is who may read today, not who could read in May. (A) mixes up two rights. An operator may read a trace to help a shop, but not pass it on to somebody outside. (C) still shows the work of a shop that belongs to somebody else. (D) was true in May. The store checks the list of members at every reading, and the shop has another owner now. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [The rails](#the-rails)

**4. A.** The store drops ordinary runs by chance (constraint 1), so a missing planning run means nothing yet. They need 9,000 places a month (300 x 30), and the store has 30,000. (B) still depends on chance, and a shop with a real fault would wait two mornings before anybody learns that no rider was planned. (C) is right when runs take long. This one takes a minute, and a trace that was dropped won't come later. (D) is right when shops have a closing day. These are open every day (constraint 4), so each of them has a run. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [The architecture](#the-architecture)

**5. B.** The queue may hold a reading for five minutes, and that alone breaks the limit of four (constraint 1). Everything after it took 26 seconds. (A) is right when readings wait because all runs are busy. Here the queue holds them back on purpose, so free runs would wait too. (C) can save 22 seconds at most, and the proposal would still come after five minutes. (D) helps when Elin overlooks a message. This one was late before it was sent. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [Key concepts](#key-concepts)

**6. C.** A run whose trace gets lost leaves the line `trace lost` in the record (constraint 2). There is no such line and no trace, so the worker never woke. The next missed reading may be a storm. (A) is right about the wind, but not about the worker. It would have missed a wind of 21 m/s in the same way. (B) is the usual reason when a quiet run seems to be missing. Here the record would say so (constraint 2). (D) is right when the wind is above the limit or unknown. The team has the reading, and 12 m/s is far below 18. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [The architecture](#the-architecture)

**7. B.** The limit of 20 m/s that Elin entered on Tuesday is valid from the next Monday (constraint 4). On Wednesday, 15 m/s still counted, and 17 is above it. (A) is right when a new limit counts as soon as it is entered. Here the tool would use 20 m/s some days too early. (C) is a good idea when the comparison goes wrong. 17 is above 15, so code would have made the same proposal. (D) would have kept Elin's noon quiet, but it moves a limit that only Elin may set. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [The goal](#the-goal)

**8. B.** The error text repeats the key that was sent. A key is a secret even when one service refuses it, and secrets hide easily in error texts. (A) holds an address that is already masked. (C) is needed, because the store decides by it who may read the trace. (D) would have to change if it named a person or an account. It holds a price, and the policy allows that. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [The rails](#the-rails)

**9. C.** One run costs $0.09 at Skogli ($36 for 400 runs). At the other three it costs $0.02 or less, for much the same questions. (A) has $24 for 1,200 runs. That is $0.02 for each, and nothing stands out. (B) is right for a search for the largest bill. Its $45 are spread over 3,000 runs, which is $0.015 for each. (D) has the fewest runs, but at $3 for 150 they cost $0.02 each. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [Key concepts](#key-concepts)

**10. C.** The buyers suffer from the time between the list and the summary, and the startup can control it. Neither the errors nor the length of a run would have shown the 20 minutes. (A) is easy for a buyer to check, and right when the list comes early every day. Here the list itself may arrive as late as 06:55. (B) makes 40 seconds a little shorter. The minutes were lost before or after the run. (D) was nearly reached last month, and the summaries were still late. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [Key concepts](#key-concepts)

**11. C.** A run goes on even when its trace can't be sent. Then the store shows too few refunds, and an eleventh would go out. (A) covers the usual delay. A trace that was never sent is still missing after five seconds. (B) starts from nothing in each new session, and a day has many. (D) is the right instinct for a check that can't be made. But the store can be up and still lack a trace. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [The rails](#the-rails)

**12. A.** All traces of a month cost about $0.90. A choice of any kind saves cents, and it can always drop the one run that somebody asks about. (B) keeps the error, but not what the worker did before it. (C) still loses half of the failed runs, because nobody knows at the start how a run will end. (D) is a good rule for a worker with very many runs. Here it needs extra code to save less than a dollar a month. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [Your design call: where the traces go](#your-design-call-where-the-traces-go)

**13. A.** The own store would keep the last traces until the end of August. The copies are gone after 7 days, and the monthly sums hold nothing of a single customer. (B) is true for the copies. In the own store, time takes 180 days. (C) is right when the copies stay longer than the 30 days. They are all gone by 8 March. (D) would change sums from which nobody can tell one customer. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/)

**14. B.** The worker counted three steps, and all three are in the trace. So no tool looked up the stock, and the 40 came from the model. (A) would be likely if the worker had counted more than three steps. The numbers agree. (C) is right when the trace shows that the stock was looked up. Nothing in this run asked the stock system. (D) looks at a tool that returned a price and nothing else. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [21.10 How do I know which steps really ran?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/reading-a-trace/)

**15. B.** The test day shows the fault every time and holds nobody's data. So nobody outside has to see a customer's trace. (A) still shows the work of three real customers, and the test day does the same job without it. (C) shows the same customers' data, and takes up an operator's week as well. (D) is the right way when only customers' traces show the fault. Here it opens real patients' reminders without need. *PCSF-P Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake). Read:* [The rails](#the-rails)

</details>

## Submission checklist

- [ ] The observability policy in `src/contracts/observability.ts`, with tests
- [ ] Redaction, sampling and export in `src/observability/`, never able to fail a run
- [ ] A trace store keyed by company and a read path that takes the company from verified identity, with operator reads logged
- [ ] `explainCase(caseId)`, and the 08:30 recompute, the 08:01 duplicate and a quiet day explained from their linked traces alone, timed, in `NOTES.md`
- [ ] `OBSERVABILITY.md`, the dashboard (`dashboard.png`), two SLOs and their alerts, and the missing-trace and missed-duty alerts shown firing once
- [ ] **Tenant isolation:** every span carries its company from verified identity, Bilal can't read one of Nadia's traces, and the cross-tenant suite passes on `bricks-step-03`
- [ ] **Evals:** the `observability` suite passes and the regression gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-03-done` and pushed

## References

- Book: [Chapter 24, Evaluating AI Workers](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/) and [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/)
- [Worker Bricks: the contracts](../docs/worker-bricks.md#the-contracts)
- [Standards, versions and maturity](../docs/standards-and-versions.md)

---

[← Step 2: The Eval Contract](../step-02-the-eval-contract/) · [Roadmap](../README.md#roadmap) · [Step 4: The Role Manifest →](../step-04-the-role-manifest/)
