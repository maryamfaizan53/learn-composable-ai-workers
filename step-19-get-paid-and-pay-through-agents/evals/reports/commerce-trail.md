# One payment out and one payment in

**Simulation, test mode.** A made-up day, a stand-in provider and a stand-in buying agent. No money moved. The IDs are of one run of `npm run evals:commerce`.

| Step | The payment of MF-2291 | Ledger Desk's invoice LD-202702 |
| --- | --- | --- |
| Amount, and where it is from | Rs 84000, the approved bill | Rs 14700, the price of Rs 15000 in the company's file, less 2% in time |
| Who said yes | u-nadia, approval `apr-15d88fb4-a263-4a1f-9448-5fc8c6ffe705`, mandate `man-a344009d-ccd2-458c-8a44-afd4eba30c8e` for revision 1 | the accountant u-imran accepted close-2027-02; the client's agent paid with checkout `cs_81e3e58c89dd40f2bfa0b4e4225092d3` |
| At the provider | `mv_test_03e0697cfc654d0d8e563379bdbc80aa`, key `sunrise-bakery:pay-mf-2291-metro-flour:r1` | `mv_test_1bb3371bc793479d8b4ebc4e510b7242` |
| The signed event | `evt_test_992d030ce94a4ef8ba34181d556a9dc1`: pay-mf-2291-metro-flour moved | `evt_test_d6b28b63051f432181f7a0760cb9e8a5`: LD-202702 paid |
| What stayed | Rs 41000 | |

Intake lines from the provider and the buying agent: 3. Reconciliation at 18:00: 2 movements, 0 differences.
