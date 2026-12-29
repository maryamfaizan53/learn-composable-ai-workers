# One payment out and one payment in

**Simulation, test mode.** A made-up day, a stand-in provider and a stand-in buying agent. No money moved. The IDs are of one run of `npm run evals:commerce`.

| Step | The payment of MF-2291 | Ledger Desk's invoice LD-202702 |
| --- | --- | --- |
| Amount, and where it is from | Rs 84000, the approved bill | Rs 14700, the price of Rs 15000 in the company's file, less 2% in time |
| Who said yes | u-nadia, approval `apr-090fdb1e-2f78-4e8f-8922-957e98223686`, mandate `man-a0b13a10-6651-4226-bd79-b635ff70e56d` for revision 1 | the accountant u-imran accepted close-2027-02; the client's agent paid with checkout `cs_7ed16378c925435da0017ca65fc7db2a` |
| At the provider | `mv_test_56ce75dd011d4298887f37f71b34ec42`, key `sunrise-bakery:pay-mf-2291-metro-flour:r1` | `mv_test_eefd017a30d74c02a023af817dc3e437` |
| The signed event | `evt_test_89776639694140f2a0b612063349d4dd`: pay-mf-2291-metro-flour moved | `evt_test_f3b557ca74f24516a86403667f4d080c`: LD-202702 paid |
| What stayed | Rs 41000 | |

Intake lines from the provider and the buying agent: 3. Reconciliation at 18:00: 2 movements, 0 differences.
