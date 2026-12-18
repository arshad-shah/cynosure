/**
 * Optional esbuild adapter (also for tools built on esbuild, such as extforge). The same virtual modules as the Vite
 * adapter, so an extension's shadow root gets its CSS at compile time:
 *  - `virtual:cynosure/inline`: a string of the theme plus Cynosure's CSS, all of it or, with `components`, only the
 *    stylesheets those components need (each once, in `styles.css` order). Adopt it with `new CSSStyleSheet()`.
 *  - `virtual:cynosure/theme.css`: the product theme as CSS.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createTheme, type ThemeInput, themeToCss } from "../../tokens/index.js";
import { inlineCss } from "../inline.js";

export interface CynosureEsbuildOptions {
  theme?: ThemeInput;
  /** Selector the theme is declared on (default: :root and :host). */
  selector?: string;
  /** Limit `virtual:cynosure/inline` to these components' stylesheets (`["Button", "Tree"]`). Default: all. */
  components?: readonly string[] | undefined;
  /** Folder of the compiled stylesheets, `manifest.json` and `order.json` (defaults to the installed package's). */
  stylesDir?: string | undefined;
}

/** The subset of esbuild's plugin contract this adapter uses (no dependency on esbuild's types). */
export interface CynosureEsbuildBuild {
  onResolve(
    options: { filter: RegExp },
    callback: (args: { path: string }) => { path: string; namespace: string } | undefined,
  ): void;
  onLoad(
    options: { filter: RegExp; namespace: string },
    callback: (args: { path: string }) => { contents: string; loader: "js" | "css" } | undefined,
  ): void;
}
export interface CynosureEsbuildPlugin {
  name: "cynosure";
  setup(build: CynosureEsbuildBuild): void;
}

const NAMESPACE = "cynosure";
const IDS = /^virtual:cynosure\/(inline|theme\.css)$/;

export function cynosure(options: CynosureEsbuildOptions = {}): CynosureEsbuildPlugin {
  // Built eagerly so an invalid theme or an unknown component fails the build immediately.
  const themeCss = themeToCss(createTheme(options.theme), options.selector);
  const stylesDir = options.stylesDir ?? fileURLToPath(new URL("../../styles/", import.meta.url));
  const inline = () =>
    options.components
      ? inlineCss({ components: options.components, themeCss, stylesDir })
      : `${readFileSync(join(stylesDir, "..", "styles.css"), "utf8")}\n${themeCss}`;
  if (options.components) inline();
  return {
    name: "cynosure",
    setup(build) {
      build.onResolve({ filter: IDS }, ({ path }) => ({ path, namespace: NAMESPACE }));
      build.onLoad({ filter: /.*/, namespace: NAMESPACE }, ({ path }) => {
        if (path === "virtual:cynosure/theme.css") return { contents: themeCss, loader: "css" };
        if (path === "virtual:cynosure/inline")
          return { contents: `export default ${JSON.stringify(inline())};`, loader: "js" };
        return undefined;
      });
    },
  };
}
