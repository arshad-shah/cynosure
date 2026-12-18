---
"@arshad-shah/cynosure": patch
---

VirtualList's section headings (`isHeader`) are no longer disabled options: they are read as text between the options, and the options' position and count (`aria-posinset`, `aria-setsize`) leave them out, so "3 of 60" means the third of sixty rows.
