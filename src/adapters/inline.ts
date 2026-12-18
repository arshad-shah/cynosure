/**
 * The CSS a shadow root needs, built at compile time: the theme (or the default tokens), then only the stylesheets the
 * listed components need (from `styles/manifest.json`), each once and in the order `styles.css` joins them. Shared by
 * the Vite and esbuild adapters. Node only: it reads the installed package's `dist/styles/` files.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export interface InlineCssOptions {
  /** Components whose stylesheets to include (`["Button", "Tree"]`), as named in `styles/manifest.json`. */
  components: readonly string[];
  /** Theme CSS to put first (`themeToCss(…)`). Default: the package's default tokens (`styles/tokens.css`). */
  themeCss?: string | undefined;
  /** Folder holding `manifest.json`, `order.json` and the per-component files. Default: the installed package's. */
  stylesDir?: string | undefined;
}

/** The CSS for `components` only; throws on a name the manifest does not know, so a typo fails the build. */
export function inlineCss({ components, themeCss, stylesDir }: InlineCssOptions): string {
  const dir = stylesDir ?? fileURLToPath(new URL("../styles/", import.meta.url));
  const read = (file: string) => readFileSync(join(dir, file), "utf8");
  const manifest = JSON.parse(read("manifest.json")) as Record<string, string[]>;
  const order = JSON.parse(read("order.json")) as string[];
  const files = new Set<string>();
  for (const name of components) {
    const needs = manifest[name];
    if (!needs) throw new Error(`Cynosure has no component "${name}" in styles/manifest.json`);
    for (const file of needs) files.add(file);
  }
  const rank = (file: string) => {
    const at = order.indexOf(file);
    return at < 0 ? order.length : at;
  };
  const sorted = [...files].sort((a, b) => rank(a) - rank(b));
  return (themeCss ?? read("tokens.css")) + sorted.map(read).join("");
}
