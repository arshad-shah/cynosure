import type { IconData } from "./types.js";

export const batteryCharging: IconData = {
  name: "battery-charging",
  category: "devices",
  body: [
    ["rect", { x: 3, y: 7, width: 15.5, height: 10, rx: 2.5 }],
    ["path", { d: "M21 10.5v3" }],
    ["path", { d: "m12.25 9.75-2.75 2.5h4l-2.75 2", animate: true }],
  ],
  motion: "pop",
};
