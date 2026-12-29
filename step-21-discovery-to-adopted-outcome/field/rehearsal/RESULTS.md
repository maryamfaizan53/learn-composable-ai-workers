# Results of the pilot at indus-pilot

Written by `scripts/outcome-report.ts` from the records. Don't edit it.

**Simulation.** The company, its people, its invoices and the clerks' results are invented. This shows that the pilot can be run and measured. It is no evidence about a customer or a model.

- Contract: `field/rehearsal/OUTCOME-CONTRACT.yaml`, committed 2026-12-29T10:49:49+00:00, `cf96c9a1a317`
- Shadow from 2027-03-08T05:00:00.000Z; acting from 2027-03-10T18:45:00.000Z, on the word of u-indus-finance
- Moves: shadow (u-indus-finance: the pilot begins) → acting (u-indus-finance: the shadow met its bar)
- The window is compressed: 2 days of shadow and 2 days of acting

## Shadow

10 cases marked for both sides on the same questions. The worker was right in 90 percent, the clerks in 80 percent. The bar is **met**.

Refused because it was in shadow: nothing was tried. Alerts written to the shadow inbox: 3. Things that took effect or reached a person: 0.

## Access

| Measure | Result | Counted | Contract | Source |
| --- | --- | --- | --- | --- |
| access | 100 percent | 3 of 3 people who may sign in did | nothing promised | member, audit_log |

## Use

| Measure | Result | Counted | Contract | Source |
| --- | --- | --- | --- | --- |
| use | 100 percent | 3 of 3 opened a case; 2 decisions | to expand: at least 0.6 | inbox_reviews |

## Acceptance

| Measure | Result | Counted | Contract | Source |
| --- | --- | --- | --- | --- |
| acceptance | 0 percent | 0 of 2 decisions took one of the worker's options | to expand: at least 0.7 | inbox_reviews |

## Correction burden

| Measure | Result | Counted | Contract | Source |
| --- | --- | --- | --- | --- |
| corrections per case | 0 | 0 corrections and 0 edited drafts in 6 cases | at most 0.3 | corrections, drafts |

## Interruption burden

| Measure | Result | Counted | Contract | Source |
| --- | --- | --- | --- | --- |
| alerts per person per day | 0.333 | 2 alerts, 3 people, 2 days; the fullest day had 1 | at most 4 | inbox_entries |
| alerts worth it | 100 percent | 2 of 2 marked alerts; 0 not marked | to expand: at least 0.8 | pilot_alert_marks |
| alerts read | 100 percent | 2 of 2 alerts were opened | nothing promised | inbox_entries, inbox_reviews |

## Errors that cost money

| Measure | Result | Counted | Contract | Source |
| --- | --- | --- | --- | --- |
| wrong where it costs money | 0 | 0 of 6 cases | at most 0 | pilot_scores |

## Outcome

| Measure | Result | Counted | Contract | Source |
| --- | --- | --- | --- | --- |
| minutes per case | 5.833 | a person's minutes on each of 6 cases, corrections included | baseline 11, target at most 7.7 | pilot_scores |

## Cost

| Measure | Result | Counted | Contract | Source |
| --- | --- | --- | --- | --- |
| cost usd per case | 0 | no model spend is recorded, and idle $0.0026 for 2 days, over 6 cases | at most 0.5 | spend_entries, handover/price.yaml (idle week of step 14) |

## What the contract says about it

**revise**, by the rule that was written before the pilot:

- acceptance is 0, and expanding needs 0.7
