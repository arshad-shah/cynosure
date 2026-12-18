import type { IconData } from "./types.js";

export const justifyStart: IconData = {
  name: "justify-start",
  category: "layout",
  body: [
    ["path", { d: "M4 4v16" }],
    ["rect", { x: 7, y: 8, width: 3.5, height: 8, rx: 1, animate: true }],
    ["rect", { x: 12.5, y: 8, width: 3.5, height: 8, rx: 1, animate: true }],
  ],
  motion: "slide",
};
