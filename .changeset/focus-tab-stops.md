---
"@arshad-shah/cynosure": patch
---

A modal Popover's Tab trap and the first focus of Dialog and Popover now find every control Tab can reach: selects, editable regions (`contenteditable`), frames, a disclosure's `summary`, and audio or video with controls. Controls disabled by a disabled `fieldset` are no longer counted as Tab stops, so focus is never sent to a control that cannot take it.
