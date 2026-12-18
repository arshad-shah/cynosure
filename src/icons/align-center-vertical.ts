import type { IconData } from "./types.js";

export const alignCenterVertical: IconData = {
  name: "align-center-vertical",
  category: "design",
  body: [
    ["rect", { x: 5, y: 5.5, width: 14, height: 5, rx: 1.5 }],
    ["rect", { x: 7.5, y: 13.5, width: 9, height: 5, rx: 1.5 }],
    ["path", { d: "M12 3.5v2m0 5v3m0 5v2", animate: true }],
  ],
  motion: "pop",
};
