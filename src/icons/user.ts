import type { IconData } from "./types.js";

export const user: IconData = {
  name: "user",
  category: "people",
  body: [
    ["circle", { cx: 12, cy: 7.5, r: 3.5, animate: true }],
    ["path", { d: "M5 20.5a7 7 0 0 1 14 0" }],
  ],
  motion: "pop",
};
