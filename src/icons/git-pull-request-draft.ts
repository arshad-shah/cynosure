import type { IconData } from "./types.js";

export const gitPullRequestDraft: IconData = {
  name: "git-pull-request-draft",
  category: "development",
  body: [
    ["circle", { cx: 6.5, cy: 5.5, r: 2 }],
    ["circle", { cx: 6.5, cy: 18.5, r: 2 }],
    ["circle", { cx: 17.5, cy: 18.5, r: 2 }],
    ["path", { d: "M6.5 7.5v9" }],
    ["path", { d: "M17.5 5.5h.01m-.01 4.25h.01M17.5 14h.01", animate: true }],
  ],
  motion: "pop",
};
