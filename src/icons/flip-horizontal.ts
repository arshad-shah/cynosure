import type { IconData } from "./types.js";

export const flipHorizontal: IconData = {
  name: "flip-horizontal",
  category: "editing",
  body: [
    ["path", { d: "M12 4v16" }],
    ["path", { d: "M8.5 7v10l-5-5zm7 0v10l5-5z", animate: true }],
  ],
  motion: "flip",
};
