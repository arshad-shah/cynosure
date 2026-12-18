---
"@arshad-shah/cynosure": patch
---

Kbd, Menu and HotkeyField render once on mount on the client: `useApple` reads the platform with `useSyncExternalStore` instead of a second render. Server rendering and hydration are unchanged.
