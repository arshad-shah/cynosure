import type { IconData } from "./types.js";

export const listTodo: IconData = {
  name: "list-todo",
  category: "editing",
  body: [
    ["path", { d: "M3.5 7.25 5.75 9.5l4-4.25", animate: true }],
    ["rect", { x: 3.5, y: 14, width: 6.5, height: 6.5, rx: 1.75 }],
    ["path", { d: "M13.5 7.25h7m-7 10h7" }],
  ],
  motion: "pop",
};
