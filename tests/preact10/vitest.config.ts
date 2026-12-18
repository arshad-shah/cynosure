import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Every React import, from the library source too, resolves to this fixture's Preact 10 through preact/compat. */
const preact10 = (path: string) => fileURLToPath(new URL(`./node_modules/${path}`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^react$/, replacement: preact10("preact/compat/dist/compat.module.js") },
      { find: /^react-dom$/, replacement: preact10("preact/compat/dist/compat.module.js") },
      { find: /^react-dom\/client$/, replacement: preact10("preact/compat/client.mjs") },
      { find: /^react\/jsx-runtime$/, replacement: preact10("preact/jsx-runtime/dist/jsxRuntime.module.js") },
      {
        find: /^react\/jsx-dev-runtime$/,
        replacement: preact10("preact/jsx-runtime/dist/jsxRuntime.module.js"),
      },
      { find: /^preact$/, replacement: preact10("preact/dist/preact.module.js") },
      { find: /^preact\/hooks$/, replacement: preact10("preact/hooks/dist/hooks.module.js") },
      { find: /^preact\/test-utils$/, replacement: preact10("preact/test-utils/dist/testUtils.module.js") },
    ],
  },
  test: { include: ["*.test.tsx"], environment: "jsdom" },
});
