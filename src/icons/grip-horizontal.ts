import type { IconData } from "./types.js";

export const gripHorizontal: IconData = {
  name: "grip-horizontal",
  category: "actions",
  body: [
    ["circle", { cx: 6, cy: 9, r: 0.75, animate: true }],
    ["circle", { cx: 12, cy: 9, r: 0.75, animate: true }],
    ["circle", { cx: 18, cy: 9, r: 0.75, animate: true }],
    ["circle", { cx: 6, cy: 15, r: 0.75, animate: true }],
    ["circle", { cx: 12, cy: 15, r: 0.75, animate: true }],
    ["circle", { cx: 18, cy: 15, r: 0.75, animate: true }],
  ],
  motion: "slide",
};
