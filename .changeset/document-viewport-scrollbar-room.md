---
"@arshad-shah/cynosure": patch
---

DocumentViewport no longer flickers between two sizes when a page fitted to the width only just fits the height on a system with classic scrollbars (Windows, or macOS set to always show them). It now keeps room for the scrollbar whether or not it shows; overlay scrollbars take no room, so nothing changes there.
