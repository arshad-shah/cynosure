import type { IconData } from "./types.js";

export const justifyEvenly: IconData = {
  name: "justify-evenly",
  category: "layout",
  body: [
    ["rect", { x: 6, y: 8, width: 4, height: 8, rx: 1, animate: true }],
    ["rect", { x: 14, y: 8, width: 4, height: 8, rx: 1, animate: true }],
    ["path", { d: "M8 4v4m0 8v4m8-16v4m0 8v4" }],
  ],
  motion: "pop",
};
