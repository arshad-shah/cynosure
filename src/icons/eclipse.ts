import type { IconData } from "./types.js";

export const eclipse: IconData = {
  name: "eclipse",
  category: "design",
  body: [
    ["circle", { cx: 12, cy: 12, r: 8.5 }],
    ["path", { d: "M12 3.5a6.5 6.5 0 1 0 8.5 8.5", animate: true }],
  ],
  motion: "spin",
};
