import type { IconData } from "./types.js";

export const boxes: IconData = {
  name: "boxes",
  category: "data",
  body: [
    ["rect", { x: 8.75, y: 3.75, width: 6.5, height: 6.5, rx: 1.75, animate: true }],
    ["rect", { x: 3.5, y: 13.75, width: 6.5, height: 6.5, rx: 1.75 }],
    ["rect", { x: 14, y: 13.75, width: 6.5, height: 6.5, rx: 1.75 }],
  ],
  motion: "lift",
};
