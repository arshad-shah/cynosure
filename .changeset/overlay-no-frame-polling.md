---
"@arshad-shah/cynosure": patch
---

Overlays (Popover, Menu, Tooltip, HoverCard, ContextMenu, FloatingToolbar, Select, Combobox) no longer measure their anchor every animation frame while open. They follow anchor moves and size changes through observers, so an open overlay that nothing moves costs nothing per frame.
