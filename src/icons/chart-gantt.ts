import type { IconData } from "./types.js";

export const chartGantt: IconData = {
  name: "chart-gantt",
  category: "charts",
  body: [
    ["path", { d: "M4 4v14.5A1.5 1.5 0 0 0 5.5 20H20" }],
    ["path", { d: "M8 7h5m1.5 9H19" }],
    ["path", { d: "M10.5 11.5H18", animate: true }],
  ],
  motion: "slide",
};
