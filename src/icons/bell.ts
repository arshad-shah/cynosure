import type { IconData } from "./types.js";

export const bell: IconData = {
  name: "bell",
  category: "communication",
  body: [
    ["path", { d: "M6 16v-5.5a6 6 0 0 1 12 0V16l1.5 2h-15z", animate: true }],
    ["path", { d: "M10 20.5a2.2 2.2 0 0 0 4 0" }],
  ],
  motion: "tilt",
};
