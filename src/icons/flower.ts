import type { IconData } from "./types.js";

export const flower: IconData = {
  name: "flower",
  category: "nature",
  body: [
    [
      "path",
      {
        d: "M12 4.5a2.4 2.4 0 0 1 3.804 2.764 2.4 2.4 0 0 1-1.453 4.472 2.4 2.4 0 0 1-4.702 0 2.4 2.4 0 0 1-1.453-4.472A2.4 2.4 0 0 1 12 4.5",
        animate: true,
      },
    ],
    ["circle", { cx: 12, cy: 8.5, r: 1.5, animate: true }],
    ["path", { d: "M12 13.65v3.49m0 2.26V21m0-2c-2.5 0-4-1.25-4-3.5 2.5 0 4 1.25 4 3.5" }],
  ],
  motion: "pop",
};
