import type { IconData } from "./types.js";

export const justifyCenterVertical: IconData = {
  name: "justify-center-vertical",
  category: "layout",
  body: [
    ["path", { d: "M4 12h16" }],
    ["rect", { x: 8, y: 6.5, width: 8, height: 3.5, rx: 1, animate: true }],
    ["rect", { x: 8, y: 14, width: 8, height: 3.5, rx: 1, animate: true }],
  ],
  motion: "pop",
};
