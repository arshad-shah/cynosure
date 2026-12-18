---
"@arshad-shah/cynosure": patch
---

Overlays rendered inside a closed shadow root (an extension's content script, for example) no longer close on every press inside them. The page only sees such a press on the shadow host, so Popover, Menu, Select, Dialog and the other overlays now also listen inside the shadow roots they live in and decide there; a press on the host itself or elsewhere in the page still closes them, and a Dialog's backdrop press is recognised inside a closed root too.
