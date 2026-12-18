import type { IconData } from "./types.js";

export const columns3: IconData = {
  name: "columns-3",
  category: "layout",
  body: [
    ["rect", { x: 3.5, y: 4.5, width: 17, height: 15, rx: 3 }],
    ["path", { d: "M9.2 4.5v15m5.6-15v15", animate: true }],
  ],
  motion: "slide",
};
