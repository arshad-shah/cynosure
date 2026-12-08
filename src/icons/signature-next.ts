import type { IconData } from "./types.js";

export const signatureNext: IconData = {
  name: "signature-next",
  category: "editing",
  body: [
    ["path", { d: "M3.5 13c1.25-2.5 2.5-2.5 3.25 0s2.25 2.5 3.5 0" }],
    ["path", { d: "M3.5 17.5H11" }],
    ["path", { d: "M14 12h6.5m-3-3 3 3-3 3", animate: true }],
  ],
  motion: "nudge",
};
