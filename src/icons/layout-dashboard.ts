import type { IconData } from "./types.js";

export const layoutDashboard: IconData = {
  name: "layout-dashboard",
  category: "layout",
  body: [
    ["rect", { x: 4, y: 4, width: 6.5, height: 8, rx: 1.8, animate: true }],
    ["rect", { x: 13.5, y: 4, width: 6.5, height: 5, rx: 1.8 }],
    ["rect", { x: 4, y: 15, width: 6.5, height: 5, rx: 1.8 }],
    ["rect", { x: 13.5, y: 12, width: 6.5, height: 8, rx: 1.8 }],
  ],
  motion: "pop",
};
