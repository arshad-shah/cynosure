import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { clientBanner } from "./tools/banner";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};
/** Every runtime and peer dependency stays an import (never bundled), so products get one copy and its fixes. */
const external = [...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.peerDependencies ?? {})].map(
  (name) => new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}($|/)`),
);

/** Modules that are data, not code: a source map of them only doubles their size in the package. */
const UNMAPPED = [/styles\/generated-css\.js$/, /icons\/keywords\.js$/];
const dropDataMaps = (): Plugin => ({
  name: "cynosure:drop-data-maps",
  generateBundle(_, bundle) {
    for (const [file, chunk] of Object.entries(bundle)) {
      if (chunk.type !== "chunk" || !UNMAPPED.some((re) => re.test(file))) continue;
      chunk.code = chunk.code.replace(/\n?\/\/# sourceMappingURL=.*$/, "");
      delete bundle[`${file}.map`];
    }
  },
});

/** Library build: one ESM module per source module so consumers tree-shake. CSS is built by tools/build-css.ts. */
export default defineConfig({
  plugins: [react(), dropDataMaps()],
  build: {
    emptyOutDir: false,
    target: "es2023",
    minify: "esbuild",
    sourcemap: true,
    lib: {
      formats: ["es"],
      entry: {
        index: "src/index.ts",
        "icons/index": "src/icons/index.ts",
        "icons/by-name": "src/icons/by-name.ts",
        "brands/index": "src/brands/index.ts",
        "entries/tokens": "src/entries/tokens.ts",
        "styles/inline": "src/styles/inline.ts",
        "adapters/vite/index": "src/adapters/vite/index.ts",
        "adapters/astro/index": "src/adapters/astro/index.ts",
        "adapters/esbuild/index": "src/adapters/esbuild/index.ts",
      },
    },
    rollupOptions: {
      external: [...external, /^node:/],
      output: {
        preserveModules: true,
        preserveModulesRoot: "src",
        entryFileNames: "[name].js",
        banner: (chunk) => clientBanner(chunk),
      },
    },
  },
});
