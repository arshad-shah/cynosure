import type { IconData } from "./types.js";

export const justifyCenter: IconData = {
  name: "justify-center",
  category: "layout",
  body: [
    ["path", { d: "M12 4v16" }],
    ["rect", { x: 6.5, y: 8, width: 3.5, height: 8, rx: 1, animate: true }],
    ["rect", { x: 14, y: 8, width: 3.5, height: 8, rx: 1, animate: true }],
  ],
  motion: "pop",
};
