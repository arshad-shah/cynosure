import type { IconData } from "./types.js";

export const justifyStartVertical: IconData = {
  name: "justify-start-vertical",
  category: "layout",
  body: [
    ["path", { d: "M4 4h16" }],
    ["rect", { x: 8, y: 7, width: 8, height: 3.5, rx: 1, animate: true }],
    ["rect", { x: 8, y: 12.5, width: 8, height: 3.5, rx: 1, animate: true }],
  ],
  motion: "slide",
};
