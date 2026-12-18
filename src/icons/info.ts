import type { IconData } from "./types.js";

export const info: IconData = {
  name: "info",
  category: "status",
  body: [
    ["circle", { cx: 12, cy: 12, r: 8.5 }],
    ["path", { d: "M12 11.5V16m0-8h.01" }],
  ],
  motion: "pop",
};
