import type { IconData } from "./types.js";

export const distributeVertical: IconData = {
  name: "distribute-vertical",
  category: "layout",
  body: [
    ["path", { d: "M4 4h16M4 20h16" }],
    ["rect", { x: 7, y: 8.5, width: 10, height: 7, rx: 1.5, animate: true }],
  ],
  motion: "pop",
};
