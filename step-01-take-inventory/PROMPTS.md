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

I add every later prompt here as I send it.
