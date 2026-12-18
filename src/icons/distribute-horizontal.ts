import type { IconData } from "./types.js";

export const distributeHorizontal: IconData = {
  name: "distribute-horizontal",
  category: "design",
  body: [
    ["path", { d: "M4 4v16M20 4v16" }],
    ["rect", { x: 8.5, y: 7, width: 7, height: 10, rx: 1.5, animate: true }],
  ],
  motion: "pop",
};
