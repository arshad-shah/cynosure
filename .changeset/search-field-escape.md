---
"@arshad-shah/cynosure": patch
---

SearchField leaves Escape on an empty field to its container instead of consuming it and blurring to the page, so a Popover or Dialog holding the field closes on Escape.
