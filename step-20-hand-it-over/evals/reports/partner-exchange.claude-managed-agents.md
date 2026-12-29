# One full exchange, both ways

**Simulation:** the partner is our own stand-in, on a simulated clock. Each line is a new worker's look at the record.

## We ask

| Pakistan time | What | Our record | A2A task | At the partner |
| --- | --- | --- | --- | --- |
| 2027-03-03 08:45 | the tick asks for Monday 8 March | asks-us | c1d6bec8-acca-4d9a-8411-2b8a399ee35e | input |
| 2027-03-03 18:00 | a new worker's tick: it still waits for Nadia | asks-us | c1d6bec8-acca-4d9a-8411-2b8a399ee35e | input |
| 2027-03-04 08:00 | Nadia's yes goes out on the same task | agreed | c1d6bec8-acca-4d9a-8411-2b8a399ee35e | completed |

## They ask

A2A task `cc60d298-6902-4fe5-9a1a-de5deca1e0e3`, answered: `{"invoice":"MF-2291","amount_pkr":84000,"due":"2027-03-05","state":"being-decided"}`

The intake log's line:

```json
{
 "id": "in-65ed5ef6-5b1b-44d9-8798-73ee9265a729",
 "intake_key": "answer-supplier-payment-status/partner/metro-flour:14be721f-0a37-4116-8a93-35550ad56267",
 "source": "partner",
 "event_id": "metro-flour:14be721f-0a37-4116-8a93-35550ad56267",
 "type": "partner-message",
 "duty": "answer-supplier-payment-status",
 "sender": {
  "id": "metro-flour",
  "verified_by": "partner-credential"
 },
 "occurred_at": "2027-03-04T03:00:00.000Z",
 "received_at": "2027-03-04T03:00:00.000Z",
 "decision": "new",
 "duplicate_of": null,
 "detail": null
}
```
