# One full exchange, both ways

**Simulation:** the partner is our own stand-in, on a simulated clock. Each line is a new worker's look at the record.

## We ask

| Pakistan time | What | Our record | A2A task | At the partner |
| --- | --- | --- | --- | --- |
| 2027-03-03 08:45 | the tick asks for Monday 8 March | asks-us | d1bcbc49-579f-4488-a6d5-c4a3516fe7bf | input |
| 2027-03-03 18:00 | a new worker's tick: it still waits for Nadia | asks-us | d1bcbc49-579f-4488-a6d5-c4a3516fe7bf | input |
| 2027-03-04 08:00 | Nadia's yes goes out on the same task | agreed | d1bcbc49-579f-4488-a6d5-c4a3516fe7bf | completed |

## They ask

A2A task `33f616c2-01e8-4339-9aa2-5382cd918d85`, answered: `{"invoice":"MF-2291","amount_pkr":84000,"due":"2027-03-05","state":"being-decided"}`

The intake log's line:

```json
{
 "id": "in-0dc45aef-162e-490c-99a8-605ec27e607b",
 "intake_key": "answer-supplier-payment-status/partner/metro-flour:131c3042-0079-4bc9-a435-aebc5b391025",
 "source": "partner",
 "event_id": "metro-flour:131c3042-0079-4bc9-a435-aebc5b391025",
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
