import type { IconData } from "./types.js";

export const squareInset: IconData = {
  name: "square-inset",
  category: "design",
  body: [
    ["rect", { x: 4, y: 4, width: 16, height: 16, rx: 3 }],
    ["rect", { x: 8.5, y: 8.5, width: 7, height: 7, rx: 1.5, animate: true }],
  ],
  motion: "pop",
};
