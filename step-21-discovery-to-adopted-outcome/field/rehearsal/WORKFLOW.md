# The workflow in the rehearsal

**Simulation.** Written by Claude from how such work usually goes, to try the machinery. Nobody who does this work was asked. The real one is [`field/WORKFLOW.md`](../WORKFLOW.md), after two conversations.

| Step | Owner | System of record | The worker | What wakes it | Simpler option ruled out | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| An invoice arrives by email or on paper | first clerk | mail, document folder | reads | an email, a new document | none needed: it is reading | build |
| Is it a copy, or does it disagree with one we have? | first clerk | document folder | drafts: says it in the next brief | a new document | a rule in the ERP. It catches the same number, not a name written another way | build |
| Does it match the order and the goods receipt? | second clerk | ERP | nothing yet | | a report from the ERP does most of it | redirect: ask IT for the report first |
| A supplier threatens or asks | first clerk | mail | drafts options and an answer | an email | a template. It can't check the date against the cash | build |
| The answer to the supplier leaves | finance director | mail | acts with approval | a yes on the approval page | none | build |
| A supplier's bank details change | finance director | ERP | stays with people | | a phone call to the number already known. One wrong account can't be called back | stays with people |
| A payment is released | finance director | bank | stays with people | | `pay-by-mandate`, `sign-mandate`, `turn-pay-switch`, `propose-payment` and `change-payment-run` are refused here | stays with people |
| The month is closed | second clerk | ERP | nothing yet | | | backlog |
