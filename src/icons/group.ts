import type { IconData } from "./types.js";

export const group: IconData = {
  name: "group",
  category: "design",
  body: [
    [
      "path",
      {
        d: "M3.5 7V5A1.5 1.5 0 0 1 5 3.5h2m10 0h2A1.5 1.5 0 0 1 20.5 5v2m0 10v2a1.5 1.5 0 0 1-1.5 1.5h-2m-10 0H5A1.5 1.5 0 0 1 3.5 19v-2",
      },
    ],
    ["rect", { x: 6.5, y: 6.5, width: 7, height: 4.5, rx: 1.5, animate: true }],
    ["rect", { x: 10.5, y: 13.5, width: 7, height: 4.5, rx: 1.5 }],
  ],
  motion: "pop",
};
