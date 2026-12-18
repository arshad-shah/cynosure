import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cynosure as esbuildPlugin } from "../../src/adapters/esbuild";
import { inlineCss } from "../../src/adapters/inline";
import { cynosure as vitePlugin } from "../../src/adapters/vite";

/** A tiny compiled package: styles.css, per-file sheets, manifest.json, order.json and tokens.css. */
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "cy-inline-"));
  const dir = join(root, "styles");
  mkdirSync(dir);
  const files: Record<string, string> = {
    "base.css": ".cy-visually-hidden{a:1}",
    "icon.css": ".cy-icon{b:2}",
    "tooltip.css": ".cy-tooltip{c:3}",
    "button.css": ".cy-button{d:4}",
    "tree.css": ".cy-tree{e:5}",
    "dialog.css": ".cy-dialog{f:6}",
    "tokens.css": ":root{--cy-color-accent:red}",
  };
  for (const [name, css] of Object.entries(files)) writeFileSync(join(dir, name), css);
  writeFileSync(
    join(dir, "manifest.json"),
    JSON.stringify({
      Button: ["base.css", "icon.css", "button.css"],
      IconButton: ["base.css", "icon.css", "tooltip.css", "button.css"],
      Tree: ["base.css", "icon.css", "tree.css"],
      Dialog: ["base.css", "dialog.css"],
    }),
  );
  writeFileSync(
    join(dir, "order.json"),
    JSON.stringify(["base.css", "icon.css", "button.css", "dialog.css", "tooltip.css", "tree.css"]),
  );
  writeFileSync(join(root, "styles.css"), Object.values(files).join(""));
  return dir;
}

describe("inlineCss()", () => {
  const stylesDir = fixture();

  it("keeps only the listed components' stylesheets, each once, in styles.css order after the tokens", () => {
    const css = inlineCss({ components: ["Tree", "IconButton"], stylesDir });
    expect(css).toBe(
      ":root{--cy-color-accent:red}.cy-visually-hidden{a:1}.cy-icon{b:2}.cy-button{d:4}.cy-tooltip{c:3}.cy-tree{e:5}",
    );
    expect(css).not.toContain(".cy-dialog");
  });

  it("puts the product theme first instead of the default tokens", () => {
    const css = inlineCss({
      components: ["Dialog"],
      themeCss: ":host{--cy-color-accent:#e8462e}",
      stylesDir,
    });
    expect(css).toBe(":host{--cy-color-accent:#e8462e}.cy-visually-hidden{a:1}.cy-dialog{f:6}");
  });

  it("fails the build on a component the manifest does not know", () => {
    expect(() => inlineCss({ components: ["Buton"], stylesDir })).toThrow(/no component "Buton"/);
  });
});

describe("virtual:cynosure/inline with components", () => {
  const stylesDir = fixture();
  const parse = (code: string) =>
    JSON.parse(code.slice("export default ".length).replace(/;$/, "")) as string;

  it("Vite: serves only those components' CSS, with the theme", () => {
    const plugin = vitePlugin({ theme: { accent: "#e8462e" }, components: ["Button"], stylesDir });
    const code = (plugin.load as (id: string) => string)("\0virtual:cynosure/inline");
    const css = parse(code);
    expect(css).toContain(".cy-button{d:4}");
    expect(css).not.toContain(".cy-tree");
    expect(css.indexOf("--cy-color-accent:#e8462e")).toBeLessThan(css.indexOf(".cy-button"));
  });

  it("esbuild: resolves and loads the same virtual modules", () => {
    const plugin = esbuildPlugin({ theme: { accent: "#e8462e" }, components: ["Tree"], stylesDir });
    const resolvers: [RegExp, (a: { path: string }) => unknown][] = [];
    const loaders: [string, (a: { path: string }) => unknown][] = [];
    plugin.setup({
      onResolve: ({ filter }, cb) => resolvers.push([filter, cb]),
      onLoad: ({ namespace }, cb) => loaders.push([namespace, cb]),
    });
    const [[filter, resolve]] = resolvers as [
      [RegExp, (a: { path: string }) => { path: string; namespace: string }],
    ];
    expect(filter.test("virtual:cynosure/inline")).toBe(true);
    expect(filter.test("react")).toBe(false);
    const resolved = resolve({ path: "virtual:cynosure/inline" });
    const [[namespace, load]] = loaders as [
      [string, (a: { path: string }) => { contents: string; loader: string }],
    ];
    expect(namespace).toBe(resolved.namespace);
    const inline = load(resolved);
    expect(inline.loader).toBe("js");
    expect(parse(inline.contents)).toContain(".cy-tree{e:5}");
    expect(parse(inline.contents)).not.toContain(".cy-button");
    const theme = load({ path: "virtual:cynosure/theme.css" });
    expect(theme.loader).toBe("css");
    expect(theme.contents).toContain("--cy-color-accent:#e8462e");
  });

  it("esbuild: all of styles.css without components, and an unknown component fails at once", () => {
    const plugin = esbuildPlugin({ stylesDir });
    let load: ((a: { path: string }) => { contents: string }) | undefined;
    plugin.setup({ onResolve: () => {}, onLoad: (_, cb) => (load = cb as typeof load) });
    expect(parse(load?.({ path: "virtual:cynosure/inline" }).contents ?? "")).toContain(".cy-dialog{f:6}");
    expect(() => esbuildPlugin({ components: ["Nope"], stylesDir })).toThrow(/no component "Nope"/);
  });
});

describe("the real build", () => {
  it("writes order.json in styles.css order", async () => {
    const { cssSources } = await import("../../tools/build-css");
    const order = cssSources().map((f) => f.split(/[\\/]/).pop());
    expect(order[0]).toBe("base.css");
    expect(new Set(order).size).toBe(order.length);
  });
});
