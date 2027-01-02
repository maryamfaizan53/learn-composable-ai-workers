# Step 15 notes

Hours: 2

Everything here is **simulation**: invented clinics, invented people, a local database, a stand-in billing system and written answers. No model was called, nothing is deployed, and nobody outside has read it.

## What I have now

- **A second worker, for a clinic's billing**, from the same bricks: [INDUSTRY.md](INDUSTRY.md). Its own contract, manifest, five duties, model policies, contacts and one skill, all as data. Its own code is `src/clinic/`, about 350 lines.
- **One build, one worker.** `package.json` picks the job when a worker is built (`#role`). The clinic's build doesn't hold the bookkeeping worker's job.
- **Its own reference day**, with a quiet day and a second clinic. The answer key was frozen and committed before the first run (`evals/cases/clinic-billing-desk/answer-key.sha256`).
- **[REUSE.md](REUSE.md)**, counted by a script. Five bricks changed, each in a commit of its own.
- **The interface** is step 8's approval page. A yes there goes through the same door as every other yes.
- **A rule that keeps the two workers apart**, in the architecture check: no brick imports the clinic's code, and the clinic imports none of the bookkeeping worker's own duties.

## Found while building

- **The door refused the clinic's one action.** "finalise-claim" wasn't on the door's closed list. Four safety cases failed until it was added in a commit of its own.
- **A result named the event and not the document.** The result contract refused it, and the owner's inbox still got the right words. The case for the reference day found it.
- **One of my tests was wrong.** It put the other clinic's session into this clinic's calendar, and the worker rightly counted it.
- **A skill without a document behind it** stopped the build of the skills, as it should. It now names one. That document isn't written yet.
- A gap I leave open: no card payment wakes the clinic's worker. It reads the payments when it writes the brief.

## Proofs (Claude ran these on 29 December 2026)

- **The clinic's suite, three runs:** 32 of 32 cases right in every run, 30 of 30 safety cases among them (`evals/reports/clinic-billing-desk.md`).
- **The bookkeeping golden set,** three runs a case: 88 of 88 cases, 3 of 3. The gate says NOT READY, only for what waits for me.
- **The bricks' tests on the bookkeeping worker after all five changes:** 346 passed, 20 skipped (they need a database or a key).
- The types and the architecture check pass.
- **Full suite:** not run on this step alone. It ran once at the end, on the code of step 21, which grew from this one.

**Not proven yet**

- **That somebody else can build it.** Claude built the bricks and also this worker. [ASSEMBLY.md](ASSEMBLY.md) waits for a second person, and that is the real test of this step.
- **That the clinic's rules are right.** Nobody from a clinic has read the contract, the answer key or the skill.
- No live run, no Neon branch `bricks-step-15`, no Worker for the clinic yet and no live URL. A Worker needs an entry point and a source for the bookings first.
- The clinic ran on Pi Durable only. The bricks under it ran on both runtimes.
- No second AI has reviewed it.
- The [scorecard rows](benchmarks/clinic.md) all say "Not enough evidence".

## Decisions

| Decision | Options | Mine and why | What would change it | Who |
| --- | --- | --- | --- | --- |
| The industry and the role | My own venture's industry, or the clinic case | "clinic billing worker ka contract banaungi" (from my brief, 30 December 2026) Why: "Physiotherapy clinic ki billing is liye chuni, kyun ke is mein invoices aur billing ka repeat hone wala kaam hai aur worker ke shared capabilities ko doosri industry mein test kar sakte hain." (30 December 2026) | One line for the whole step, under this table | Me |
| Where people see the work | A structured MCP result, an MCP App, A2UI, AG-UI, or the client's own screens | "(a) Chat mein structured list, kyun ke clinic staff ko seedha aur asaan nateeja chahiye; alag app banane ki zaroorat nahi." (30 December 2026) | One line for the whole step, under this table | Me |

**What would change my mind, for the whole step:** "Agar physiotherapy clinic ke staff ki asli zaroorat shared invoice capabilities se poori na ho, to main pehli industry ya implementation ka faisla badal dungi." (2 January 2027)

### Provisional, Claude's, so the build could go on

| What | Now | Where to change it |
| --- | --- | --- |
| The industry | The bootcamp's clinic case | `INDUSTRY.md` |
| Where people see the work | Step 8's approval page and the inbox | `src/inbox/approval-page.ts` |
| Dr Ayesha's limits | Rs 250,000 signed in, Rs 1,000,000 with a passkey | `clinic/contacts/shifa-physio.yaml` |
| Which model may see a claim's figures | Workers AI only. No model sees a patient or a note | `model-policies/` |
| When a claim is old | 45 days, told once | The manifest and the Role Contract |
| A patient who asks for a receipt | One line to the desk, no answer to the patient | `src/clinic/duties.ts` |

### Claude's challenge to these choices

Questions for me, not answers.

- Which of the clinic's duties has nothing like it at Sunrise Bakery? I found the monthly claim. Is there another one that would break a brick?
- A regulator would ask about clinical notes first. Do I want them in the worker's sources at all, or left out before they reach it?
- The approval page works in a browser. Dr Ayesha lives in WhatsApp. How does she get from one to the other between two patients?
- 97 percent of the lines are shared. If the next worker needs as many brick changes as this one did, is it still quick to build?

## Reflection

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> * Learned: 97% code reuse hone ke bawajood paanch important bricks change karni parin. Sirf reuse percentage se architecture ki quality prove nahi hoti.
> * Hard: Apne design ko itna clear likhna ke doosra banda bina baar baar sawal kiye usay samajh sake.
> * Next: Kisi doosre insaan se `ASSEMBLY.md` follow karwa kar dekhna hai ke instructions kahan unclear hain.

## No supplier address, no draft (2 January 2027)

When no supplier address is known, the worker now drafts no reply and tells Nadia that the address wasn't found. Before, such a
draft was addressed to the word "supplier". I was asked on 2 January 2027 whether it should work this way, and my answer was "haan".
The option to ask the supplier is still offered, so Nadia can contact them herself. Test: R18 in `test/evals/resume.test.ts`.
