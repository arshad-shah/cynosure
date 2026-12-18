import type { IconData } from "./types.js";

export const userCog: IconData = {
  name: "user-cog",
  category: "people",
  body: [
    ["circle", { cx: 9, cy: 8, r: 3.5 }],
    ["path", { d: "M3 20.5a6 6 0 0 1 9-5.2" }],
    ["circle", { cx: 17.5, cy: 15.5, r: 2.5, animate: true }],
    [
      "path",
      {
        d: "m19.665 16.75 1.299.75M17.5 18v1.5m-2.165-2.75-1.299.75m1.299-3.25-1.299-.75M17.5 13v-1.5m2.165 2.75 1.299-.75",
        animate: true,
      },
    ],
  ],
  motion: "rotate",
};
