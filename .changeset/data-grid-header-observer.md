---
"@arshad-shah/cynosure": patch
---

DataGrid measures its header when the header changes size instead of on every render, so scrolling no longer forces a layout read per step.
