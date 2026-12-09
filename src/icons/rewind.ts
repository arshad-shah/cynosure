import type { IconData } from "./types.js";

export const rewind: IconData = {
  name: "rewind",
  category: "media",
  body: [
    ["path", { d: "M10.75 5.5v13L3.5 12z" }],
    ["path", { d: "M20.5 5.5v13L13.25 12z", animate: true }],
  ],
  motion: "slide",
};
