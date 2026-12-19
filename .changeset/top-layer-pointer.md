---
"@arshad-shah/cynosure": patch
---

Dialog, Sheet, CommandPalette, Popover, Menu, the Select and Combobox lists, FloatingPanel and FloatingToolbar take the pointer back on their own root. Opened inside a click-through host (a browser extension's page-wide host is `pointer-events: none`), they used to inherit `none` and pass every click to the page.
