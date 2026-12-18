import type { IconData } from "./types.js";

export const moveDiagonal: IconData = {
  name: "move-diagonal",
  category: "arrows",
  body: [["path", { d: "M5 19 19 5M5 13.5V19h5.5m3-14H19v5.5", animate: true }]],
  motion: "pop",
};
