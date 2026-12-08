---
"@arshad-shah/cynosure": patch
---

A theme that writes its motion durations in seconds (`--cy-motion-slow: .3s`) now animates SortableList's and Tabs' reorder for the intended time: the duration was read as 0.3 milliseconds instead of 300. Durations in milliseconds behave as before.
