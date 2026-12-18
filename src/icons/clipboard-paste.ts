import type { IconData } from "./types.js";

export const clipboardPaste: IconData = {
  name: "clipboard-paste",
  category: "editing",
  body: [
    [
      "path",
      {
        d: "M9 5H7.5A2.5 2.5 0 0 0 5 7.5V18a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18V7.5A2.5 2.5 0 0 0 16.5 5H15",
      },
    ],
    ["rect", { x: 9, y: 3, width: 6, height: 4, rx: 1.2 }],
    ["path", { d: "M12 10.5v6M9.5 14l2.5 2.5 2.5-2.5", animate: true }],
  ],
  motion: "drop",
};
