import type { IconData } from "./types.js";

export const pageSplit: IconData = {
  name: "page-split",
  category: "editing",
  body: [
    ["path", { d: "M6 9V5.5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2V9M6 15v3.5a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V15" }],
    ["path", { d: "M3.5 12h3m4 0h3m4 0h3", animate: true }],
  ],
  motion: "draw",
};
