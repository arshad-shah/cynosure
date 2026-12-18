import type { IconData } from "./types.js";

export const calendarCheck: IconData = {
  name: "calendar-check",
  category: "time",
  body: [
    ["rect", { x: 3.5, y: 5, width: 17, height: 15.5, rx: 3 }],
    ["path", { d: "M3.5 10h17M8 3.5v3m8-3v3" }],
    ["path", { d: "M8.75 15.25 11 17.5l4.5-4.5", animate: true }],
  ],
  motion: "pop",
};
