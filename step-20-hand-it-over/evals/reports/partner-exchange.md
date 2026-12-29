# One full exchange, both ways

**Simulation:** the partner is our own stand-in, on a simulated clock. Each line is a new worker's look at the record.

## We ask

| Pakistan time | What | Our record | A2A task | At the partner |
| --- | --- | --- | --- | --- |
| 2027-03-03 08:45 | the tick asks for Monday 8 March | asks-us | 99c36b5a-6da2-4321-993f-6b4af47e4ff2 | input |
| 2027-03-03 18:00 | a new worker's tick: it still waits for Nadia | asks-us | 99c36b5a-6da2-4321-993f-6b4af47e4ff2 | input |
| 2027-03-04 08:00 | Nadia's yes goes out on the same task | agreed | 99c36b5a-6da2-4321-993f-6b4af47e4ff2 | completed |

## They ask

A2A task `156ecc8b-8d13-439b-b499-692bc72f8c7b`, answered: `{"invoice":"MF-2291","amount_pkr":84000,"due":"2027-03-05","state":"being-decided"}`

The intake log's line:

```json
{
 "id": "in-4cc6cd97-17b9-4bdc-9104-c110523320f7",
 "intake_key": "answer-supplier-payment-status/partner/metro-flour:83076758-212c-474c-9a5d-722bcbf3b490",
 "source": "partner",
 "event_id": "metro-flour:83076758-212c-474c-9a5d-722bcbf3b490",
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
