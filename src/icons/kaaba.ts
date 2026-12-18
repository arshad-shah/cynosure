import type { IconData } from "./types.js";

export const kaaba: IconData = {
  name: "kaaba",
  category: "faith",
  body: [
    ["path", { d: "M3.5 10h11v10.5h-11zm0 0 6-4.5h11l-6 4.5m6-4.5V16l-6 4.5m-7 0V17h3v3.5" }],
    ["path", { d: "M3.5 13.5h11l6-4.5", animate: true }],
  ],
  motion: "draw",
};
