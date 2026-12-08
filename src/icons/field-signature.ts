import type { IconData } from "./types.js";

export const fieldSignature: IconData = {
  name: "field-signature",
  category: "editing",
  body: [
    ["rect", { x: 3, y: 7, width: 18, height: 10, rx: 2.5 }],
    ["path", { d: "M6.5 13c1.25-2.5 2.5-2.5 3.25 0s2.25 2.5 3.5 0 2.25-2 4.25-.5", animate: true }],
  ],
  motion: "draw",
};
