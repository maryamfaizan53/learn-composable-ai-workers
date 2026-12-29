# One payment out and one payment in

**Simulation, test mode.** A made-up day, a stand-in provider and a stand-in buying agent. No money moved. The IDs are of one run of `npm run evals:commerce`.

| Step | The payment of MF-2291 | Ledger Desk's invoice LD-202702 |
| --- | --- | --- |
| Amount, and where it is from | Rs 84000, the approved bill | Rs 14700, the price of Rs 15000 in the company's file, less 2% in time |
| Who said yes | u-nadia, approval `apr-4cbfbf2e-04f3-4f89-a122-05c104c53868`, mandate `man-6b6ed490-8e9e-45cb-9f68-0d08a0c793fb` for revision 1 | the accountant u-imran accepted close-2027-02; the client's agent paid with checkout `cs_86bcfde8058447fab514c1c36ce023ba` |
| At the provider | `mv_test_746c829b937c42ecb99c8bf12569b0fb`, key `sunrise-bakery:pay-mf-2291-metro-flour:r1` | `mv_test_db5b789e095a4222964e6ceab0e55cdd` |
| The signed event | `evt_test_5a26bc0e97c24131a68974ab4450eca1`: pay-mf-2291-metro-flour moved | `evt_test_db0ef94f72714e31a1c1df15ed7cc9ac`: LD-202702 paid |
| What stayed | Rs 41000 | |

Intake lines from the provider and the buying agent: 3. Reconciliation at 18:00: 2 movements, 0 differences.
