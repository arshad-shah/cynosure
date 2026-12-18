import type { IconData } from "./types.js";

export const alertOctagon: IconData = {
  name: "alert-octagon",
  category: "status",
  body: [
    ["path", { d: "M8.5 3.5h7l5 5v7l-5 5h-7l-5-5v-7z" }],
    ["path", { d: "M12 8v4.5M12 16h.01", animate: true }],
  ],
  motion: "pop",
};
