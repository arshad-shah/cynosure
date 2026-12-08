---
"@arshad-shah/cynosure": patch
---

A remembered value (CommandPalette's `recentKey`, AppShell's `navCollapsedKey`) read from async storage such as `chrome.storage` no longer causes an unhandled promise rejection when the stored text cannot be parsed; the text is ignored and the default is kept, as it already was for synchronous storage.
