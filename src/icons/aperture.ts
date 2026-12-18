import type { IconData } from "./types.js";

export const aperture: IconData = {
  name: "aperture",
  category: "media",
  body: [
    ["circle", { cx: 12, cy: 12, r: 8.5 }],
    [
      "path",
      {
        d: "M15.64 9.9 7.17 5.01m8.47 9.09V4.32M12 16.2l8.47-4.89M8.36 14.1l8.47 4.89M8.36 9.9v9.78M12 7.8l-8.47 4.89",
        animate: true,
      },
    ],
  ],
  motion: "rotate",
};
