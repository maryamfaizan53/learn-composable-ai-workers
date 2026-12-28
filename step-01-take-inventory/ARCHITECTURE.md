# Architecture Decisions

Main worker ko 6 main parts mein divide karungi:

* Channels & Event Intake
* Runtime & Model Port
* Duties, Tools & Skills
* Security, Identity & Permissions
* Memory, KSoR, SSoR & DSoR
* Process Engine, Evals & Monitoring

## Boundary Rules

1. Runtime packages sirf `src/runtime/` mein import honge.
2. Models ko sirf `src/models/` se call kiya jayega.
3. Channels directly database mein write nahi karenge, pehle event intake se guzrenge.
4. Tools koi bhi business action `authorize()` ke baghair perform nahi karenge.
5. Duties runtime-independent hongi, unhein Pi ya kisi specific runtime par depend nahi karna chahiye.
6. Test sources config switch aur pre-deployment check ke through production mein disabled rahenge. Fake credentials production mein nahi honge aur browser sirf approved hosts access karega.

Main modular architecture rakhna chahti hun taake future mein kisi bhi component ko change karne se poora system affect na ho.
