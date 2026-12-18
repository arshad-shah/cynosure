import type { IconData } from "./types.js";

export const justifyBetweenVertical: IconData = {
  name: "justify-between-vertical",
  category: "layout",
  body: [
    ["path", { d: "M4 4h16M4 20h16" }],
    ["rect", { x: 8, y: 7.5, width: 8, height: 3.5, rx: 1, animate: true }],
    ["rect", { x: 8, y: 13, width: 8, height: 3.5, rx: 1, animate: true }],
  ],
  motion: "pop",
};
