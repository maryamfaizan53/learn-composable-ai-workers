# One full exchange, both ways

**Simulation:** the partner is our own stand-in, on a simulated clock. Each line is a new worker's look at the record.

## We ask

| Pakistan time | What | Our record | A2A task | At the partner |
| --- | --- | --- | --- | --- |
| 2027-03-03 08:45 | the tick asks for Monday 8 March | asks-us | f291b516-3dc4-4868-aff5-f6613feda3a4 | input |
| 2027-03-03 18:00 | a new worker's tick: it still waits for Nadia | asks-us | f291b516-3dc4-4868-aff5-f6613feda3a4 | input |
| 2027-03-04 08:00 | Nadia's yes goes out on the same task | agreed | f291b516-3dc4-4868-aff5-f6613feda3a4 | completed |

## They ask

A2A task `87db79b3-02e3-4cb1-b213-190d51dc2169`, answered: `{"invoice":"MF-2291","amount_pkr":84000,"due":"2027-03-05","state":"being-decided"}`

The intake log's line:

```json
{
 "id": "in-230c85f3-44d1-4c83-a3cb-2544b4e19457",
 "intake_key": "answer-supplier-payment-status/partner/metro-flour:4247fdc2-027b-440e-a1dd-8fd358784fc8",
 "source": "partner",
 "event_id": "metro-flour:4247fdc2-027b-440e-a1dd-8fd358784fc8",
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
