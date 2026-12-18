import type { IconData } from "./types.js";

export const subscript: IconData = {
  name: "subscript",
  category: "maths",
  body: [
    ["rect", { x: 4, y: 4.5, width: 9.5, height: 9.5, rx: 2 }],
    ["rect", { x: 15.5, y: 15.5, width: 4.5, height: 4.5, rx: 1, animate: true }],
  ],
  motion: "drop",
};
