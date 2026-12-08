---
"@arshad-shah/cynosure": patch
---

Table and DataGrid sort a column holding `NaN` or an invalid Date reliably: those cells now go last with the empty ones, in either direction. Before, they compared inconsistently with the other values, so the rest of the column could come out in a scrambled order.
