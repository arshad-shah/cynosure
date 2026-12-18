import type { IconData } from "./types.js";

export const flipVertical: IconData = {
  name: "flip-vertical",
  category: "editing",
  body: [
    ["path", { d: "M4 12h16" }],
    ["path", { d: "M7 8.5h10l-5-5zm0 7h10l-5 5z", animate: true }],
  ],
  motion: "flip",
};
