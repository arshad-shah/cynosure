---
"@arshad-shah/cynosure": minor
---

NumberField: `onCommit` fires once a value is settled (a step, Enter or leaving the field with a new number, the release of a scrub), so a scrub can preview on `onChange` and keep one undo entry. `scrub` drags the number itself when the label is hidden, and takes a ref to drag another element, such as a property name beside the field.
