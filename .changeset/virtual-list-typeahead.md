---
"@arshad-shah/cynosure": minor
---

VirtualList has type-ahead, as the WAI-ARIA listbox pattern recommends: pass `getText` (a row's text) and typing letters moves focus to the next usable row starting with them, scrolling to it even when it is far down the list. Letters typed quickly make a word and the same letter again cycles through the rows it begins; it moves focus only and never changes the selection. In a `multiple` list Ctrl/Cmd+A still chooses every row.
