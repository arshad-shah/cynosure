/**
 * Builds Cynosure CSS with Lightning CSS (no hand-written post-processing):
 *  - dist/styles/<name>.css  one file per CSS source (base, theme, each foundation/component)
 *  - dist/styles.css         all of them, in a fixed order
 *  - src/styles/generated-css.ts  the same CSS as a string for `styles.inline` (git-ignored)
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";
import { transform } from "lightningcss";
import { createTheme, themeToCss } from "../src/tokens";
import { styleManifest } from "./style-manifest";

/** Latest evergreen engines (spec: no down-levelling for old browsers). Lightning CSS encodes major << 16. */
const TARGETS = { chrome: 130 << 16, edge: 130 << 16, firefox: 133 << 16, safari: 18 << 16 };

/** Ordered CSS sources: base first, then theme, foundations, components (alphabetical inside a group). */
export function cssSources(root = "src"): string[] {
  const group = (dir: string) =>
    existsSync(join(root, dir))
      ? readdirSync(join(root, dir), { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .map((d) => d.name)
          .sort()
          .flatMap((name) =>
            readdirSync(join(root, dir, name))
              .filter((f) => f.endsWith(".css"))
              .map((f) => join(root, dir, name, f)),
          )
      : [];
  const base = [join(root, "styles/base.css")].filter(existsSync);
  return [...base, ...group("foundations"), ...group("components")];
}

/** Stylesheets products opt into one by one (`@arshad-shah/cynosure/styles/<name>.css`). */
export const OPTIONAL = ["syntax/syntax.css"];

export function buildCss(root = "src", out = "dist"): string {
  mkdirSync(join(out, "styles"), { recursive: true });
  const parts = cssSources(root).map((file) => {
    const { code } = transform({ filename: file, code: readFileSync(file), minify: true, targets: TARGETS });
    const css = code.toString();
    writeFileSync(join(out, "styles", basename(file)), css);
    return css;
  });
  // Optional fonts (CSS + woff2 + licence) are copied verbatim; they are opt-in imports, not part of styles.css.
  const fonts = join(root, "fonts");
  if (existsSync(fonts)) {
    mkdirSync(join(out, "fonts"), { recursive: true });
    for (const file of readdirSync(fonts)) copyFileSync(join(fonts, file), join(out, "fonts", file));
  }
  // Opt-in stylesheets: built and shipped beside the others, but left out of styles.css (syntax.css styles other
  // libraries' class names, which a product should choose).
  for (const file of OPTIONAL.map((f) => join(root, f)).filter(existsSync)) {
    const { code } = transform({ filename: file, code: readFileSync(file), minify: true, targets: TARGETS });
    writeFileSync(join(out, "styles", basename(file)), code.toString());
  }
  // Which of these files each component needs (its own, its dependencies', base.css), from the source imports.
  const manifest = styleManifest(root, cssSources(root));
  writeFileSync(join(out, "styles", "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  // The order styles.css joins them in, so a subset (adapters' `components`) keeps the same cascade.
  writeFileSync(
    join(out, "styles", "order.json"),
    `${JSON.stringify(
      cssSources(root).map((f) => basename(f)),
      null,
      2,
    )}\n`,
  );
  const tokens = themeToCss(createTheme());
  writeFileSync(join(out, "styles", "tokens.css"), tokens);
  const all = tokens + parts.join("");
  writeFileSync(join(out, "styles.css"), all);
  // Typed as `string`, not inferred: an inferred literal would put the whole stylesheet into the shipped .d.ts.
  writeFileSync(
    join(root, "styles", "generated-css.ts"),
    `const css: string = ${JSON.stringify(all)};\nexport default css;\n`,
  );
  return all;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) buildCss();
