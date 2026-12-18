import type { IconData } from "./types.js";

export const justifyEndVertical: IconData = {
  name: "justify-end-vertical",
  category: "layout",
  body: [
    ["path", { d: "M4 20h16" }],
    ["rect", { x: 8, y: 8, width: 8, height: 3.5, rx: 1, animate: true }],
    ["rect", { x: 8, y: 13.5, width: 8, height: 3.5, rx: 1, animate: true }],
  ],
  motion: "slide",
};
