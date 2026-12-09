import type { IconData } from "./types.js";

export const bellRing: IconData = {
  name: "bell-ring",
  category: "status",
  body: [
    ["path", { d: "M6 16v-5.5a6 6 0 0 1 12 0V16l1.5 2h-15z", animate: true }],
    ["path", { d: "M10 20.5a2.2 2.2 0 0 0 4 0M3.75 8A8.75 8.75 0 0 1 6.5 4m11 0a8.75 8.75 0 0 1 2.75 4" }],
  ],
  motion: "tilt",
};
