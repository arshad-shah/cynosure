import type { IconData } from "./types.js";

export const usb: IconData = {
  name: "usb",
  category: "devices",
  body: [
    ["path", { d: "M9.75 5.75 12 3.5l2.25 2.25M12 3.5v13m0-3L6.5 11v-1m5.5 2 6.5-1.5v-1", animate: true }],
    ["circle", { cx: 12, cy: 18.5, r: 2 }],
    ["circle", { cx: 6.5, cy: 8.5, r: 1.5 }],
    ["rect", { x: 17, y: 6.5, width: 3, height: 3, rx: 0.5 }],
  ],
  motion: "lift",
};
