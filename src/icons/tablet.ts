import type { IconData } from "./types.js";

export const tablet: IconData = {
  name: "tablet",
  category: "devices",
  body: [
    ["rect", { x: 4.25, y: 3, width: 15.5, height: 18, rx: 2.5, animate: true }],
    ["path", { d: "M11 17.5h2" }],
  ],
  motion: "tilt",
};
