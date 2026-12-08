import type { IconData } from "./types.js";

export const zoomFitWidth: IconData = {
  name: "zoom-fit-width",
  category: "layout",
  body: [
    ["rect", { x: 9, y: 4, width: 6, height: 16, rx: 2 }],
    ["path", { d: "M6.25 12H2.5M5 9.5 2.5 12 5 14.5M17.75 12h3.75M19 9.5l2.5 2.5-2.5 2.5", animate: true }],
  ],
  motion: "pop",
};
