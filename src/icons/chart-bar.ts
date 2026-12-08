import type { IconData } from "./types.js";

export const chartBar: IconData = {
  name: "chart-bar",
  category: "charts",
  body: [
    ["path", { d: "M4 20h16" }],
    ["path", { d: "M7 16.5V12m10 4.5V9" }],
    ["path", { d: "M12 16.5V6", animate: true }],
  ],
  motion: "lift",
};
