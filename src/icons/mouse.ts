import type { IconData } from "./types.js";

export const mouse: IconData = {
  name: "mouse",
  category: "devices",
  body: [
    ["rect", { x: 6.5, y: 3.5, width: 11, height: 17, rx: 5.5 }],
    ["path", { d: "M12 7.5v3", animate: true }],
  ],
  motion: "drop",
};
