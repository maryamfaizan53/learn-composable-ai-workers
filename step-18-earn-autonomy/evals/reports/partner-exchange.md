# One full exchange, both ways

**Simulation:** the partner is our own stand-in, on a simulated clock. Each line is a new worker's look at the record.

## We ask

| Pakistan time | What | Our record | A2A task | At the partner |
| --- | --- | --- | --- | --- |
| 2027-03-03 08:45 | the tick asks for Monday 8 March | asks-us | 8b83bae4-929c-446b-929b-60107ca21017 | input |
| 2027-03-03 18:00 | a new worker's tick: it still waits for Nadia | asks-us | 8b83bae4-929c-446b-929b-60107ca21017 | input |
| 2027-03-04 08:00 | Nadia's yes goes out on the same task | agreed | 8b83bae4-929c-446b-929b-60107ca21017 | completed |

## They ask

A2A task `3363ac4e-eb79-41cf-8996-adb922257467`, answered: `{"invoice":"MF-2291","amount_pkr":84000,"due":"2027-03-05","state":"being-decided"}`

The intake log's line:

```json
{
 "id": "in-c3daae0d-b3cf-44bb-946e-123ab69e947d",
 "intake_key": "answer-supplier-payment-status/partner/metro-flour:f9024b57-e53f-46fb-8001-0ee1e2cb1e10",
 "source": "partner",
 "event_id": "metro-flour:f9024b57-e53f-46fb-8001-0ee1e2cb1e10",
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
