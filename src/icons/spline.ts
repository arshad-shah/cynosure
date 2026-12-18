import type { IconData } from "./types.js";

export const spline: IconData = {
  name: "spline",
  category: "design",
  body: [
    ["circle", { cx: 5.5, cy: 18.5, r: 2 }],
    ["circle", { cx: 18.5, cy: 5.5, r: 2 }],
    ["path", { d: "M5.5 16.5a11 11 0 0 1 11-11", animate: true }],
  ],
  motion: "draw",
};
