import type { IconData } from "./types.js";

export const calculator: IconData = {
  name: "calculator",
  category: "devices",
  body: [
    ["rect", { x: 5, y: 3, width: 14, height: 18, rx: 2.5 }],
    ["rect", { x: 8, y: 6, width: 8, height: 3.5, rx: 0.8 }],
    [
      "path",
      {
        d: "M9 13.5h.01m5.99 0h.01M9 17h.01M15 17h.01",
        animate: true,
      },
    ],
  ],
  motion: "pop",
};
