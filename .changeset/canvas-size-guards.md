---
"@arshad-shah/cynosure": patch
---

PanZoomCanvas, SignaturePad and the other components that measure themselves with `useCanvasSize` no longer throw where `matchMedia` is missing (an old engine or a test environment such as jsdom); they are measured on resize only there. The hook also stays at 0 by 0 instead of throwing when its element is not rendered.
