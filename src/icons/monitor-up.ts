import type { IconData } from "./types.js";

export const monitorUp: IconData = {
  name: "monitor-up",
  category: "devices",
  body: [
    ["rect", { x: 3, y: 4, width: 18, height: 12.5, rx: 2.5 }],
    ["path", { d: "M8.5 20.5h7m-3.5-4v4" }],
    ["path", { d: "M12 13V7M9.25 9.75 12 7l2.75 2.75", animate: true }],
  ],
  motion: "lift",
};
