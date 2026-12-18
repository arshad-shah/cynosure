// Builds the fixture with Vite (already a dev dependency): bundles content.tsx (against the built package in dist/) into extension/content.js, and
// writes the hostile page's stylesheet from src/test/hostile.ts plus page/extra.css, so the hostile rules have one
// source. Run after `pnpm build`.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "vite";

const here = import.meta.dirname;
const root = join(here, "..", "..");

const hostileTs = readFileSync(join(root, "src/test/hostile.ts"), "utf8");
const preflight = hostileTs.match(/export const hostileHostCss = `([\s\S]*?)`;/)?.[1];
if (!preflight) throw new Error("src/test/hostile.ts no longer exports hostileHostCss as a template string");
writeFileSync(join(here, "page/hostile.css"), preflight + readFileSync(join(here, "page/extra.css"), "utf8"));

await build({
  configFile: false,
  logLevel: "warn",
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    outDir: join(here, "extension"),
    emptyOutDir: false,
    minify: false,
    // "use client" in dist/ means nothing to a content script; the bundler warns once per file.
    rollupOptions: { onwarn: (w, warn) => w.code !== "MODULE_LEVEL_DIRECTIVE" && warn(w) },
    lib: {
      entry: join(here, "content.tsx"),
      formats: ["iife"],
      name: "cynosureFixture",
      fileName: () => "content.js",
    },
  },
});
