import { expect, fn, waitFor, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { plus } from "../../icons/plus.js";
import { contrast } from "../../test/color.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { CynosureTheme } from "../../theme/CynosureTheme.js";
import { Button } from "../Button/Button.js";
import { Stack } from "../Stack/Stack.js";
import { CodeBlock } from "./CodeBlock.js";

const CODE = `import { defineConfig } from "vite";

export default defineConfig({
  base: "/cynosure/",
  build: { target: "es2022", sourcemap: true, reportCompressedSize: false, chunkSizeWarningLimit: 2048 },
});
`;

/** A stand-in highlighter: wraps keywords in spans, as Shiki or Prism output would. */
const highlight = (code: string) =>
  code.split(/(\b(?:import|export|default|from)\b)/).map((part, i) =>
    /^(import|export|default|from)$/.test(part) ? (
      <span key={i} className="kw" style={{ color: "var(--cy-color-accent-text)" }}>
        {part}
      </span>
    ) : (
      part
    ),
  );

const meta = preview.meta({
  title: "Components/Feedback and display/CodeBlock",
  component: CodeBlock,
  args: { code: CODE, title: "vite.config.ts", language: "ts", copy: fn() },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    lineNumbers: { control: "boolean" },
    wrap: { control: "boolean" },
    copyable: { control: "boolean" },
  },
  decorators: [(Story) => <div style={{ maxWidth: 520 }}>{Story()}</div>],
});

const pre = (el: Element) => el.querySelector("pre") as HTMLElement;

export const CodeWithAHeader = meta.story({
  tags: ["visual"],
  play: async ({ canvas, canvasElement }) => {
    const figure = canvas.getByRole("figure", { name: "vite.config.ts" });
    await expect(figure).toBeVisible();
    // The code is exactly the text given, without the trailing new line.
    await expect(pre(canvasElement).textContent).toBe(CODE.replace(/\n$/, ""));
    await expect(canvas.getByRole("button", { name: "Copy" })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "vite.config.ts" })).toBe(pre(canvasElement));
  },
});

export const CopyingTheCode = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Copy" }));
    await expect(args.copy).toHaveBeenCalledWith(CODE);
    await waitFor(() => expect(canvas.getByRole("button", { name: "Copied" })).toBeVisible());
  },
});

export const LongLinesScrollWithTheKeyboard = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    const code = pre(canvasElement);
    await expect(code.scrollWidth).toBeGreaterThan(code.clientWidth);
    // The scrolling code is a tab stop (after the copy button), so keyboard users can scroll it.
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Copy" })).toHaveFocus();
    await userEvent.tab();
    await expect(code).toHaveFocus();
    code.scrollLeft = 80;
    await expect(code.scrollLeft).toBeGreaterThan(0);
  },
});

export const LineNumbers = meta.story({
  args: { lineNumbers: true },
  play: async ({ canvasElement }) => {
    const gutter = canvasElement.querySelector(".cy-code-block-gutter") as HTMLElement;
    await expect(gutter).toHaveAttribute("aria-hidden", "true");
    const numbers = [...gutter.children].map((n) => n.textContent);
    await expect(numbers).toEqual(["1", "2", "3", "4", "5", "6"]);
    // Numbers line up with the lines: same line height, same total height.
    const code = canvasElement.querySelector("code") as HTMLElement;
    await expect(
      Math.abs(gutter.children[0]?.getBoundingClientRect().height as number) -
        Number.parseFloat(getComputedStyle(code).lineHeight),
    ).toBeLessThan(1);
    await expect(getComputedStyle(gutter).userSelect).toBe("none");
    // Numbers are not part of the code's text (selection and copy).
    await expect(pre(canvasElement).textContent).not.toContain("1import");
  },
});

export const BringYourOwnHighlighter = meta.story({
  args: { highlight },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const keywords = [...canvasElement.querySelectorAll(".kw")].map((k) => k.textContent);
    await expect(keywords).toEqual(["import", "from", "export", "default"]);
    await expect(pre(canvasElement).textContent).toBe(CODE.replace(/\n$/, ""));
    // Copy still copies the plain source.
    await userEvent.click(canvas.getByRole("button", { name: "Copy" }));
    await expect(args.copy).toHaveBeenCalledWith(CODE);
  },
});

export const Wrapped = meta.story({
  args: { wrap: true, lineNumbers: true },
  play: async ({ canvas, canvasElement }) => {
    const code = pre(canvasElement);
    // Wrapping: no sideways scroll, so no scroll region, and no line numbers (they would not line up).
    await expect(code.scrollWidth).toBeLessThanOrEqual(code.clientWidth);
    await expect(code).not.toHaveAttribute("tabindex");
    await expect(canvas.queryByRole("region")).toBeNull();
    await expect(canvasElement.querySelector(".cy-code-block-gutter")).toBeNull();
  },
});

export const TallCodeScrolls = meta.story({
  args: {
    code: Array.from({ length: 80 }, (_, i) => `line ${i + 1}`).join("\n"),
    title: undefined,
    language: "txt",
  },
  play: async ({ canvas, canvasElement }) => {
    const body = canvasElement.querySelector(".cy-code-block-body") as HTMLElement;
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    // Without a title the language heads the block and names the region.
    await expect(canvas.getByRole("region", { name: "txt" })).toBeVisible();
  },
});

export const Bare = meta.story({
  args: { title: undefined, language: undefined, copyable: false, labels: { region: "Example" } },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector(".cy-code-block-header")).toBeNull();
    await expect(canvas.getByRole("figure", { name: "Example" })).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.getByRole("region", { name: "Example" })).toBeVisible();
  },
});

export const NamesAndDefaults = meta.story({
  render: () => (
    <Stack gap="4">
      <CodeBlock code="npm i" title={<strong>Install</strong>} language="sh" className="element-title" />
      <CodeBlock code="plain" className="no-title" />
    </Stack>
  ),
  play: async ({ canvas, canvasElement }) => {
    // A title that is an element still names the figure; the scroll region falls back to the language.
    await expect(canvas.getByRole("figure", { name: "Install" })).toHaveClass("element-title");
    await expect(canvas.getByRole("region", { name: "sh" })).toBeVisible();
    // No title or language: the header holds only the copy button, and the block is called "Code".
    const bare = canvasElement.querySelector(".no-title") as HTMLElement;
    await expect(bare).toHaveAccessibleName("Code");
    await expect(bare.querySelector(".cy-code-block-title")?.textContent).toBe("");
    await expect(bare.querySelector("code")).not.toHaveAttribute("data-language");
  },
});

export const ReadableInLightAndDark = meta.story({
  args: { highlight, lineNumbers: true },
  render: (args) => (
    <Stack gap="4">
      {(["light", "dark"] as const).map((mode) => (
        <CynosureTheme key={mode} mode={mode}>
          <div className="surface">
            <CodeBlock {...args} title={`${mode}.ts`} />
          </div>
        </CynosureTheme>
      ))}
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    for (const surface of canvasElement.querySelectorAll(".surface")) {
      const block = getComputedStyle(surface.querySelector(".cy-code-block") as Element);
      const header = getComputedStyle(surface.querySelector(".cy-code-block-header") as Element);
      const colour = (sel: string) => getComputedStyle(surface.querySelector(sel) as Element).color;
      await expect(contrast(colour("code"), block.backgroundColor)).toBeGreaterThanOrEqual(4.5);
      await expect(contrast(colour(".kw"), block.backgroundColor)).toBeGreaterThanOrEqual(4.5);
      await expect(contrast(colour(".cy-code-block-gutter"), block.backgroundColor)).toBeGreaterThanOrEqual(
        4.5,
      );
      await expect(contrast(colour(".cy-code-block-title"), header.backgroundColor)).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  },
});

export const MarkedLines = meta.story({
  args: {
    code: "let i = 0;\nwhile (i < 3) {\n  i++;\n}",
    language: "ts",
    lineNumbers: true,
    activeLines: [3],
  },
  play: async ({ canvasElement }) => {
    const mark = canvasElement.querySelector(".cy-code-block-mark") as HTMLElement;
    const pre = canvasElement.querySelector(".cy-code-block-pre") as HTMLElement;
    // The band covers the third line: two line heights below the top padding, one line tall.
    const line = Number.parseFloat(getComputedStyle(pre).lineHeight);
    const pad = Number.parseFloat(getComputedStyle(pre).paddingTop);
    await expect(mark.getBoundingClientRect().top - pre.getBoundingClientRect().top).toBeCloseTo(
      pad + 2 * line,
      0,
    );
    await expect(mark.getBoundingClientRect().height).toBeCloseTo(line, 0);
    await expect(canvasElement.querySelector("[data-active]")).toHaveTextContent("3");
    await expect(canvasElement.querySelector("figure > .cy-visually-hidden")).toHaveTextContent(
      "Line 3 highlighted",
    );
  },
});

export const SeveralMarkedLines = meta.story({
  args: { code: "a\nb\nc", activeLines: [1, 2, 9] },
  play: async ({ canvasElement }) => {
    // Lines that do not exist are ignored; the rest are read out together.
    await expect(canvasElement.querySelectorAll(".cy-code-block-mark")).toHaveLength(2);
    await expect(canvasElement.querySelector("figure > .cy-visually-hidden")).toHaveTextContent(
      "Lines 1, 2 highlighted",
    );
  },
});

const onInsert = fn();

export const ActionsBesideTheCopyButton = meta.story({
  tags: ["visual"],
  render: (args) => {
    const actions = (
      <Button size="sm" variant="ghost" icon={plus} onClick={onInsert}>
        Insert into editor
      </Button>
    );
    return (
      <Stack gap="4">
        <div data-testid="ltr">
          <CodeBlock {...args} actions={actions} />
        </div>
        <div data-testid="rtl" dir="rtl">
          <CodeBlock {...args} title="rtl.config.ts" actions={actions} />
        </div>
        <div data-testid="narrow" style={{ inlineSize: 260 }}>
          <CodeBlock {...args} title="a-very-long-file-name.config.ts" actions={actions} />
        </div>
        <div data-testid="only">
          <CodeBlock code="select 1" copyable={false} actions={actions} />
        </div>
      </Stack>
    );
  },
  play: async ({ canvas, userEvent }) => {
    onInsert.mockClear();
    const ltr = within(canvas.getByTestId("ltr"));
    const insert = ltr.getByRole("button", { name: "Insert into editor" });
    const copy = ltr.getByRole("button", { name: "Copy" });
    // In the header, on the copy button's line, before it in the reading direction.
    const title = (
      canvas.getByTestId("ltr").querySelector(".cy-code-block-title") as Element
    ).getBoundingClientRect();
    const box = (el: Element) => el.getBoundingClientRect();
    await expect(box(insert).right).toBeLessThanOrEqual(box(copy).left);
    await expect(box(insert).left).toBeGreaterThanOrEqual(title.right);
    await expect(
      Math.abs(box(insert).top + box(insert).height / 2 - (box(copy).top + box(copy).height / 2)),
    ).toBeLessThan(1);
    const rtl = within(canvas.getByTestId("rtl"));
    await expect(box(rtl.getByRole("button", { name: "Insert into editor" })).left).toBeGreaterThanOrEqual(
      box(rtl.getByRole("button", { name: "Copy" })).right,
    );
    // Keyboard: the action, then copy, then the code region.
    insert.focus();
    await userEvent.keyboard("{Enter}");
    await expect(onInsert).toHaveBeenCalledTimes(1);
    await userEvent.tab();
    await expect(copy).toHaveFocus();
    await userEvent.tab();
    await expect(ltr.getByRole("region", { name: "vite.config.ts" })).toHaveFocus();
    await userEvent.click(insert);
    await expect(onInsert).toHaveBeenCalledTimes(2);
    // Narrow: the title gives way, the action and copy button keep their size and stay inside.
    const narrow = canvas.getByTestId("narrow");
    const header = narrow.querySelector(".cy-code-block-header") as HTMLElement;
    await expect(header.scrollWidth).toBeLessThanOrEqual(header.clientWidth);
    const narrowInsert = within(narrow).getByRole("button", { name: "Insert into editor" });
    await expect(box(narrowInsert).width).toBeCloseTo(box(insert).width, 0);
    await expect(box(narrowInsert).right).toBeLessThanOrEqual(box(header).right);
    // Without copy or a title the header still shows, holding the action.
    await expect(
      within(canvas.getByTestId("only")).getByRole("button", { name: "Insert into editor" }),
    ).toBeVisible();
    // Host CSS cannot move the actions out of their row.
    const { clean, hostile } = computeUnderHostileHost(canvas.getByTestId("ltr"), ".cy-code-block-actions", [
      "display",
      "align-items",
      "column-gap",
      "flex-shrink",
    ]);
    await expect(hostile).toEqual(clean);
  },
});

export const StableUnderHostileHost = meta.story({
  args: { lineNumbers: true },
  play: async ({ canvasElement }) => {
    const props = [
      "font-family",
      "font-size",
      "line-height",
      "color",
      "white-space",
      "padding-left",
      "box-sizing",
    ];
    for (const selector of [
      ".cy-code-block",
      ".cy-code-block-title",
      ".cy-code-block-pre",
      ".cy-code-block-gutter",
    ]) {
      const { clean, hostile } = computeUnderHostileHost(canvasElement, selector, props);
      await expect({ selector, ...hostile }).toEqual({ selector, ...clean });
    }
  },
});

const BIG = Array.from({ length: 5000 }, (_, i) => `line ${i + 1}`).join("\n");
const preOf = (el: Element) => el.querySelector(".cy-code-block-pre") as HTMLElement;

/** `maxLines`: very long code shows its first lines and a "Show all" button; copying always takes all of it. */
export const LongCodeShowsTheFirstLines = meta.story({
  args: {
    code: BIG,
    title: "dump.txt",
    language: undefined,
    maxLines: 20,
    lineNumbers: true,
    highlight: fn((c: string) => c),
  },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const pre = preOf(canvasElement);
    await expect(pre.textContent?.split("\n")).toHaveLength(20);
    await expect(pre).toHaveTextContent("line 20");
    await expect(pre).not.toHaveTextContent("line 21");
    // The highlighter only gets what is shown, and the gutter numbers it.
    await expect(
      (((args.highlight as ReturnType<typeof fn>).mock.lastCall ?? [""])[0] as string).split("\n"),
    ).toHaveLength(20);
    await expect(canvasElement.querySelectorAll(".cy-code-block-gutter > span")).toHaveLength(20);
    // Copy takes the whole text.
    await userEvent.click(canvas.getByRole("button", { name: "Copy" }));
    await expect(args.copy).toHaveBeenCalledWith(BIG);
    // Show all: every line, and the button says it shows less now.
    const more = canvas.getByRole("button", { name: "Show all 5,000 lines" });
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await expect(more).toHaveAttribute("aria-controls", pre.id);
    await userEvent.click(more);
    await expect(preOf(canvasElement)).toHaveTextContent("line 5000");
    const less = canvas.getByRole("button", { name: "Show less" });
    await expect(less).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(less);
    await expect(preOf(canvasElement)).not.toHaveTextContent("line 21");
  },
});

/** One enormous line (Base64): `maxChars` cuts it, and the button counts characters. */
export const OneHugeLineIsCutByCharacters = meta.story({
  args: {
    code: "QUJD".repeat(50000),
    title: undefined,
    language: undefined,
    maxChars: 4096,
    labels: { showLess: "Weniger" },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(preOf(canvasElement).textContent).toHaveLength(4096);
    await userEvent.click(canvas.getByRole("button", { name: "Show all 200,000 characters" }));
    await expect(preOf(canvasElement).textContent).toHaveLength(200000);
    await expect(canvas.getByRole("button", { name: "Weniger" })).toBeInTheDocument();
  },
});

/** Code within the limits shows whole, with no button. */
export const ShortCodeHasNoShowAll = meta.story({
  args: { maxLines: 20, maxChars: 4096 },
  play: async ({ canvas, canvasElement }) => {
    await expect(preOf(canvasElement)).toHaveTextContent("chunkSizeWarningLimit");
    await expect(canvas.queryByRole("button", { name: /Show/ })).toBeNull();
  },
});

const KINDS = [
  "comment",
  "keyword",
  "string",
  "number",
  "function",
  "type",
  "variable",
  "property",
  "operator",
  "punctuation",
  "tag",
  "attribute",
  "regexp",
] as const;
/** A stand-in tokenizer: one token of every kind, each named by its kind, plus plain text between them. */
const tokenize = fn(() => KINDS.flatMap((kind) => [{ text: kind, kind }, { text: " " }]));

/**
 * `tokenize`: your tokenizer returns `{ text, kind }` and CodeBlock colours each kind from the palette's syntax tokens,
 * readable on the code's background in light, dark and more contrast; no CSS of yours.
 */
export const TokensTakeThePalettesSyntaxColours = meta.story({
  tags: ["visual"],
  args: { code: "ignored by the stand-in", language: "ts", title: undefined, tokenize },
  render: (args) => (
    <Stack gap="4">
      {(
        [
          ["light", "normal"],
          ["dark", "normal"],
          ["light", "more"],
          ["dark", "more"],
        ] as const
      ).map(([mode, more]) => (
        <CynosureTheme key={`${mode}-${more}`} mode={mode} contrast={more}>
          <div className="surface">
            <CodeBlock {...args} title={`${mode}, ${more} contrast`} />
          </div>
        </CynosureTheme>
      ))}
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    await expect(tokenize).toHaveBeenCalledWith("ignored by the stand-in", "ts");
    for (const surface of canvasElement.querySelectorAll(".surface")) {
      const background = getComputedStyle(surface.querySelector(".cy-code-block") as Element).backgroundColor;
      const colours = new Set<string>();
      for (const kind of KINDS) {
        const token = surface.querySelector(`[data-kind="${kind}"]`) as HTMLElement;
        await expect(token).toHaveTextContent(kind);
        const colour = getComputedStyle(token).color;
        colours.add(colour);
        await expect({ kind, ok: contrast(colour, background) >= 4.5 }).toEqual({ kind, ok: true });
      }
      // The kinds are told apart by colour (punctuation shares the operators' colour).
      await expect(colours.size).toBeGreaterThanOrEqual(10);
      // The code is still the text: copying and reading it see no markup.
      await expect((surface.querySelector("code") as HTMLElement).textContent).toBe(
        KINDS.map((k) => `${k} `).join(""),
      );
    }
  },
});

/** A token of an unknown kind (or none) is plain text in the ink colour. */
export const UnknownKindsArePlain = meta.story({
  args: {
    code: "a b",
    tokenize: () => [{ text: "a", kind: "mystery" as "keyword" }, { text: " b" }],
  },
  play: async ({ canvasElement }) => {
    const code = canvasElement.querySelector("code") as HTMLElement;
    const token = canvasElement.querySelector('[data-kind="mystery"]') as HTMLElement;
    await expect(getComputedStyle(token).color).toBe(getComputedStyle(code).color);
    await expect(code).toHaveTextContent("a b");
  },
});
