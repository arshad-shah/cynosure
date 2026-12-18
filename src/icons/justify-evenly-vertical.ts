import type { IconData } from "./types.js";

export const justifyEvenlyVertical: IconData = {
  name: "justify-evenly-vertical",
  category: "layout",
  body: [
    ["rect", { x: 8, y: 6, width: 8, height: 4, rx: 1, animate: true }],
    ["rect", { x: 8, y: 14, width: 8, height: 4, rx: 1, animate: true }],
    ["path", { d: "M4 8h4m8 0h4M4 16h4m8 0h4" }],
  ],
  motion: "pop",
};
