import type { IconData } from "./types.js";

export const collapseHorizontal: IconData = {
  name: "collapse-horizontal",
  category: "layout",
  body: [
    ["path", { d: "M3 12h6M6 9l3 3-3 3m15-3h-6m3-3-3 3 3 3", animate: true }],
    ["path", { d: "M12 4v16" }],
  ],
  motion: "pop",
};
