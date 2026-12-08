import type { IconData } from "./types.js";

export const messagePlus: IconData = {
  name: "message-plus",
  category: "communication",
  body: [
    [
      "path",
      {
        d: "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17h-1a.5.5 0 0 1-.5-.5z",
      },
    ],
    ["path", { d: "M12 7.5v6m-3-3h6", animate: true }],
  ],
  motion: "pop",
};
