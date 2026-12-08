import type { IconData } from "./types.js";

export const betweenHorizontalStart: IconData = {
  name: "between-horizontal-start",
  category: "layout",
  body: [
    ["rect", { x: 9, y: 3.5, width: 11.5, height: 6, rx: 2 }],
    ["rect", { x: 9, y: 14.5, width: 11.5, height: 6, rx: 2 }],
    ["path", { d: "M3.5 9l3 3-3 3", animate: true }],
  ],
  motion: "nudge",
};
