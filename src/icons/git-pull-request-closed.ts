import type { IconData } from "./types.js";

export const gitPullRequestClosed: IconData = {
  name: "git-pull-request-closed",
  category: "development",
  body: [
    ["circle", { cx: 6.5, cy: 5.5, r: 2 }],
    ["circle", { cx: 6.5, cy: 18.5, r: 2 }],
    ["circle", { cx: 17.5, cy: 18.5, r: 2 }],
    ["path", { d: "M6.5 7.5v9m11-5.25v5.25" }],
    ["path", { d: "m15 3.5 5 5m0-5-5 5", animate: true }],
  ],
  motion: "pop",
};
