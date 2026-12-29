# One full exchange, both ways

**Simulation:** the partner is our own stand-in, on a simulated clock. Each line is a new worker's look at the record.

## We ask

| Pakistan time | What | Our record | A2A task | At the partner |
| --- | --- | --- | --- | --- |
| 2027-03-03 08:45 | the tick asks for Monday 8 March | asks-us | 69abdff9-f06d-4415-ae71-a1ff2c2afd58 | input |
| 2027-03-03 18:00 | a new worker's tick: it still waits for Nadia | asks-us | 69abdff9-f06d-4415-ae71-a1ff2c2afd58 | input |
| 2027-03-04 08:00 | Nadia's yes goes out on the same task | agreed | 69abdff9-f06d-4415-ae71-a1ff2c2afd58 | completed |

## They ask

A2A task `ce5bc104-c097-46c0-8a11-b46dde6fb9a8`, answered: `{"invoice":"MF-2291","amount_pkr":84000,"due":"2027-03-05","state":"being-decided"}`

The intake log's line:

```json
{
 "id": "in-1733fa7e-0e98-41c6-a1e1-7db2eb28a0fd",
 "intake_key": "answer-supplier-payment-status/partner/metro-flour:50c4fa01-68c0-40b4-a8da-b34d4b2379ad",
 "source": "partner",
 "event_id": "metro-flour:50c4fa01-68c0-40b4-a8da-b34d4b2379ad",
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
