---
"@arshad-shah/cynosure": patch
---

Calendar (and DateField's picker) treats a `value` that is not a real date, such as "2026-02-30", as no value: it keeps its Tab stop on a day and its keys work, where before no day could be focused and the arrow keys threw.
