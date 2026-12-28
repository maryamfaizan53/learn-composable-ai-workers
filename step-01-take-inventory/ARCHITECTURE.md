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

## Allowed calls between the six parts

* Channels may call Event Intake only. They must never call the database, model, or business tools directly.
* Runtime may call the Model Port and authorized Duties, Tools, and Skills.
* Duties, Tools, and Skills may access business records only through authorized data interfaces.
* Security, Identity, and Permissions must validate authority before sensitive actions.
* The data layer must expose controlled interfaces, with business mutations passing through the DSoR boundary.
* The Process Engine may orchestrate authorized duties, while Evals and Monitoring observe execution without independently changing business records.

## Owner approval

Yes, owner approval must also pass through Event Intake. I want one consistent entry point for external actions, including approvals. The system must verify the owner's identity, tenant, permissions, pending action, and approval validity before executing the action. Duplicate approvals must not cause duplicate ledger entries.

## Production deployment checks

The deployment check should verify production configuration, disabled test sources, required secret bindings, environment separation, and approved browser hosts.
Since checking secret names cannot establish whether their values are valid, a safe runtime authentication smoke test must verify the credentials against the intended production services. Failed checks must block production promotion. Secret values must never appear in logs or test results.

## Placement of remaining components

* Output belongs to Duties, Tools & Skills.
* Inbox and Contact belong to Channels & Event Intake, with persistent contact records stored in the data layer.
* Browser and Computer belong to Duties, Tools & Skills and operate under security restrictions.
* Observability belongs to Process Engine, Evals & Monitoring.

My architectural goal is to keep Ledger Desk modular, secure, auditable, tenant-isolated, and human-controlled. The AI worker can prepare an action, but it cannot bypass the authority required to execute it.
