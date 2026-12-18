import type { IconData } from "./types.js";

export const radar: IconData = {
  name: "radar",
  category: "data",
  body: [
    ["circle", { cx: 12, cy: 12, r: 8.5 }],
    ["path", { d: "m12 12 6-6M12 7.5a4.5 4.5 0 0 0 0 9m3.5-1.5h.01" }],
  ],
};
