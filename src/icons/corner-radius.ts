import type { IconData } from "./types.js";

export const cornerRadius: IconData = {
  name: "corner-radius",
  category: "design",
  body: [
    ["path", { d: "M4 20v-8a8 8 0 0 1 8-8h8", animate: true }],
    ["path", { d: "M20 8v2.5m0 3V16m-4 4h-2.5m-3 0H8" }],
  ],
  motion: "draw",
};
