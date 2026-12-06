import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import config from "./docs.config.ts";
import { docs } from "./engine/build/plugin.ts";

// Where the site is served: at its own address by default, or under a sub-path (`DOCS_BASE=/cynosure/`), with
// `DOCS_URL` the published address that goes with it. See `base` and `url` in engine/config.ts.
const base = `/${(process.env.DOCS_BASE ?? config.base ?? "/").replace(/^\/+|\/+$/g, "")}/`.replace(
  /^\/\/$/,
  "/",
);
const url = process.env.DOCS_URL ?? config.url;

// The site is a Vite app: `pnpm dev` serves it; `pnpm build` (engine/build/build.ts) also writes every page as HTML.
export default defineConfig({
  base,
  plugins: [docs({ ...config, base, url }, import.meta.dirname), react()],
  // Component names are kept in the built code: an example's code is written from the components it renders.
  build: { target: "es2022", outDir: "dist", rolldownOptions: { output: { keepNames: true } } },
  server: { fs: { allow: [".."] } },
});
