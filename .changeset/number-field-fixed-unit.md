---
"@arshad-shah/cynosure": patch
---

NumberField: a fixed `unit` may be typed after the number ("900px" in a px field reads as 900), as `units` already allowed; another unit is still unreadable and the last good value comes back.
