import type { IconData } from "./types.js";

export const clipboardCheck: IconData = {
  name: "clipboard-check",
  category: "files",
  body: [
    [
      "path",
      {
        d: "M9 5H7.5A2.5 2.5 0 0 0 5 7.5V18a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18V7.5A2.5 2.5 0 0 0 16.5 5H15",
      },
    ],
    ["rect", { x: 9, y: 3, width: 6, height: 4, rx: 1.2 }],
    ["path", { d: "m9 13.75 2 2 4-4", animate: true }],
  ],
  motion: "draw",
};
