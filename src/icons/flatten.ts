import type { IconData } from "./types.js";

export const flatten: IconData = {
  name: "flatten",
  category: "editing",
  body: [
    ["path", { d: "M12 3v5.5M9.5 6 12 8.5 14.5 6", animate: true }],
    ["path", { d: "M12 12l8.5 3-8.5 3-8.5-3z" }],
    ["path", { d: "m3.5 18.5 8.5 3 8.5-3" }],
  ],
  motion: "drop",
};
