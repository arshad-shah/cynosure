import type { IconData } from "./types.js";

export const lightbulb: IconData = {
  name: "lightbulb",
  category: "status",
  body: [
    [
      "path",
      {
        d: "M9.5 17.5V16c0-1.2-.5-2.1-1.39-3.11a5.5 5.5 0 1 1 7.78 0C15 13.9 14.5 14.8 14.5 16v1.5z",
        animate: true,
      },
    ],
    ["path", { d: "M10 20.5h4" }],
  ],
  motion: "pop",
};
