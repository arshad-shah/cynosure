import type { IconData } from "./types.js";

export const justifyEnd: IconData = {
  name: "justify-end",
  category: "layout",
  body: [
    ["path", { d: "M20 4v16" }],
    ["rect", { x: 8, y: 8, width: 3.5, height: 8, rx: 1, animate: true }],
    ["rect", { x: 13.5, y: 8, width: 3.5, height: 8, rx: 1, animate: true }],
  ],
  motion: "slide",
};
