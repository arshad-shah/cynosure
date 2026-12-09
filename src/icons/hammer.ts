import type { IconData } from "./types.js";

export const hammer: IconData = {
  name: "hammer",
  category: "actions",
  body: [
    ["path", { d: "m10 7 2.5-.5L13 4l7 7-3 3z", animate: true }],
    ["path", { d: "m13.5 10.5-9 9" }],
  ],
  motion: "tilt",
};
