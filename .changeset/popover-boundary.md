---
"@arshad-shah/cynosure": patch
---

Overlays can stay inside a smaller box than the viewport. `Popover` takes a `boundary` (an element or ref), and `OverlayBoundary` gives that box to every positioned overlay inside it: popovers, menus, tooltips, hover cards, floating toolbars and the lists of Select and Combobox. They flip, shift and cap their height to the box, so a panel in a floating extension window no longer spills out of it.
