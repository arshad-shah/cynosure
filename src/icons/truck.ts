import type { IconData } from "./types.js";

export const truck: IconData = {
  name: "truck",
  category: "commerce",
  body: [
    [
      "path",
      {
        d: "M5 17h-.5A1.5 1.5 0 0 1 3 15.5v-9A1.5 1.5 0 0 1 4.5 5h7A1.5 1.5 0 0 1 13 6.5V17m0-8h3.8a1.5 1.5 0 0 1 1.2.6l2.2 2.9a1.5 1.5 0 0 1 .3.9V16a1 1 0 0 1-1 1M9 17h6.5",
      },
    ],
    ["circle", { cx: 7, cy: 17, r: 2, animate: true }],
    ["circle", { cx: 17.5, cy: 17, r: 2, animate: true }],
  ],
  motion: "spin",
};
