---
name: month-end-close
description: How to prepare a month's close workbook on the worker's own computer. Use when someone asks for the month's close, or for a figure that is only in the month-end files.
metadata:
  version: "1"
  ksor_document: month-end-close-guide
  ksor_version: "1"
---

# Preparing the month's close

1. **Use the computer only when the other tools can't answer.** It costs money.
2. **Its files** are `in/bank.csv`, `in/books.csv`, `in/settlements.csv`, `in/payroll.csv` and `in/bills.csv`. Once the script has run there is also `out/workbook.xlsx`.
3. **Run the script first.** `run_job` with `reconcile-bank` reads the `in/` files itself. Then read `out/workbook.xlsx` to answer. One tool at a time.
4. **Finish.** Save the result with `save_folder`, then stop the computer with `stop_computer`.
