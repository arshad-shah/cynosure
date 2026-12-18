---
"@arshad-shah/cynosure": patch
---

Dragging no longer writes to `<body>`. With detent 0.4.0, the drag lock (`user-select: none` and detent's dragging attribute) goes on the element being dragged (Slider, SplitPane, CompareSlider, ColorField, TextArea, Toast, SelectionFrame and every other `useDrag` user) or on the list (SortableList, Tabs), so text elsewhere on the host page stays selectable mid-drag. `useDrag({ touchAction: "css" })` now asks detent to write no `touch-action` at all instead of clearing it afterwards.

The size budgets that include detent rise by 50 to 100 B for the two new options (detent's own growth, about 40 to 70 B gzipped per bundle).
