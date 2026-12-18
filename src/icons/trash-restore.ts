import type { IconData } from "./types.js";

export const trashRestore: IconData = {
  name: "trash-restore",
  category: "actions",
  body: [
    ["path", { d: "M4 7h16M9.5 7V4h5v3m-8 0 .8 12.2a1 1 0 0 0 1 .8h7.4a1 1 0 0 0 1-.8L17.5 7" }],
    ["path", { d: "M12 17.5v-7.25m-2.5 2.5 2.5-2.5 2.5 2.5", animate: true }],
  ],
  motion: "lift",
};
