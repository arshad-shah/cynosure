---
"@arshad-shah/cynosure": patch
---

`useCynosureTheme().resolveColor` returns `""` when the element it resolves from is not in the page (just created, or already removed), as it does on the server. It used to return black (`#000000`), which a chart or canvas would then draw with.
