import type { IconData } from "./types.js";

export const swatchBook: IconData = {
  name: "swatch-book",
  category: "design",
  body: [
    ["rect", { x: 4, y: 4, width: 6, height: 16, rx: 1.5 }],
    ["path", { d: "M7 16.5h.01" }],
    ["path", { d: "m10 9.5 3.6-3.6a1.5 1.5 0 0 1 2.1 0L17.8 8a1.5 1.5 0 0 1 0 2.1L10 16.5", animate: true }],
    ["path", { d: "M14.9 12.5h3.6A1.5 1.5 0 0 1 20 14v2.5a1.5 1.5 0 0 1-1.5 1.5H10" }],
  ],
  motion: "tilt",
};
