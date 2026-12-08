import type { IconData } from "./types.js";

export const xCircle: IconData = {
  name: "x-circle",
  category: "status",
  body: [
    ["circle", { cx: 12, cy: 12, r: 8.5 }],
    ["path", { d: "m9 9 6 6m0-6-6 6", animate: true }],
  ],
  motion: "rotate",
};
