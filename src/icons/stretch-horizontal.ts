import type { IconData } from "./types.js";

export const stretchHorizontal: IconData = {
  name: "stretch-horizontal",
  category: "layout",
  body: [
    ["path", { d: "M4 4v16M20 4v16" }],
    ["rect", { x: 7, y: 6.5, width: 10, height: 4.5, rx: 1, animate: true }],
    ["rect", { x: 7, y: 13, width: 10, height: 4.5, rx: 1, animate: true }],
  ],
  motion: "pop",
};
