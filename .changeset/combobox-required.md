---
"@arshad-shah/cynosure": patch
---

A required Combobox no longer shows the browser's own "fill in this field" bubble beside its `labels.required` message: only the chosen value is checked, and the input carries `aria-required`. TextField draws its required marker for `aria-required` alone, without the native check.
