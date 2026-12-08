---
"@arshad-shah/cynosure": patch
---

TextArea's counter is no longer re-announced on every key: it is read with the field and announced only as the text nears `maxLength`. ProgressOverlay announces its status at each quarter of the way and at the end instead of at every step.
