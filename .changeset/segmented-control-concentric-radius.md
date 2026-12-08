---
"@arshad-shah/cynosure": minor
---

SegmentedControl's selected pill now has corners concentric with its track: the pill's radius is the track's radius minus the track's padding, so the two curves line up at the first and last segment at every size, with any theme roundness and with `--cy-segmented-control-radius`. Before, the two radii were worked out separately and drifted apart (most visibly with a custom track radius). The `radius.segment` theme token, which only fed the old calculation, is removed; theme roundness (`createTheme({ radius })`) still scales the control.
