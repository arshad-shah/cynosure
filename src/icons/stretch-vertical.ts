import type { IconData } from "./types.js";

export const stretchVertical: IconData = {
  name: "stretch-vertical",
  category: "layout",
  body: [
    ["path", { d: "M4 4h16M4 20h16" }],
    ["rect", { x: 6.5, y: 7, width: 4.5, height: 10, rx: 1, animate: true }],
    ["rect", { x: 13, y: 7, width: 4.5, height: 10, rx: 1, animate: true }],
  ],
  motion: "pop",
};
