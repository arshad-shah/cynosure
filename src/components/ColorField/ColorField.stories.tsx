import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import preview from "../../../.storybook/preview";
import { backdrop, contrast } from "../../test/color.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { shownFully } from "../../test/settle.js";
import { ColorSwatches } from "../ColorSwatches/ColorSwatches.js";
import { ColorField, readColor } from "./ColorField.js";

const meta = preview.meta({
  title: "Components/Controls/ColorField",
  component: ColorField,
  args: { label: "Accent", defaultValue: "rgb(51 102 255)", format: "hex", onChange: fn() },
  argTypes: {
    format: { control: "inline-radio", options: ["hex", "rgb", "hsl", "oklch"] },
    alpha: { control: "boolean" },
    disabled: { control: "boolean" },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    inline: { control: "boolean" },
  },
  decorators: [(Story) => <div style={{ maxWidth: 300 }}>{Story()}</div>],
});

type EyeDropperWindow = Window & { EyeDropper?: unknown };
const swatch = (root: HTMLElement) => root.querySelector(".cy-color-field-swatch") as HTMLElement;
const painted = (el: HTMLElement) => getComputedStyle(el).getPropertyValue("--_c").trim();

export const TypeAnyCssColour = meta.story({
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "Accent" });
    // Values are written in the chosen format.
    await expect(input).toHaveValue("#3366ff");
    await userEvent.clear(input);
    await userEvent.type(input, "royalblue{Enter}");
    await expect(input).toHaveValue("#4169e1");
    await expect(args.onChange).toHaveBeenLastCalledWith("#4169e1");
    await expect(painted(swatch(canvasElement))).toBe("rgb(65 105 225 / 1)");
    await userEvent.clear(input);
    await userEvent.type(input, "oklch(62.8% 0.2577 29.23)");
    await userEvent.tab();
    await expect(input).toHaveValue("#ff0000");
  },
});

export const InvalidTextIsExplained = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "Accent" });
    await userEvent.clear(input);
    await userEvent.type(input, "not a colour");
    await userEvent.tab();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(canvas.getByText(/Enter a colour such as/)).toBeVisible();
    await expect(input).toHaveAccessibleDescription(/Enter a colour such as/);
    await expect(args.onChange).not.toHaveBeenCalled();
    // Fixing it clears the error.
    await userEvent.clear(input);
    await userEvent.type(input, "teal{Enter}");
    await expect(input).not.toHaveAttribute("aria-invalid");
    await expect(input).toHaveValue("#008080");
  },
});

/** A form will not submit while the text is not a colour (it would send the last good one). */
export const InvalidTextBlocksTheForm = meta.story({
  args: { name: "accent" },
  render: (args) => (
    <form data-testid="form">
      <ColorField {...args} />
    </form>
  ),
  play: async ({ canvas, userEvent }) => {
    const form = canvas.getByTestId("form") as HTMLFormElement;
    const input = canvas.getByRole("textbox", { name: "Accent" }) as HTMLInputElement;
    await userEvent.clear(input);
    await userEvent.type(input, "not a colour");
    await expect(form.checkValidity()).toBe(false);
    await expect(input.validationMessage).toMatch(/Enter a colour such as/);
    // Fixed, or put back by a reset: the form submits again.
    await userEvent.clear(input);
    await userEvent.type(input, "teal{Enter}");
    await expect(form.checkValidity()).toBe(true);
    await userEvent.clear(input);
    await userEvent.type(input, "nope");
    form.reset();
    await waitFor(() => expect(input).toHaveValue("#3366ff"));
    await expect(form.checkValidity()).toBe(true);
  },
});

/** Keys that belong to an input method's composition are not the field's: Enter does not commit. */
export const EnterWhileComposingDoesNotCommit = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "Accent" });
    await userEvent.clear(input);
    await userEvent.type(input, "teal");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, isComposing: true }));
    // Safari reports the composing Enter only as keyCode 229.
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, keyCode: 229 }));
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(input).toHaveValue("teal");
  },
});

export const OutputFormats = meta.story({
  render: (args) => (
    <>
      <ColorField {...args} label="Hex" defaultValue="red" format="hex" />
      <ColorField {...args} label="Rgb" defaultValue="red" format="rgb" />
      <ColorField {...args} label="Oklch" defaultValue="red" format="oklch" />
    </>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Hex" })).toHaveValue("#ff0000");
    await expect(canvas.getByRole("textbox", { name: "Rgb" })).toHaveValue("rgb(255 0 0)");
    await expect(canvas.getByRole("textbox", { name: "Oklch" })).toHaveValue("oklch(62.8% 0.258 29.2)");
  },
});

export const PickerAreaAndHue = meta.story({
  args: { defaultValue: "red" },
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "Accent" });
    await userEvent.click(canvas.getByRole("button", { name: "Choose colour" }));
    const panel = await canvas.findByRole("dialog", { name: "Choose colour" });
    await shownFully(panel);
    const area = canvas.getByRole("slider", { name: "Saturation and brightness" });
    // The area is a usable size (it once collapsed to the swatch's width inside the popover).
    await expect(area.getBoundingClientRect().width).toBeGreaterThanOrEqual(160);
    await expect(area).toHaveAttribute("aria-valuetext", "Saturation and brightness: 100%, 100%");
    // Keyboard: Left lowers saturation, Down lowers brightness; Shift moves ten times as far.
    area.focus();
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}{ArrowDown}");
    await expect(area).toHaveAttribute("aria-valuetext", "Saturation and brightness: 90%, 99%");
    // Pointer: the bottom-left corner is black.
    const box = area.getBoundingClientRect();
    area.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 3,
        isPrimary: true,
        clientX: box.left - 200,
        clientY: box.bottom + 200,
      }),
    );
    area.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 3, isPrimary: true }));
    await waitFor(() => expect(input).toHaveValue("#000000"));
    // Hue: back to a full colour, then turn the hue to green.
    area.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 3,
        isPrimary: true,
        clientX: box.right + 200,
        clientY: box.top - 200,
      }),
    );
    area.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 3, isPrimary: true }));
    const hue = canvas.getByRole("slider", { name: "Hue" });
    // The hue track is thick enough to read as a colour strip.
    const strip = (hue.closest(".cy-color-field-hue") as Element).querySelector(
      ".cy-color-field-strip",
    ) as Element;
    await expect(strip.getBoundingClientRect().height).toBeGreaterThanOrEqual(10);
    await expect(getComputedStyle(strip).backgroundImage).toMatch(/^linear-gradient/);
    hue.focus();
    // Page Up moves a tenth of the circle (36°): three of them and twelve arrows reach 120°, green.
    await userEvent.keyboard("{Home}{PageUp}{PageUp}{PageUp}");
    for (let i = 0; i < 12; i++) await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(input).toHaveValue("#00ff00"));
    await expect(args.onChange).toHaveBeenLastCalledWith("#00ff00");
    // Escape closes the picker and returns focus to the swatch.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(canvas.getByRole("button", { name: "Choose colour" })).toHaveFocus());
  },
});

export const OpacityWithAlpha = meta.story({
  args: { alpha: true, defaultValue: "blue" },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "Accent" });
    await userEvent.clear(input);
    await userEvent.type(input, "rgb(0 0 255 / 0.5){Enter}");
    await expect(input).toHaveValue("#0000ff80");
    await userEvent.click(canvas.getByRole("button", { name: "Choose colour" }));
    const opacity = await canvas.findByRole("slider", { name: "Opacity" });
    await expect(opacity).toHaveAttribute("aria-valuetext", "50%");
    opacity.focus();
    await userEvent.keyboard("{End}");
    await waitFor(() => expect(input).toHaveValue("#0000ff"));
  },
});

export const WithoutAlphaOpacityIsDropped = meta.story({
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "Accent" });
    await userEvent.clear(input);
    await userEvent.type(input, "rgb(0 0 255 / 0.5){Enter}");
    await expect(input).toHaveValue("#0000ff");
    await userEvent.click(canvas.getByRole("button", { name: "Choose colour" }));
    await canvas.findByRole("slider", { name: "Hue" });
    await expect(canvas.queryByRole("slider", { name: "Opacity" })).toBeNull();
  },
});

export const EyeDropperWhereSupported = meta.story({
  beforeEach: () => {
    const w = window as EyeDropperWindow;
    const original = w.EyeDropper;
    w.EyeDropper = class {
      open() {
        return Promise.resolve({ sRGBHex: "#123456" });
      }
    };
    return () => {
      w.EyeDropper = original;
    };
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Pick a colour from the screen" }));
    await waitFor(() => expect(canvas.getByRole("textbox", { name: "Accent" })).toHaveValue("#123456"));
    await expect(args.onChange).toHaveBeenLastCalledWith("#123456");
  },
});

export const NoEyeDropperWhereUnsupported = meta.story({
  beforeEach: () => {
    const w = window as EyeDropperWindow;
    const original = w.EyeDropper;
    delete w.EyeDropper;
    return () => {
      if (original) w.EyeDropper = original;
    };
  },
  play: async ({ canvas }) => {
    await new Promise((r) => setTimeout(r, 50));
    await expect(canvas.queryByRole("button", { name: "Pick a colour from the screen" })).toBeNull();
  },
});

export const SwatchStaysVisibleOnAnyColour = meta.story({
  render: (args) => (
    <>
      <ColorField {...args} label="White" defaultValue="white" />
      <ColorField {...args} label="Surface" defaultValue="rgb(251 249 245)" />
    </>
  ),
  play: async ({ canvasElement }) => {
    // The swatch's outline stands out from the field even when the colour matches the field.
    for (const el of canvasElement.querySelectorAll<HTMLElement>(".cy-color-field-swatch")) {
      const border = getComputedStyle(el).borderTopColor;
      await expect(contrast(border, backdrop(el.parentElement))).toBeGreaterThanOrEqual(3);
    }
  },
});

export const FormValueResetAndDisabled = meta.story({
  args: { name: "accent" },
  render: (args) => (
    <form data-testid="form">
      <ColorField {...args} />
      <ColorField {...args} label="Locked" name="locked" disabled />
    </form>
  ),
  play: async ({ canvas, userEvent }) => {
    const form = canvas.getByTestId("form") as HTMLFormElement;
    await expect(new FormData(form).get("accent")).toBe("#3366ff");
    await expect(new FormData(form).get("locked")).toBeNull();
    const input = canvas.getByRole("textbox", { name: "Accent" });
    await userEvent.clear(input);
    await userEvent.type(input, "gold{Enter}");
    await expect(new FormData(form).get("accent")).toBe("#ffd700");
    form.reset();
    await waitFor(() => expect(input).toHaveValue("#3366ff"));
    await expect(canvas.getByRole("textbox", { name: "Locked" })).toBeDisabled();
  },
});

export const ReadsEveryCssSyntax = meta.story({
  play: async () => {
    const read = (t: string) => {
      const c = readColor(t);
      return c && { rgb: c.rgb.map((n) => Math.round(n * 255)), a: Math.round(c.a * 100) / 100 };
    };
    await expect(read("")).toBeNull();
    await expect(read("nonsense")).toBeNull();
    await expect(read("#f00")).toEqual({ rgb: [255, 0, 0], a: 1 });
    await expect(read("#f008")).toEqual({ rgb: [255, 0, 0], a: 0.53 });
    await expect(read("#0000ff80")).toEqual({ rgb: [0, 0, 255], a: 0.5 });
    await expect(read("hsl(120 100% 50% / 25%)")).toEqual({ rgb: [0, 255, 0], a: 0.25 });
    await expect(read("rgba(0, 0, 255, 0.75)")).toEqual({ rgb: [0, 0, 255], a: 0.75 });
    // Names and other syntaxes go through the browser.
    await expect(read("rebeccapurple")).toEqual({ rgb: [102, 51, 153], a: 1 });
    await expect(read("transparent")).toEqual({ rgb: [0, 0, 0], a: 0 });
  },
});

export const FormatsWithAlphaControlledAndDrag = meta.story({
  render: (args) => {
    function Controlled() {
      const [value, setValue] = useState("rgb(0 0 255 / 0.5)");
      return (
        <>
          <ColorField {...args} label="Controlled" alpha format="rgb" value={value} onChange={setValue} />
          <ColorField {...args} label="Oklch" alpha format="oklch" defaultValue="rgb(128 128 128 / 0.5)" />
          <ColorField label="Defaults" className="host-color" />
        </>
      );
    }
    return <Controlled />;
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvas.getByRole("textbox", { name: "Controlled" })).toHaveValue("rgb(0 0 255 / 0.5)");
    // Greys have no hue: written as 0 rather than noise.
    await expect(canvas.getByRole("textbox", { name: "Oklch" })).toHaveValue("oklch(60% 0 0 / 0.5)");
    // Defaults: black, written as hex; className is for layout.
    await expect(canvas.getByRole("textbox", { name: "Defaults" })).toHaveValue("#000000");
    await expect(canvasElement.querySelector(".host-color")).not.toBeNull();
    // Controlled: the owner stores what the picker reports.
    const input = canvas.getByRole("textbox", { name: "Controlled" });
    await userEvent.clear(input);
    await userEvent.type(input, "red{Enter}");
    await expect(input).toHaveValue("rgb(255 0 0)");
    // Dragging across the area updates as it goes; other mouse buttons are ignored.
    await userEvent.click(canvas.getAllByRole("button", { name: "Choose colour" })[0] as HTMLElement);
    const area = await canvas.findByRole("slider", { name: "Saturation and brightness" });
    const box = area.getBoundingClientRect();
    const at = (type: string, x: number, y: number, button = 0) =>
      area.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          button,
          pointerId: 4,
          isPrimary: true,
          clientX: x,
          clientY: y,
        }),
      );
    at("pointerdown", box.left + box.width / 2, box.top + box.height / 2, 2);
    await expect(input).toHaveValue("rgb(255 0 0)");
    at("pointermove", box.left, box.bottom);
    await expect(input).toHaveValue("rgb(255 0 0)");
    at("pointerdown", box.right + 50, box.top - 50);
    at("pointermove", box.left - 50, box.bottom + 50);
    at("pointerup", box.left - 50, box.bottom + 50);
    await waitFor(() => expect(input).toHaveValue("rgb(0 0 0)"));
    // Escape before letting go puts the colour back.
    at("pointerdown", box.right + 50, box.top - 50);
    await waitFor(() => expect(input).toHaveValue("rgb(255 0 0)"));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await waitFor(() => expect(input).toHaveValue("rgb(0 0 0)"));
  },
});

export const HslFormat = meta.story({
  render: (args) => (
    <>
      <ColorField {...args} label="Hsl" defaultValue="red" format="hsl" />
      <ColorField {...args} label="Hsl alpha" alpha defaultValue="rgb(0 0 255 / 0.5)" format="hsl" />
    </>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Hsl" })).toHaveValue("hsl(0 100% 50%)");
    await expect(canvas.getByRole("textbox", { name: "Hsl alpha" })).toHaveValue("hsl(240 100% 50% / 0.5)");
  },
});

export const CommitOnceAChangeSettles = meta.story({
  args: { defaultValue: "red", format: "rgb", onChange: fn(), onCommit: fn() },
  play: async ({ args, canvas, userEvent }) => {
    // A drag previews through onChange as it goes and commits once, when it is let go.
    await userEvent.click(canvas.getByRole("button", { name: "Choose colour" }));
    const area = await canvas.findByRole("slider", { name: "Saturation and brightness" });
    await shownFully(area);
    const box = area.getBoundingClientRect();
    const at = (type: string, x: number, y: number) =>
      area.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          button: 0,
          pointerId: 5,
          isPrimary: true,
          clientX: x,
          clientY: y,
        }),
      );
    at("pointerdown", box.right + 50, box.top - 50);
    at("pointermove", box.left + box.width / 2, box.top + box.height / 2);
    at("pointermove", box.left - 50, box.bottom + 50);
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("rgb(0 0 0)"));
    await expect(args.onCommit).not.toHaveBeenCalled();
    at("pointerup", box.left - 50, box.bottom + 50);
    await waitFor(() => expect(args.onCommit).toHaveBeenCalledTimes(1));
    await expect(args.onCommit).toHaveBeenLastCalledWith("rgb(0 0 0)");
    // A drag that ends where it started commits nothing; Escape before letting go commits nothing.
    at("pointerdown", box.left - 50, box.bottom + 50);
    at("pointerup", box.left - 50, box.bottom + 50);
    at("pointerdown", box.right + 50, box.top - 50);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await expect(args.onCommit).toHaveBeenCalledTimes(1);
    // A key on the area is a whole change: it commits.
    area.focus();
    await userEvent.keyboard("{ArrowUp}");
    await waitFor(() => expect(args.onCommit).toHaveBeenCalledTimes(2));
    // Typed text commits on Enter.
    const input = canvas.getByRole("textbox", { name: "Accent" });
    await userEvent.clear(input);
    await userEvent.type(input, "blue{Enter}");
    await expect(args.onCommit).toHaveBeenLastCalledWith("rgb(0 0 255)");
    await expect(args.onCommit).toHaveBeenCalledTimes(3);
    // Letting go of the hue slider commits the hue it was let go at.
    await userEvent.click(canvas.getByRole("button", { name: "Choose colour" }));
    const hue = await canvas.findByRole("slider", { name: "Hue" });
    hue.focus();
    await userEvent.keyboard("{PageUp}");
    await waitFor(() => expect(args.onCommit).toHaveBeenCalledTimes(4));
    const changed = args.onChange as ReturnType<typeof fn>;
    const committed = args.onCommit as ReturnType<typeof fn>;
    await expect(committed).toHaveBeenLastCalledWith(changed.mock.lastCall?.[0]);
    await expect(committed.mock.lastCall?.[0]).not.toBe("rgb(0 0 255)");
  },
});

export const VerbatimKeepsTheAuthorsText = meta.story({
  render: (args) => {
    function Editor() {
      const [value, setValue] = useState("rgb(255,0,0)");
      return <ColorField {...args} label="color" verbatim format="hex" value={value} onChange={setValue} />;
    }
    return <Editor />;
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "color" });
    // Shown as it was written, not rewritten in the field's format: someone else's CSS is theirs until it changes.
    await expect(input).toHaveValue("rgb(255,0,0)");
    // A change is written in the format.
    await userEvent.click(canvas.getByRole("button", { name: "Choose colour" }));
    const hue = await canvas.findByRole("slider", { name: "Hue" });
    hue.focus();
    await userEvent.keyboard("{PageUp}");
    await waitFor(() => expect(input).toHaveValue("#ff9900"));
  },
});

export const ControlledKeepsSaturationAtBlack = meta.story({
  render: (args) => {
    function Controlled() {
      const [value, setValue] = useState("#ff0000");
      return (
        <>
          <ColorField {...args} label="Controlled" value={value} onChange={setValue} />
          <output data-testid="parent">{value}</output>
        </>
      );
    }
    return <Controlled />;
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Choose colour" }));
    await shownFully(await canvas.findByRole("dialog", { name: "Choose colour" }));
    const area = canvas.getByRole("slider", { name: "Saturation and brightness" });
    area.focus();
    // All the way down to black, and one step back up: the colour is still red, not grey.
    await userEvent.keyboard("{Shift>}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{/Shift}");
    await expect(canvas.getByTestId("parent")).toHaveTextContent("#000000");
    await expect(area).toHaveAttribute("aria-valuetext", "Saturation and brightness: 100%, 0%");
    await userEvent.keyboard("{Shift>}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{/Shift}");
    await expect(area).toHaveAttribute("aria-valuetext", "Saturation and brightness: 100%, 50%");
    await expect(canvas.getByTestId("parent")).toHaveTextContent("#800000");
  },
});

export const SwatchesInThePicker = meta.story({
  args: {
    swatches: [
      { value: "rgb(194 65 12)", label: "Ember" },
      "rgb(47 102 176)",
      { value: "rgb(29 27 24)", label: "Ink" },
    ],
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Choose colour" }));
    const panel = await canvas.findByRole("dialog", { name: "Choose colour" });
    await shownFully(panel);
    const group = canvas.getByRole("radiogroup", { name: "Swatches" });
    await expect(group).toBeVisible();
    // Picking a swatch sets the colour, in the field's format.
    await userEvent.click(canvas.getByRole("radio", { name: "Ember" }));
    await expect(args.onChange).toHaveBeenLastCalledWith("#c2410c");
    await expect(canvas.getByRole("radio", { name: "Ember" })).toBeChecked();
    // Arrow keys move along the swatches and choose.
    await userEvent.keyboard("{ArrowRight}");
    await expect(args.onChange).toHaveBeenLastCalledWith("#2f66b0");
  },
});

export const MoreInThePicker = meta.story({
  args: { label: "Accent" },
  render: function Render(args) {
    const [value, setValue] = useState("#3366ff");
    return (
      <ColorField {...args} value={value} onChange={setValue}>
        <ColorSwatches
          label="Shades"
          size="sm"
          value={value}
          swatches={["#1a3380", "#3366ff", "#99b3ff"]}
          onChange={setValue}
        />
      </ColorField>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "Accent" });
    // Nothing extra on the page until the picker opens: it belongs to the picker.
    await expect(canvas.queryByRole("radiogroup", { name: "Shades" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Choose colour" }));
    const panel = await canvas.findByRole("dialog", { name: "Choose colour" });
    await shownFully(panel);
    const shades = canvas.getByRole("radiogroup", { name: "Shades" });
    // After the picker's own controls, inside the panel.
    await expect(panel).toContainElement(shades);
    const hue = canvas.getByRole("slider", { name: "Hue" });
    await expect(hue.compareDocumentPosition(shades) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The caller's own control drives the field through its controlled value.
    await userEvent.click(canvas.getByRole("radio", { name: "#99b3ff" }));
    await expect(input).toHaveValue("#99b3ff");
    await expect(canvas.getByRole("slider", { name: "Saturation and brightness" })).toHaveAttribute(
      "aria-valuetext",
      "Saturation and brightness: 40%, 100%",
    );
  },
});

export const InlinePicker = meta.story({
  args: { inline: true, alpha: true, defaultValue: "red", label: "Base colour" },
  decorators: [(Story) => <div style={{ inlineSize: 320 }}>{Story()}</div>],
  beforeEach: () => {
    const w = window as EyeDropperWindow;
    const original = w.EyeDropper;
    w.EyeDropper = class {
      open() {
        return Promise.resolve({ sRGBHex: "#123456" });
      }
    };
    return () => {
      w.EyeDropper = original;
    };
  },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const input = canvas.getByRole("textbox", { name: "Base colour" });
    // Area, hue and opacity are on the page: no button to open them, no popover.
    const area = canvas.getByRole("slider", { name: "Saturation and brightness" });
    await expect(area).toBeVisible();
    await expect(canvas.getByRole("slider", { name: "Hue" })).toBeVisible();
    await expect(canvas.getByRole("slider", { name: "Opacity" })).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Choose colour" })).toBeNull();
    await expect(canvas.queryByRole("dialog")).toBeNull();
    // The picker is a group named like the popover was, and fills the field's width.
    const group = canvas.getByRole("group", { name: "Choose colour" });
    await expect(group).toContainElement(area);
    const root = canvasElement.querySelector(".cy-color-field") as HTMLElement;
    await expect(
      Math.abs(area.getBoundingClientRect().width - root.getBoundingClientRect().width),
    ).toBeLessThan(1);
    // The swatch still shows the colour, as a sample beside the text.
    await expect(painted(swatch(canvasElement))).toBe("rgb(255 0 0 / 1)");
    // Keys on the area change the value and the text.
    area.focus();
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await waitFor(() => expect(input).toHaveValue("#ff1919"));
    await expect(args.onChange).toHaveBeenLastCalledWith("#ff1919");
    // Typing moves the picker.
    await userEvent.clear(input);
    await userEvent.type(input, "black{Enter}");
    await expect(area).toHaveAttribute("aria-valuetext", "Saturation and brightness: 0%, 0%");
    // The eyedropper is always there where the browser has one.
    await userEvent.click(canvas.getByRole("button", { name: "Pick a colour from the screen" }));
    await waitFor(() => expect(input).toHaveValue("#123456"));
  },
});

export const InlinePickerDisabled = meta.story({
  args: { inline: true, disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("slider", { name: "Hue" })).toHaveAttribute("aria-disabled", "true");
    const area = canvas.getByRole("slider", { name: "Saturation and brightness" });
    await expect(area).toHaveAttribute("aria-disabled", "true");
    await expect(area).not.toHaveAttribute("tabindex", "0");
  },
});

export const InlinePickerOnTouch = meta.story({
  tags: ["touch", "!dev"],
  args: { inline: true },
  play: async ({ canvas }) => {
    const area = canvas.getByRole("slider", { name: "Saturation and brightness" });
    await expect(getComputedStyle(area).touchAction).toBe("none");
    await expect(area.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
});

export const StableUnderHostileHost = meta.story({
  play: async ({ canvasElement }) => {
    for (const selector of [".cy-color-field", ".cy-color-field-swatch", ".cy-text-field-input"]) {
      const { clean, hostile } = computeUnderHostileHost(canvasElement, selector, [
        "display",
        "width",
        "height",
        "font-size",
        "box-sizing",
        "border-top-width",
        "text-transform",
      ]);
      await expect(hostile).toEqual(clean);
    }
  },
});

export const TouchArea = meta.story({
  tags: ["touch", "!dev"],
  play: async ({ canvas, userEvent }) => {
    await userEvent.pointer({
      keys: "[TouchA]",
      target: canvas.getByRole("button", { name: "Choose colour" }),
    });
    const area = await canvas.findByRole("slider", { name: "Saturation and brightness" });
    // Dragging on the area never scrolls the page.
    await expect(getComputedStyle(area).touchAction).toBe("none");
    const trigger = canvas.getByRole("button", { name: "Choose colour" });
    const hit = getComputedStyle(trigger, "::before");
    await expect(Number.parseFloat(hit.height)).toBeGreaterThanOrEqual(44);
  },
});
