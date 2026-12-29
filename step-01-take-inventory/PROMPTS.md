# Step 1 prompts

The messages I sent, word for word (27 December 2026):

1. > clone my repository and start working on step00
   >
   > 1 i want tot built a product and finish whole bootcamp as soon as possible
   > 2, step 19 check repo please
2. > start building from step 00 till end do start your work then i will review thing in a soon time
3. (28 December 2026) > iske ideas do detail m,e taake me faisla karu
4. My choices for the design call:
   > 1. sab ek sath
   > 2. runtime se bahar
   > 3. Tests aur scripts pehle:

5. My answers, reasons and wake table:
   > Step 00 — Check 5  
   > 1. Mera worker Ledger Desk hai jo small shops ke bills aur deadlines manage karta hai. Pi Durable iska runtime hai aur WhatsApp, ChatGPT aur Claude iske channels hain.  
   > 2. Runtime change hoga, lekin baqi 5 layers Channels, Memory, KSoR, SSoR aur DSoR same rahengi.  
   > 3. Foundation mein harness, runtime, process engine aur model access hain. Professional layer mein memory, business rules, approvals, learning aur cost control hain.  
   > 4. Worker cron, alarms aur incoming events se wake hota hai. Pending decisions Neon database mein save rehte hain.  
   > Step 01 — My Decisions  
   > - Main separate deployments ki bajaye sab ek sath rakhna chahti hun, kyun ke manage aur debug karna easy hoga. Lekin test sources production mein disabled rahenge.  
   > - Wake sources runtime se bahar rakhungi taake runtime change hone par duties affect na hon.  
   > - Tests aur scripts pehle fix karungi taake aage changes karte waqt errors easily detect ho sakein.  
   > Wake Table  
   > Time	Wake source	State  
   > 07:30	Cron	Neon duty records  
   > 08:00	Email event	Pending task in Neon  
   > 08:01	Duplicate email	Existing task, no duplication  
   > 08:15	Restart	Task recovered from Neon  
   > 08:30	Bank event	Updated task and pending decision  
   > Main Ledger Desk ka same idea continue karna chahti hun aur ise modular aur runtime-independent banana chahti hun.  

6. My architecture (`ARCHITECTURE.md` is this message, word for word):
   > Architecture Decisions
   >
   > Main worker ko 6 main parts mein divide karungi:
   >
   > * Channels & Event Intake
   > * Runtime & Model Port
   > * Duties, Tools & Skills
   > * Security, Identity & Permissions
   > * Memory, KSoR, SSoR & DSoR
   > * Process Engine, Evals & Monitoring
   >
   > Boundary Rules
   >
   > 1. Runtime packages sirf `src/runtime/` mein import honge.
   > 2. Models ko sirf `src/models/` se call kiya jayega.
   > 3. Channels directly database mein write nahi karenge, pehle event intake se guzrenge.
   > 4. Tools koi bhi business action `authorize()` ke baghair perform nahi karenge.
   > 5. Duties runtime-independent hongi, unhein Pi ya kisi specific runtime par depend nahi karna chahiye.
   > 6. Test sources config switch aur pre-deployment check ke through production mein disabled rahenge. Fake credentials production mein nahi honge aur browser sirf approved hosts access karega.
   >
   > Main modular architecture rakhna chahti hun taake future mein kisi bhi component ko change karne se poora system affect na ho.

7. My answers to Claude's challenge (added to `ARCHITECTURE.md`, word for word):
   > My answers for Step 01 — ARCHITECTURE.md
   > 1. Allowed calls between the six parts
   >
   > * Channels may call Event Intake only. They must never call the database, model, or business tools directly.
   > * Runtime may call the Model Port and authorized Duties, Tools, and Skills.
   > * Duties, Tools, and Skills may access business records only through authorized data interfaces.
   > * Security, Identity, and Permissions must validate authority before sensitive actions.
   > * The data layer must expose controlled interfaces, with business mutations passing through the DSoR boundary.
   > * The Process Engine may orchestrate authorized duties, while Evals and Monitoring observe execution without independently changing business records.
   >
   > 2. Owner approval
   > Yes, owner approval must also pass through Event Intake. I want one consistent entry point for external actions, including approvals. The system must verify the owner's identity, tenant, permissions, pending action, and approval validity before executing the action. Duplicate approvals must not cause duplicate ledger entries.
   > 3. Production deployment checks
   > The deployment check should verify production configuration, disabled test sources, required secret bindings, environment separation, and approved browser hosts.
   > Since checking secret names cannot establish whether their values are valid, a safe runtime authentication smoke test must verify the credentials against the intended production services. Failed checks must block production promotion. Secret values must never appear in logs or test results.
   > 4. Placement of remaining components
   >
   > * Output belongs to Duties, Tools & Skills.
   > * Inbox and Contact belong to Channels & Event Intake, with persistent contact records stored in the data layer.
   > * Browser and Computer belong to Duties, Tools & Skills and operate under security restrictions.
   > * Observability belongs to Process Engine, Evals & Monitoring.
   >
   > My architectural goal is to keep Ledger Desk modular, secure, auditable, tenant-isolated, and human-controlled. The AI worker can prepare an action, but it cannot bypass the authority required to execute it.

8. My answers on Crescent Sweets, the inventory rows, hours, reflection and what would change each decision. They are in `NOTES.md`, word for word.

9. My review of seven inventory rows. It is in `NOTES.md`, word for word.

I add every later prompt here as I send it.

## My brief

Written on 30 December 2026, after the build, with Claude's list of ideas in front of me. My words, as I sent them.

> Mujhe sab se pehle worker ka poora structure samajhna tha ke kaunsa hissa runtime se connected hai aur kaunsa mera apna hai. Maine har file aur us ke kaam ki list banayi, taake future mein runtime change karna ho to pata ho ke kahan changes karne parenge. Abhi mera focus code fix karna nahi, sirf dependencies aur un ki boundaries samajhna tha.
