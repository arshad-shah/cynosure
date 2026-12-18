/** `cy check`: every Cynosure convention as a rule. Pure: returns violations, never exits. */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import ts from "@typescript/typescript6";
import { COMPONENT_GROUPS, componentGroups } from "../../component-groups";

export interface Violation {
  rule: string;
  file: string;
  line: number;
  message: string;
}

const NATIVE = new Set([
  "button",
  "a",
  "input",
  "textarea",
  "select",
  "dialog",
  "details",
  "summary",
  "option",
  "iframe",
  "video",
]);
// Emoji and common text glyphs used as fake icons.
const GLYPHS = /[\p{Extended_Pictographic}✓✔✕✖×▸▾▴◂›‹»«←→↑↓⌄⌃☰⋯]/u;

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

/** A path relative to the repository with forward slashes on every platform (the rules and reports use "src/…"). */
const posixRelative = (root: string, path: string) => relative(root, path).split(sep).join("/");

const isStory = (f: string) => f.endsWith(".stories.tsx");
const lineOf = (text: string, index: number) => text.slice(0, index).split("\n").length;

/** Classes whose own rule declares a font size (so a host `* { font-size }` cannot change them). */
function fontClasses(root: string): Set<string> {
  const found = new Set<string>();
  for (const file of walk(join(root, "src")).filter((f) => f.endsWith(".css"))) {
    const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const stack: { selector: string; own: string }[] = [];
    let buffer = "";
    for (const ch of css) {
      if (ch === "{") {
        stack.push({ selector: buffer.trim(), own: "" });
        buffer = "";
      } else if (ch === "}") {
        const block = stack.pop();
        if (block && /(^|[;\s])font(-size)?\s*:/.test(`${block.own};${buffer}`))
          for (const part of block.selector.split(",")) {
            const classes = part.match(/\.cy-[a-z0-9-]+/g);
            const last = classes?.at(-1);
            if (last && !part.trim().startsWith("&")) found.add(last.slice(1));
          }
        buffer = "";
      } else if (ch === ";" && stack.length) {
        (stack.at(-1) as { own: string }).own += `${buffer};`;
        buffer = "";
      } else buffer += ch;
    }
  }
  return found;
}

/** Hidden or structural classes that never render text, so they cannot leak a host font size. */
const INHERIT_EXEMPT = new Set([
  "cy-visually-hidden",
  "cy-hidden-value",
  "cy-choice-input",
  "cy-motion-trigger",
]);

function staticClassText(node: ts.JsxAttribute, source: ts.SourceFile): string {
  const init = node.initializer;
  if (!init) return "";
  if (ts.isStringLiteral(init)) return init.text;
  if (ts.isJsxExpression(init) && init.expression) {
    const e = init.expression;
    if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return e.text;
    if (ts.isTemplateExpression(e))
      return [e.head.text, ...e.templateSpans.map((t) => t.literal.text)].join(" ");
    return (
      e
        .getText(source)
        .match(/cy-[a-z0-9-]+/g)
        ?.join(" ") ?? ""
    );
  }
  return "";
}

function tsxRules(root: string, file: string, out: Violation[], fonts: Set<string>) {
  const rel = posixRelative(root, file);
  const text = readFileSync(file, "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const inFoundations = rel.startsWith("src/foundations/");
  const at = (node: ts.Node) => source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  const push = (rule: string, node: ts.Node, message: string) =>
    out.push({ rule, file: rel, line: at(node), message });
  // `const Tag = "button"` makes `<Tag>` and `createElement(Tag)` a native element too.
  const aliases = new Map<string, string>();
  const collect = (node: ts.Node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      ts.getCombinedNodeFlags(node) & ts.NodeFlags.Const
    ) {
      const init = ts.isAsExpression(node.initializer) ? node.initializer.expression : node.initializer;
      if (ts.isStringLiteralLike(init)) aliases.set(node.name.text, init.text);
    }
    ts.forEachChild(node, collect);
  };
  collect(source);
  /** The tag a JSX tag name or createElement/jsx first argument names: a string, or a const holding one. */
  const tagOf = (node: ts.Node): string | undefined =>
    ts.isStringLiteralLike(node) ? node.text : ts.isIdentifier(node) ? aliases.get(node.text) : undefined;
  /** A `title` key in an object literal of props (`{...{ title }}`, `createElement("span", { title })`). */
  const titleKey = (node: ts.Node | undefined) =>
    node && ts.isObjectLiteralExpression(node)
      ? node.properties.find(
          (p) =>
            (ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p)) &&
            (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) &&
            p.name.text === "title",
        )
      : undefined;
  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(source);
      const intrinsic = /^[a-z]/.test(tag) || NATIVE.has(aliases.get(tag) ?? "");
      if (!inFoundations && NATIVE.has(tag))
        push("native-elements", node, `<${tag}> outside src/foundations; use the Cynosure component`);
      else if (!inFoundations && NATIVE.has(aliases.get(tag) ?? ""))
        push(
          "native-elements",
          node,
          `<${tag}> (a "${aliases.get(tag)}") outside src/foundations; use the Cynosure component`,
        );
      if (!inFoundations && intrinsic) {
        const attrs = new Map(
          node.attributes.properties
            .filter(ts.isJsxAttribute)
            .map((a) => [a.name.getText(source), a] as const),
        );
        const role = attrs.get("role")?.initializer;
        const live =
          attrs.has("aria-live") ||
          (role !== undefined && ts.isStringLiteral(role) && /^(status|alert|log)$/.test(role.text));
        const hidden = attrs.get("className");
        if (live && hidden && staticClassText(hidden, source).split(/\s+/).includes("cy-visually-hidden"))
          push(
            "live-region",
            node,
            "hand-written hidden live region: render LiveRegion (src/foundations/LiveRegion) with useLiveMessage",
          );
      }
      for (const attr of node.attributes.properties) {
        if (ts.isJsxSpreadAttribute(attr) && intrinsic && titleKey(attr.expression))
          push("title-attr", attr, "title creates a native tooltip; use Tooltip or a label");
        if (!ts.isJsxAttribute(attr)) continue;
        const name = attr.name.getText(source);
        if (intrinsic && name === "title")
          push("title-attr", attr, "title= creates a native tooltip; use Tooltip or a label");
        if (intrinsic && name === "className") {
          const classes = staticClassText(attr, source)
            .split(/\s+/)
            .filter((c) => c.startsWith("cy-") && !c.endsWith("-"));
          const safe = classes.some((c) => c === "cy-reset" || fonts.has(c) || INHERIT_EXEMPT.has(c));
          if (classes.length && !safe)
            push(
              "inherit-chain",
              attr,
              `.${classes[0]} must carry cy-reset or declare font-size (host * rules would resize it)`,
            );
        }
      }
    }
    if (
      ts.isCallExpression(node) &&
      /(^|\.)(createElement|_?jsxs?|jsxDEV)$/.test(node.expression.getText(source)) &&
      node.arguments[0]
    ) {
      const tag = tagOf(node.arguments[0]);
      if (!inFoundations && tag && NATIVE.has(tag))
        push("native-elements", node, `${node.expression.getText(source)}("${tag}") outside src/foundations`);
      if (tag && /^[a-z]/.test(tag) && titleKey(node.arguments[1]))
        push("title-attr", node, "title creates a native tooltip; use Tooltip or a label");
    }
    if (ts.isJsxText(node) && GLYPHS.test(node.getText(source)))
      push("glyphs", node, "text or emoji glyph used as an icon; use <Icon>");
    if (
      ts.isJsxExpression(node) &&
      node.expression &&
      (ts.isStringLiteral(node.expression) || ts.isNoSubstitutionTemplateLiteral(node.expression)) &&
      GLYPHS.test(node.expression.text)
    )
      push("glyphs", node, "text or emoji glyph used as an icon; use <Icon>");
    ts.forEachChild(node, visit);
  };
  visit(source);
}

/** Removes var(...) groups (balanced) so fallback literals inside them are allowed. */
function stripVars(css: string): string {
  let out = "";
  for (let i = 0; i < css.length; i++) {
    if (css.startsWith("var(", i)) {
      let depth = 0;
      for (; i < css.length; i++) {
        if (css[i] === "(") depth++;
        else if (css[i] === ")" && --depth === 0) break;
      }
      out += "var()";
    } else out += css[i];
  }
  return out;
}

function literalRules(root: string, file: string, out: Violation[]) {
  const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    const stripped = stripVars(line);
    for (const m of stripped.matchAll(/#[0-9a-f]{3,8}\b|\b\d+(?:\.\d+)?px\b/gi))
      out.push({
        rule: "literals",
        file: posixRelative(root, file),
        line: i + 1,
        message: `literal ${m[0]}: use a --cy-* token`,
      });
  });
}

const RELATIVE_IMPORT = /(?:from\s*|import\s*\(\s*|import\s+)["'](\.{1,2}\/[^"']+)["']/g;

/** Relative imports in shipped source need explicit .js extensions so emitted .d.ts files resolve under Node ESM. */
function importRules(root: string, file: string, out: Violation[]) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(RELATIVE_IMPORT))
    if (!/\.(js|css|json|mdx|svg)$/.test(m[1] ?? ""))
      out.push({
        rule: "import-extensions",
        file: posixRelative(root, file),
        line: lineOf(text, m.index ?? 0),
        message: `import "${m[1]}" needs a .js extension (or /index.js)`,
      });
  // A component reaches another only through its own module (`../Badge/Badge.js`) or folder entry (`index.js`);
  // code two components share lives in src/foundations.
  const rel = posixRelative(root, file);
  if (!rel.startsWith("src/components/")) return;
  for (const m of text.matchAll(RELATIVE_IMPORT)) {
    const other = (m[1] ?? "").match(/^\.\.\/([A-Z]\w*)\/([^/]+)$/);
    if (other && !new RegExp(`^(${other[1]}\\.js|index\\.js)$`).test(other[2] as string))
      out.push({
        rule: "component-internals",
        file: rel,
        line: lineOf(text, m.index ?? 0),
        message: `"${m[1]}" is ${other[1]}'s internal file: move what both need to src/foundations`,
      });
  }
}

function structureRules(root: string, out: Violation[]) {
  for (const group of ["src/components", "src/foundations"]) {
    const dir = join(root, group);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).filter((n) => statSync(join(dir, n)).isDirectory())) {
      const folder = join(dir, name);
      const files = readdirSync(folder);
      const story = files.find(isStory);
      const rel = posixRelative(root, folder);
      if (!story || !readFileSync(join(folder, story), "utf8").includes("play:"))
        out.push({
          rule: "structure",
          file: rel,
          line: 1,
          message: "needs a *.stories.tsx with at least one play test",
        });
      if (!existsSync(join(folder, "README.md")))
        out.push({ rule: "structure", file: rel, line: 1, message: "needs a README.md" });
      const page = join(folder, `${name}.mdx`);
      // Docs pages follow the same rule as code: no text glyphs standing in for icons or arrows.
      if (existsSync(page))
        readFileSync(page, "utf8")
          .split("\n")
          .forEach((text, i) => {
            if (GLYPHS.test(text))
              out.push({
                rule: "glyphs",
                file: posixRelative(root, page),
                line: i + 1,
                message: "text glyph in a docs page: write the word (Left arrow, use X) or show an Icon",
              });
          });
      if (!existsSync(page) || !readFileSync(page, "utf8").includes("<Meta of={Stories}"))
        out.push({
          rule: "docs",
          file: rel,
          line: 1,
          message: `needs a hand-written ${name}.mdx docs page with <Meta of={Stories} /> (what it is, when to use it, examples, props, accessibility, tokens)`,
        });
      if (group === "src/components" && story) storyGroupRule(root, name, join(folder, story), out);
    }
  }
}

/**
 * A component sits in one README group (`- **Controls:** …`), and its stories sit in the same group in Storybook's
 * sidebar: `title: "Components/<group>/<Name>"`. One list keeps the sidebar and the documentation site in step.
 */
function storyGroupRule(root: string, name: string, story: string, out: Violation[]) {
  const readme = join(root, "README.md");
  const group = existsSync(readme) ? componentGroups(readFileSync(readme, "utf8")).get(name) : undefined;
  const file = posixRelative(root, story);
  if (!group) {
    out.push({
      rule: "story-group",
      file,
      line: 1,
      message: `${name} is in no component group: list it under one of ${COMPONENT_GROUPS.join(", ")} in the README's "## Components"`,
    });
    return;
  }
  const text = readFileSync(story, "utf8");
  const match = /title:\s*"(Components\/[^"]*)"/.exec(text);
  const want = `Components/${group}/${name}`;
  if (match?.[1] !== want)
    out.push({
      rule: "story-group",
      file,
      line: match ? lineOf(text, match.index) : 1,
      message: `story title must be "${want}" (the README lists ${name} under ${group})`,
    });
}

/** Folders that must carry an AGENTS.md with their local rules and recipes. */
export const AGENT_FOLDERS = [
  "src/tokens",
  "src/foundations",
  "src/components",
  "src/icons",
  "src/theme",
  "src/adapters",
  "tools/cli",
  ".storybook",
  "docs",
  "src/overlay",
] as const;

function agentRules(root: string, out: Violation[]) {
  if (!existsSync(join(root, "AGENTS.md")))
    out.push({ rule: "agents", file: ".", line: 1, message: "root AGENTS.md is missing" });
  for (const folder of AGENT_FOLDERS)
    if (existsSync(join(root, folder)) && !existsSync(join(root, folder, "AGENTS.md")))
      out.push({
        rule: "agents",
        file: folder,
        line: 1,
        message: "needs an AGENTS.md with this folder's rules",
      });
}

/** `IconButton` → `icon-button`, `QRCode` → `qr-code`: the kebab-case name a component's classes and stylesheet use. */
export const kebabName = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();

/** Classes any component may use: the inner reset, hidden text (base.css) and the motion hook. */
const SHARED_CLASSES = new Set(["cy-reset", "cy-visually-hidden", "cy-motion-trigger"]);

/**
 * Foundations a composite may build on, and which composites do. A foundation is the native element under a
 * component; a composite that needs that element uses the component (Button, Link, TextField…) unless it is a pattern
 * no component covers (a tab, a menu item, a whole-card link). Adding a user here is a review decision: say why in
 * src/foundations/AGENTS.md. Icon, HiddenValue and LiveRegion are parts every component may use.
 */
export const FOUNDATION_USERS: Record<string, readonly string[]> = {
  ButtonBase: [
    "Button",
    "Card",
    "ColorSwatches",
    "Disclosure",
    "ListRow",
    "Menu",
    "Menubar",
    "Select",
    "SideNav",
    "SortButton",
    "Steps",
    "Tabs",
  ],
  LinkBase: ["Button", "Card", "Link", "ListRow", "SideNav"],
  InputBase: ["CommandPalette", "TextField"],
  TextAreaBase: ["TextArea"],
  ChoiceBase: ["Checkbox", "RadioGroup", "SegmentedControl", "Switch"],
  DialogBase: ["CommandPalette", "Dialog"],
  FileInputBase: ["FileDrop", "KeyValueEditor"],
  FrameBase: ["HtmlPreview"],
  VideoBase: ["CameraView"],
};
const FREE_FOUNDATIONS = new Set(["Icon", "HiddenValue", "LiveRegion"]);

/** The class prefixes a component folder owns: its own name and every component it exports. */
function ownPrefixes(folder: string): string[] {
  const names = new Set([folder.split(/[\\/]/).pop() as string]);
  for (const f of readdirSync(folder).filter((n) => /\.tsx?$/.test(n) && !n.includes(".stories.")))
    for (const m of readFileSync(join(folder, f), "utf8").matchAll(/export (?:const|function) ([A-Z]\w*)/g))
      names.add(m[1] as string);
  return [...names].map((n) => `cy-${kebabName(n)}`);
}
const owned = (cls: string, prefixes: string[]) =>
  SHARED_CLASSES.has(cls) || prefixes.some((p) => cls === p || cls.startsWith(`${p}-`));

/**
 * Each component styles and renders only its own classes. Using another component's look means rendering that
 * component (and restyling it through its --cy-* tokens), not borrowing or overriding its classes; hidden text uses
 * the shared .cy-visually-hidden; composites reach native elements through the components that own them.
 */
function ownershipRules(root: string, out: Violation[]) {
  for (const group of ["src/components", "src/foundations"]) {
    const dir = join(root, group);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).filter((n) => statSync(join(dir, n)).isDirectory())) {
      const folder = join(dir, name);
      const prefixes = ownPrefixes(folder);
      const files = readdirSync(folder);
      for (const css of files.filter((f) => f.endsWith(".css"))) {
        const rel = posixRelative(root, join(folder, css));
        if (css !== `${kebabName(name)}.css`)
          out.push({
            rule: "own-styles",
            file: rel,
            line: 1,
            message: `${name}'s stylesheet is ${kebabName(name)}.css, one per component folder`,
          });
        const text = readFileSync(join(folder, css), "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) =>
          m.replace(/[^\n]/g, " "),
        );
        for (const m of text.matchAll(/\.(cy-[a-z0-9-]+)/g))
          if (!owned(m[1] as string, prefixes))
            out.push({
              rule: "own-styles",
              file: rel,
              line: lineOf(text, m.index ?? 0),
              message: `.${m[1]} belongs to another component: render that component and set its --cy-* tokens, or style a class of your own`,
            });
        for (const m of text.matchAll(/clip-path:\s*inset\(50%\)/g))
          out.push({
            rule: "hidden-text",
            file: rel,
            line: lineOf(text, m.index ?? 0),
            message:
              "hand-written visually-hidden rule: use the shared .cy-visually-hidden class (base.css) or VisuallyHidden",
          });
      }
      for (const file of files.filter((f) => f.endsWith(".tsx") && !isStory(f))) {
        const path = join(folder, file);
        const rel = posixRelative(root, path);
        const text = readFileSync(path, "utf8");
        const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
        const at = (node: ts.Node) => source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
        const strings = (node: ts.Node, found: ts.Node[] = []) => {
          if (
            ts.isStringLiteral(node) ||
            ts.isNoSubstitutionTemplateLiteral(node) ||
            ts.isTemplateHead(node) ||
            ts.isTemplateMiddle(node) ||
            ts.isTemplateTail(node)
          )
            found.push(node);
          ts.forEachChild(node, (c) => {
            strings(c, found);
          });
          return found;
        };
        const visit = (node: ts.Node) => {
          if (ts.isJsxAttribute(node) && node.name.getText(source) === "className" && node.initializer)
            for (const lit of strings(node.initializer))
              for (const m of lit
                .getText(source)
                .matchAll(/(?<![\w$-])cy-[a-z0-9]+(?:-[a-z0-9]+)*(?![\w$-])/g))
                if (!owned(m[0], prefixes))
                  out.push({
                    rule: "own-classes",
                    file: rel,
                    line: at(lit),
                    message: `${m[0]} belongs to another component: render that component instead of borrowing its class`,
                  });
          if (
            group === "src/components" &&
            ts.isImportDeclaration(node) &&
            ts.isStringLiteral(node.moduleSpecifier) &&
            /\/foundations\/[A-Z]\w*\//.test(node.moduleSpecifier.text) &&
            !node.importClause?.isTypeOnly
          ) {
            const base = (
              node.moduleSpecifier.text.match(/\/foundations\/([A-Z]\w*)\//) as RegExpMatchArray
            )[1] as string;
            if (!FREE_FOUNDATIONS.has(base) && !(FOUNDATION_USERS[base] ?? []).includes(name))
              out.push({
                rule: "foundation-use",
                file: rel,
                line: at(node),
                message: `${name} builds on ${base} directly: use the component that owns that element, or add ${name} to FOUNDATION_USERS with the reason in src/foundations/AGENTS.md`,
              });
          }
          ts.forEachChild(node, visit);
        };
        visit(source);
      }
    }
  }
}

/**
 * Story files are CSF Next (CSF factories): the default export of `.storybook/preview` builds the meta
 * (`const meta = preview.meta({...})`), every exported story is `meta.story(...)`, and nothing is exported by default.
 * The stories are then typed against the preview's addons and globals, and every reader of story files (this check,
 * the docs site's canvases) sees one shape. Returns the meta's own tags, which the serial rule reads.
 */
function csfNextRules(rel: string, text: string, out: Violation[]): { metaTags: string[] } {
  const source = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const at = (node: ts.Node) => source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  const push = (line: number, message: string) => out.push({ rule: "csf-next", file: rel, line, message });
  let preview: string | undefined;
  let meta: ts.CallExpression | undefined;
  for (const statement of source.statements) {
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      /(^|\/)\.storybook\/preview(\.tsx?)?$/.test(statement.moduleSpecifier.text)
    )
      preview = statement.importClause?.name?.text;
    if (ts.isExportAssignment(statement))
      push(at(statement), "no default export: the meta comes from preview.meta() and is found without one");
    if (!ts.isVariableStatement(statement)) continue;
    const exported = statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    for (const declaration of statement.declarationList.declarations) {
      const init = declaration.initializer;
      const name = declaration.name.getText(source);
      const calls = (object: string, method: string) =>
        init !== undefined &&
        ts.isCallExpression(init) &&
        ts.isPropertyAccessExpression(init.expression) &&
        init.expression.expression.getText(source) === object &&
        init.expression.name.text === method;
      if (name === "meta") {
        if (preview && calls(preview, "meta")) meta = init as ts.CallExpression;
        else
          push(
            at(declaration),
            'build the meta with the preview: `import preview from "…/.storybook/preview"; const meta = preview.meta({...})`',
          );
      } else if (exported && !calls("meta", "story"))
        push(at(declaration), `story ${name} must be \`meta.story({...})\` (CSF Next), not a plain object`);
    }
  }
  if (!meta && !out.some((v) => v.rule === "csf-next" && v.file === rel))
    push(1, "no `const meta = preview.meta({...})`: story files are CSF Next");
  const input = meta?.arguments[0];
  const tags =
    input && ts.isObjectLiteralExpression(input)
      ? input.properties.find(
          (p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && p.name.getText(source) === "tags",
        )?.initializer
      : undefined;
  return {
    metaTags:
      tags && ts.isArrayLiteralExpression(tags)
        ? tags.elements.filter(ts.isStringLiteralLike).map((e) => e.text)
        : [],
  };
}

/** `Math.min(Math.max(v, lo), hi)` and its mirror: a clamp written by hand. `clamp` in foundations/math.ts is the one. */
function clampRules(root: string, file: string, out: Violation[]) {
  const rel = posixRelative(root, file);
  if (rel === "src/foundations/math.ts") return;
  const text = readFileSync(file, "utf8");
  if (!/Math\.(min|max)/.test(text)) return;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const mathCall = (node: ts.Node, name: "min" | "max"): node is ts.CallExpression =>
    ts.isCallExpression(node) &&
    node.expression.getText(source) === `Math.${name}` &&
    node.arguments.length === 2;
  const visit = (node: ts.Node) => {
    for (const [outer, inner] of [
      ["min", "max"],
      ["max", "min"],
    ] as const)
      if (mathCall(node, outer) && node.arguments.some((a) => mathCall(a, inner)))
        out.push({
          rule: "hand-clamp",
          file: rel,
          line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1,
          message: `Math.${outer}(Math.${inner}(…)) is a hand-written clamp: use clamp from src/foundations/math.ts`,
        });
    ts.forEachChild(node, visit);
  };
  visit(source);
}

export function check(root: string): Violation[] {
  const out: Violation[] = [];
  const fonts = fontClasses(root);
  const files = walk(join(root, "src"));
  for (const file of files) {
    const rel = posixRelative(root, file);
    if (
      file.endsWith(".tsx") &&
      !isStory(file) &&
      !rel.startsWith("src/docs/") &&
      !rel.startsWith("src/test/")
    )
      tsxRules(root, file, out, fonts);
    if (
      /\.tsx?$/.test(file) &&
      !isStory(file) &&
      !rel.startsWith("src/docs/") &&
      !rel.startsWith("src/test/")
    )
      importRules(root, file, out);
    if (/\.tsx?$/.test(file) && !isStory(file) && rel.startsWith("src/")) clampRules(root, file, out);
    if (
      (rel.startsWith("src/components/") || rel.startsWith("src/foundations/")) &&
      (file.endsWith(".css") || (file.endsWith(".tsx") && !isStory(file)))
    )
      literalRules(root, file, out);
    if (isStory(file)) {
      const text = readFileSync(file, "utf8");
      const csf = csfNextRules(rel, text, out);
      // Emulated media features, the real pointer and real keys act on the whole page, which test files share in
      // parallel frames: such a story file runs in the "serial" project (vitest.config.ts), one file at a time.
      const pageWide = /\b(emulateMedia|realHover|pressKey)\(/.exec(text);
      if (pageWide && !csf.metaTags.includes("serial"))
        out.push({
          rule: "serial-stories",
          file: rel,
          line: lineOf(text, pageWide.index),
          message: `${pageWide[1]} acts on the whole page: tag the file's meta "serial" so it runs one file at a time`,
        });
      // Touch stories only pass under the touch project's emulation; on the published Storybook they would fail.
      for (const m of text.matchAll(/tags:\s*\[([^\]]*)\]/g))
        if (/["']touch["']/.test(m[1] ?? "") && !/["']!dev["']/.test(m[1] ?? ""))
          out.push({
            rule: "touch-hidden",
            file: rel,
            line: lineOf(text, m.index ?? 0),
            message: 'a story tagged "touch" also needs "!dev" (it only passes under touch emulation)',
          });
    }
    if (/\.(tsx?|css|mdx?)$/.test(file) && !file.endsWith("AGENTS.md")) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/TODO\(cy\)/g))
        out.push({
          rule: "scaffold-todo",
          file: rel,
          line: lineOf(text, m.index ?? 0),
          message: "finish the scaffold: replace TODO(cy)",
        });
    }
  }
  structureRules(root, out);
  ownershipRules(root, out);
  agentRules(root, out);
  return out;
}
