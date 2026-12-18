import type { IconData } from "./types.js";

export const grid3x3: IconData = {
  name: "grid-3x3",
  category: "layout",
  body: [
    ["rect", { x: 3.5, y: 3.5, width: 17, height: 17, rx: 3 }],
    ["path", { d: "M9.2 3.5v17m5.6-17v17M3.5 9.2h17m-17 5.6h17", animate: true }],
  ],
  motion: "pop",
};
