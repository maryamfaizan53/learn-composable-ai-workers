# Step 03 notes

Hours: 3

## Where the traces go today (Claude's findings, 28 December 2026)

Read from the code at the start of this step. Nothing was changed for it.

- **The deployed worker writes no spans.** Step 2's spans are built in one place, `evals/adapters/pi-durable.ts`, and only while an eval runs. `--traces` writes them to `traces/`, which git ignores.
- **The worker writes log lines instead,** with `console.log`: counts, statuses and error names. Only the `free` mode turns on Cloudflare's own logs (`observability: { enabled: true }` in `cloudflare.config.ts`).
- **The runtime keeps things my spans don't have.** Pi stores each conversation in its Durable Object: the prompts, the answers and the tool results. Those hold customer data, so they stay out of the spans.
- **No span names its task yet.** `bricks.case_id` is empty on all 666 spans of the reference day, so the 07:30, 08:00 and 08:30 wakes can't be linked. `explainCase` needs it.
- **One size, measured on scripted answers:** the whole reference day of one company is 63 runs, 666 spans and about 0.29 MB as JSON.

What could carry a secret or personal data:

| Where | Why |
| --- | --- |
| `bricks.event_id`, `bricks.case_id` | They hold source IDs, such as `sb-doc-mf-2291`. A real mail or bank ID could name a person |
| `bricks.user_id` | The worker's own ID today. In a request from a person it is that person's ID |
| `error.type` | A name only today. It must never become the error's message, which can quote a value |
| `gen_ai.request.model`, `gen_ai.tool.name` | Safe while they are names from our own lists |
| Log line of the browser (`path`) | A portal's path can hold an account or invoice number |
| Log lines in `src/auth/better-auth.ts` | They print the error's message, which can quote a database value |

## Three explanations, from the traces alone

The commands need no key and call no model. My answers, 2 January 2027. It took me 2 minutes for all three together.

1. **Why did the decision change at 08:30?** "Bank mein `sb-bank-row-oven-repair` event aaya, yani Rs 60,000 oven repair debit record hua. 08:00 par faisla model ne kiya tha, lekin 08:30 par worker ne updated balance aur rules dobara check kiye; is liye `decided by` model se recheck ho gaya aur purana option revise hua." And: "Nadia ko batane ka faisla code ne kiya."
2. **What did it do at 08:01?** "Worker ne koi source nahi parha aur model se bhi nahi poocha. Us ne pehchana ke yeh email pehle process ho chuki hai, is liye duplicate task nahi banaya. Line ka aakhri lafz `duplicates` hai."
3. **Why did it stay quiet on the quiet day?**
   - "Pehli receipt: `never-mention`, faisla pre-rule ne kiya; model call nahi hui."
   - "Doosri receipt: `never-mention`, faisla pre-rule ne kiya; model call nahi hui."
   - "Metro Flour delivery note: `never-mention`, faisla model ne kiya; model call hui, lekin alert ki zaroorat nahi samjhi."

| Question | Command |
| --- | --- |
| Why did it change its mind at 08:30, and what did it do at 08:01? | `npm run traces -- --why metro-flour-terms` |
| Why did it say nothing on a quiet day? | `npm run traces -- --quiet quiet-monday` |

## Proofs (Claude ran these, 28 December 2026, scripted answers)

- **A broken exporter changes nothing.** The case `obs-exporter-broken` makes every write fail for the whole reference day. The tasks, alerts and drafts are the same as on the normal day, the failures are counted, and the missing-trace alert fires.
- **A missed brief is noticed.** The case `obs-brief-skipped` leaves out the 07:30 run. The missed-duty alert fires once and not again 15 minutes later.
- **Nothing private leaves.** A made-up key, email and private name are put into the attributes. They are in the raw spans and in none of the stored lines (`test/observability/policy-and-redaction.test.ts`).
- **One company can't read another's.** An owner who asks for another company, or for another company's case ID, gets nothing of it. Tested locally, on a test database. Not yet tried on a deployed `bricks-step-03`.

**Not proven yet:** nothing is deployed, so Cloudflare's real log store, its query API and the WhatsApp alert have only been tested against a stand-in.

One limit: a run that changes several tasks names only the first of them in its trace.

## Decisions

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| Where the traces are stored | (a) Cloudflare's own system; (b) my own database; (c) an outside observability product | "Cloudflare ka system". Why: "Main Cloudflare ka tracing system is liye use karungi kyun ke worker pehle se Cloudflare par hai aur separate system maintain nahi karna parega." | "Agar future mein zyada retention ya detailed monitoring chahiye hui to Neon ya kisi external tracing system ko consider karungi." | Me |
| Share of ordinary runs kept | from 0 to 100 percent; errors, refusals, safety cases and runs that acted are always kept | "ok 100% rakhein" (I asked for a recommendation first). Why: "Main har run ka trace rakhna chahti hun taake koi bhi error miss na ho aur debugging asaan rahe." | "Agar future mein traces ki wajah se cost ya storage ka issue hua to low-risk runs ke liye sampling consider karungi, lekin financial runs ke traces 100% rakhungi." | Me |
| How long each data class is kept | one number of days for each kind of run | "2,3 din", then "din brha dain". On 29 December 2026: "7 din sab runs ke liye theek hain kyun ke Cloudflare ka system is se zyada nahi rakhta" | "Abhi mere liye 7 din ka record kaafi hai. Lekin agar future mein financial audit ya kisi dispute ke liye purana record chahiye hua, to main financial traces Neon mein zyada arsay ke liye store karungi." | Me |
| Two SLOs and their thresholds | brief on time, every run has a trace, time from event to decision, cost per company, or another | "subah ka brief waqt par" and "har run ka trace mila". For the traces, on 29 December 2026: "ek bhi run ka trace na mile TO ALERT AJAI warna trace karna mushkil hota hai". For the brief: "Morning brief agar 15 minute late ho to alert aa jana chahiye, kyun ke dukandar ko apne din ki planning ke liye waqt par brief milna zaroori hai." | Traces: "Agar future mein temporary trace delivery failures ke liye reliable retry aur recovery mechanism ho, to main alert se pehle retry ka option consider karungi." Brief: "Agar future mein dukandar ki timing ya business requirements change hoti hain, to main 15 minute ki limit bhi uske hisaab se adjust karungi." | Me |
| Who is alerted, and where | (a) me on WhatsApp; (b) me by email; (c) both; (d) somebody else too | (a). "Sirf mujhe WhatsApp par alert aur ek log line, taake masla foran pata chale aur record bhi rahe." (30 December 2026) | One line for the whole step, under this table | Me |
| How long before a missing trace is an alert | (a) 5 minutes; (b) 10; (c) 30 | (b). "10 minute, taake chhoti delay par jhoota alert na aaye aur asal masla bhi zyada der chhupa na rahe." (30 December 2026) | One line for the whole step, under this table | Me |

**What would change my mind, for the whole step:** "Agar 10 minute ki limit par baar baar jhoote alerts aayen ya asal masla late pata chale, to timing badlungi." (30 December 2026)

### Where the values are

Both are in `src/observability/policy.ts`: 10 minutes for a missing trace, and my WhatsApp number with a log line for an alert. The build already did both, and I confirmed them on 30 December 2026.

The watch now looks one minute after each wake (07:46), not ten, so that a brief which is 15 minutes late is told at once. The change is in every step from 3 on.

### Claude's challenge to these choices

Questions for me, not answers.

- Anyone with access to the Cloudflare account can see every company's traces in the dashboard, and Cloudflare doesn't tell my worker who looked. My `/admin/traces` writes down who read and why, but the dashboard goes round it. Who has that access, and what do I tell a customer's security reviewer?
- When a customer leaves, their traces stay up to 7 days, because this store can't delete one company's lines. Can my contract say that?
- With 100 percent kept, what happens at ten times the companies? The free plan takes 0.5 GB of log lines a day, and the scripted reference day is about 0.29 MB for one company.
- A trace is written on the same system that runs the worker. If Cloudflare is down, the worker, its traces and the watch are down together. Who notices?

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: Pehle deployed worker sirf log lines likhta tha, proper traces nahi. Mujhe samajh aaya ke quiet run ka record bhi zaroori hai.
> * Hard: Pehle maine 2 se 3 din ka data rakhne ka socha tha, lekin baad mein 7 din ka faisla kiya. Tasks ke IDs missing hone ki wajah se related events ko connect karna bhi mushkil tha.
> * Next on my own: Main OpenTelemetry mein spans aur traces ke bare mein parhungi.

## After the live run of 2 January 2027

`run.md` and `trace.png` were made before one fix in `src/duties/bills.ts`, and the day wasn't run live again here. Step 07's live run showed the fault: when no "ask the supplier" option was kept at 08:00, the 08:30 draft was addressed to the word "supplier". The worker now reads the sender again from the message that opened the task. The test is R17 in `test/evals/resume.test.ts`. Claude made the fix and wrote this note.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
