import type { IconData } from "./types.js";

export const fastForward: IconData = {
  name: "fast-forward",
  category: "media",
  body: [
    ["path", { d: "M3.5 5.5v13l7.25-6.5z", animate: true }],
    ["path", { d: "M13.25 5.5v13L20.5 12z" }],
  ],
  motion: "slide",
};
