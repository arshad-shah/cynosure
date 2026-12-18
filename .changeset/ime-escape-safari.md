---
"@arshad-shah/cynosure": patch
---

On Safari, pressing Escape or a shortcut while an input method is composing text (Chinese, Japanese, Korean…) no longer closes the open overlay or fires the shortcut: dismissal and `useHotkey` now recognise Safari's composing keys (keyCode 229) as well as `isComposing`, through the same check the rest of the library uses.
