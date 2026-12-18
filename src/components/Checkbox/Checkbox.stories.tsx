import { type ChangeEvent, type CSSProperties, useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import preview from "../../../.storybook/preview";
import { rgb, textContrast } from "../../test/color.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { settled } from "../../test/settle.js";
import { CynosureTheme } from "../../theme/CynosureTheme.js";
import { Checkbox } from "./Checkbox.js";

const meta = preview.meta({
  title: "Components/Controls/Checkbox",
  component: Checkbox,
  args: { label: "Email me updates", onChange: fn(), size: "md", tone: "accent" },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    tone: { control: "select", options: ["accent", "neutral", "danger", "success", "warning", "info"] },
    checked: { control: "boolean" },
    indeterminate: { control: "boolean" },
    strikeWhenChecked: { control: "boolean" },
    variant: { control: "inline-radio", options: ["row", "card"] },
    disabled: { control: "boolean" },
    required: { control: "boolean" },
    label: { control: "text" },
    description: { control: "text" },
  },
});

export const ClickSpaceAndLabelToggle = meta.story({
  tags: ["visual"],
  args: { description: "Monthly, no spam." },
  play: async ({ canvas, args, userEvent }) => {
    const box = canvas.getByRole("checkbox", { name: "Email me updates" });
    await expect(box).toHaveAccessibleDescription("Monthly, no spam.");
    await userEvent.click(box);
    await expect(box).toBeChecked();
    await userEvent.keyboard(" ");
    await expect(box).not.toBeChecked();
    await userEvent.click(canvas.getByText("Email me updates"));
    await expect(box).toBeChecked();
    await expect(args.onChange).toHaveBeenNthCalledWith(1, true, expect.anything());
    await expect(args.onChange).toHaveBeenNthCalledWith(2, false, expect.anything());
    await expect(args.onChange).toHaveBeenNthCalledWith(3, true, expect.anything());
  },
});

export const DoubleClickAndHeldSpace = meta.story({
  play: async ({ canvas, args, userEvent }) => {
    const box = canvas.getByRole("checkbox");
    await userEvent.dblClick(box);
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    await expect(box).not.toBeChecked();
    box.focus();
    await userEvent.keyboard("{ >6}{/ }");
    await expect(args.onChange).toHaveBeenCalledTimes(3);
    await expect(box).toBeChecked();
  },
});

export const ReadOnlyIsReadButNotChanged = meta.story({
  render: (args) => (
    <form data-testid="form">
      <Checkbox {...args} name="news" value="yes" defaultChecked readOnly />
    </form>
  ),
  play: async ({ canvas, args, userEvent }) => {
    const box = canvas.getByRole("checkbox", { name: "Email me updates" });
    // Reached and read as read-only; a click, a press on its label or Space leaves it as it is.
    await expect(box).toHaveAttribute("aria-readonly", "true");
    await expect(box).toBeEnabled();
    await userEvent.click(box);
    await userEvent.click(canvas.getByText("Email me updates"));
    await expect(box).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(box).toBeChecked();
    await expect(args.onChange).not.toHaveBeenCalled();
    // Unlike disabled, its value is still submitted.
    const form = canvas.getByTestId("form") as HTMLFormElement;
    await expect(new FormData(form).get("news")).toBe("yes");
  },
});

export const IndeterminateIsMixed = meta.story({
  tags: ["visual"],
  args: { indeterminate: true, label: "Select all" },
  play: async ({ canvas }) => {
    const box = canvas.getByRole("checkbox", { name: "Select all" }) as HTMLInputElement;
    await expect(box.indeterminate).toBe(true);
    await expect(box).toBePartiallyChecked();
  },
});

export const FormValueResetAndRequired = meta.story({
  render: () => (
    <form data-testid="form">
      <Checkbox label="Accept terms" name="terms" value="yes" required />
      <Checkbox label="Newsletter" name="news" value="on" defaultChecked />
    </form>
  ),
  play: async ({ canvas, userEvent }) => {
    const form = canvas.getByTestId("form") as HTMLFormElement;
    await expect(form.checkValidity()).toBe(false);
    await expect(new FormData(form).get("terms")).toBeNull();
    await userEvent.click(canvas.getByRole("checkbox", { name: "Accept terms" }));
    await userEvent.click(canvas.getByRole("checkbox", { name: "Newsletter" }));
    await expect(form.checkValidity()).toBe(true);
    await expect(new FormData(form).get("terms")).toBe("yes");
    await expect(new FormData(form).get("news")).toBeNull();
    form.reset();
    await expect(canvas.getByRole("checkbox", { name: "Accept terms" })).not.toBeChecked();
    await expect(canvas.getByRole("checkbox", { name: "Newsletter" })).toBeChecked();
  },
});

export const CheckedShowsMark = meta.story({
  tags: ["visual"],
  args: { defaultChecked: true },
  play: async ({ canvasElement }) => {
    const mark = canvasElement.querySelector(".cy-checkbox-mark") as Element;
    await expect(getComputedStyle(mark).opacity).toBe("1");
  },
});

export const CoarsePointerRow = meta.story({
  tags: ["touch", "!dev"],
  play: async ({ canvasElement, canvas, args, userEvent }) => {
    const row = canvasElement.querySelector(".cy-choice") as HTMLElement;
    await expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    await userEvent.pointer({ keys: "[TouchA]", target: canvas.getByText("Email me updates") });
    await expect(args.onChange).toHaveBeenCalledWith(true, expect.anything());
  },
});

export const StableUnderHostileHost = meta.story({
  play: async ({ canvasElement }) => {
    const box = computeUnderHostileHost(canvasElement, ".cy-checkbox", [
      "width",
      "height",
      "border-radius",
      "background-color",
    ]);
    await expect(box.hostile).toEqual(box.clean);
    const label = computeUnderHostileHost(canvasElement, ".cy-choice-label", [
      "font-size",
      "font-weight",
      "color",
    ]);
    await expect(label.hostile).toEqual(label.clean);
  },
});

/** A colour token as painted sRGB, resolved where `near` is (so it follows that element's theme). */
function token(near: Element, name: string) {
  const probe = document.createElement("i");
  probe.style.color = `var(${name})`;
  near.after(probe);
  const value = rgb(getComputedStyle(probe).color);
  probe.remove();
  return value;
}
const part = (root: Element, name: "label" | "description") =>
  root.querySelector(`.cy-choice-${name}`) as HTMLElement;
/** The label's strike and the painted colours of the label and the description, once any transition has ended. */
async function look(root: Element) {
  await settled(root);
  const label = getComputedStyle(part(root, "label"));
  return {
    line: label.textDecorationLine,
    label: rgb(label.color),
    description: rgb(getComputedStyle(part(root, "description")).color),
  };
}

export const StrikeWhenCheckedByPointerAndKeyboard = meta.story({
  tags: ["visual"],
  args: { strikeWhenChecked: true, label: "Buy oat milk", description: "Two cartons" },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const box = canvas.getByRole("checkbox", { name: "Buy oat milk" });
    const ink = token(box, "--cy-color-ink");
    const muted = token(box, "--cy-color-muted");
    await expect(await look(canvasElement)).toEqual({ line: "none", label: ink, description: muted });
    // Pointer: ticking strikes and mutes the label; the description stays muted with it.
    await userEvent.click(box);
    await waitFor(
      async () =>
        expect(await look(canvasElement)).toEqual({ line: "line-through", label: muted, description: muted }),
      { timeout: 5000 },
    );
    // The strike is a hairline in the label's own colour, never thinner than the border width.
    const label = getComputedStyle(part(canvasElement, "label"));
    await expect(Number.parseFloat(label.textDecorationThickness)).toBeGreaterThanOrEqual(1);
    await expect(rgb(label.textDecorationColor)).toEqual(muted);
    // Keyboard: Space unticks and the label is plain again, then ticks and strikes again.
    await userEvent.keyboard(" ");
    await expect(box).not.toBeChecked();
    await waitFor(async () => expect(await look(canvasElement)).toMatchObject({ line: "none", label: ink }), {
      timeout: 5000,
    });
    await userEvent.keyboard(" ");
    await waitFor(
      async () => expect(await look(canvasElement)).toMatchObject({ line: "line-through", label: muted }),
      { timeout: 5000 },
    );
  },
});

function ControlledTask({ onChange }: { onChange?: ((checked: boolean) => void) | undefined }) {
  const [done, setDone] = useState(true);
  return (
    <Checkbox
      label="Book flights"
      description="Dublin to Lisbon"
      strikeWhenChecked
      checked={done}
      onChange={(next) => {
        setDone(next);
        onChange?.(next);
      }}
    />
  );
}

export const StrikeFollowsAControlledValue = meta.story({
  // The spy stands in for the one-argument callback the wrapper calls.
  render: (args) => <ControlledTask onChange={args.onChange as ((checked: boolean) => void) | undefined} />,
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const box = canvas.getByRole("checkbox", { name: "Book flights" });
    const ink = token(box, "--cy-color-ink");
    const muted = token(box, "--cy-color-muted");
    // Checked from the start: struck without any interaction.
    await expect(await look(canvasElement)).toMatchObject({ line: "line-through", label: muted });
    await userEvent.click(canvas.getByText("Book flights"));
    await expect(args.onChange).toHaveBeenLastCalledWith(false);
    await waitFor(async () => expect(await look(canvasElement)).toMatchObject({ line: "none", label: ink }));
    box.focus();
    await userEvent.keyboard(" ");
    await expect(args.onChange).toHaveBeenLastCalledWith(true);
    await waitFor(async () =>
      expect(await look(canvasElement)).toMatchObject({ line: "line-through", label: muted }),
    );
  },
});

export const OnlyAStrikeCheckboxThatIsFullyCheckedIsStruck = meta.story({
  render: () => (
    <div style={{ display: "grid" }}>
      <Checkbox label="Plain" description="No prop" defaultChecked />
      <Checkbox label="Mixed" description="Some subtasks" strikeWhenChecked checked indeterminate />
      <Checkbox label="Off" description="Not done" strikeWhenChecked disabled />
    </div>
  ),
  play: async ({ canvas }) => {
    const ink = token(canvas.getByRole("checkbox", { name: "Plain" }), "--cy-color-ink");
    for (const name of ["Plain", "Mixed", "Off"]) {
      const row = canvas.getByRole("checkbox", { name }).closest(".cy-choice") as HTMLElement;
      await expect({ name, ...(await look(row)) }).toMatchObject({ name, line: "none", label: ink });
    }
    const plain = canvas.getByRole("checkbox", { name: "Plain" }).closest(".cy-choice") as HTMLElement;
    await expect(plain).not.toHaveAttribute("data-strike");
  },
});

export const DoneLabelIsReadableInLightAndDark = meta.story({
  render: () => (
    <div style={{ display: "grid" }}>
      {(["light", "dark"] as const).map((mode) => (
        <CynosureTheme key={mode} mode={mode}>
          <div data-testid={mode} style={{ background: "var(--cy-color-surface)", padding: 8 }}>
            <Checkbox
              label={`Done in ${mode}`}
              description="Still readable"
              strikeWhenChecked
              defaultChecked
            />
          </div>
        </CynosureTheme>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const mode of ["light", "dark"]) {
      const surface = canvas.getByTestId(mode);
      await settled(surface);
      await expect(getComputedStyle(part(surface, "label")).textDecorationLine).toBe("line-through");
      for (const name of ["label", "description"] as const) {
        const ratio = textContrast(part(surface, name));
        await expect({ mode, name, readable: ratio >= 4.5 }).toEqual({ mode, name, readable: true });
      }
    }
  },
});

/** The declarations a media query (`reduce`, `forced-colors`) applies to a matching element, read from the stylesheets. */
function declaredUnder(media: string, el: Element, property: string): string[] {
  const found: string[] = [];
  const walk = (rules: CSSRuleList, inside: boolean) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule) walk(rule.cssRules, inside || rule.conditionText.includes(media));
      else if (rule instanceof CSSStyleRule) {
        if (inside && el.matches(rule.selectorText)) found.push(rule.style.getPropertyValue(property));
        walk(rule.cssRules, inside);
      }
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules, false);
  return found.filter(Boolean);
}

export const StrikeSurvivesForcedColoursAndStopsMovingForReducedMotion = meta.story({
  args: { strikeWhenChecked: true, defaultChecked: true, label: "Send invoice" },
  play: async ({ canvasElement }) => {
    const label = part(canvasElement, "label");
    // Forced colours remove the muted colour, so the strike is declared again in the system text colour.
    await expect(declaredUnder("forced-colors", label, "text-decoration-line")).toEqual(["line-through"]);
    await expect(
      declaredUnder("forced-colors", label, "text-decoration-color").map((c) => c.toLowerCase()),
    ).toEqual(["canvastext"]);
    // The colour change is a transition, switched off for reduced motion.
    await expect(getComputedStyle(label).transitionProperty).toBe("color");
    await expect(declaredUnder("prefers-reduced-motion", label, "transition")).toContain("none");
  },
});

export const StrikeIsStableUnderHostileHost = meta.story({
  args: { strikeWhenChecked: true, defaultChecked: true, label: "Pay rent", description: "Due Friday" },
  play: async ({ canvasElement }) => {
    await settled(canvasElement);
    const label = computeUnderHostileHost(canvasElement, ".cy-choice-label", [
      "text-decoration-line",
      "text-decoration-thickness",
      "text-decoration-color",
      "color",
    ]);
    await expect(label.clean["text-decoration-line"]).toBe("line-through");
    await expect(label.hostile).toEqual(label.clean);
    const description = computeUnderHostileHost(canvasElement, ".cy-choice-description", ["color"]);
    await expect(description.hostile).toEqual(description.clean);
  },
});

export const DoneTokensRestyleTheStrike = meta.story({
  args: { strikeWhenChecked: true, defaultChecked: true, label: "File taxes", description: "By the 31st" },
  render: (args) => (
    <div
      style={
        { "--cy-checkbox-done-color": "rgb(0, 110, 0)", "--cy-checkbox-strike-width": "3px" } as CSSProperties
      }
    >
      <Checkbox {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await settled(canvasElement);
    const label = getComputedStyle(part(canvasElement, "label"));
    await expect([
      label.textDecorationLine,
      rgb(label.color),
      Number.parseFloat(label.textDecorationThickness),
    ]).toEqual(["line-through", [0, 110, 0], 3]);
    await expect(rgb(getComputedStyle(part(canvasElement, "description")).color)).toEqual([0, 110, 0]);
  },
});

export const ShiftClickAndRovingTabIndex = meta.story({
  render: (args) => (
    <div>
      <Checkbox {...args} label="Row 1" tabIndex={-1} />
      <Checkbox label="Row 2" />
    </div>
  ),
  play: async ({ canvas, args, userEvent }) => {
    const first = canvas.getByRole("checkbox", { name: "Row 1" });
    // tabIndex reaches the input: out of the Tab order, still focusable by script (a roving grid).
    await expect(first).toHaveAttribute("tabindex", "-1");
    await userEvent.tab();
    await expect(canvas.getByRole("checkbox", { name: "Row 2" })).toHaveFocus();
    first.focus();
    await expect(first).toHaveFocus();
    // The change event comes with the state; its native event is the click, so Shift is readable.
    await userEvent.click(first);
    const shift = () => {
      const call = (args.onChange as ReturnType<typeof fn>).mock.lastCall as [boolean, ChangeEvent];
      return [call[0], (call[1].nativeEvent as MouseEvent).shiftKey];
    };
    await expect(shift()).toEqual([true, false]);
    await userEvent.keyboard("{Shift>}");
    await userEvent.click(first);
    await userEvent.keyboard("{/Shift}");
    await expect(shift()).toEqual([false, true]);
  },
});

const page = (n: number) => (
  <span data-testid={`page-${n}`} style={{ display: "grid", placeItems: "center", blockSize: 120 }}>
    {`Page ${n}`}
  </span>
);
const cardOf = (box: HTMLElement) => box.closest(".cy-choice") as HTMLElement;

/** `variant="card"`: a grid of pages to tick. The whole card, picture included, ticks; Shift still reads on the event. */
export const CardsTickByPicture = meta.story({
  tags: ["visual"],
  render: (args) => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 10rem)", gap: 12 }}>
      {[1, 2, 3].map((n) => (
        <Checkbox
          key={n}
          {...args}
          variant="card"
          media={page(n)}
          label={`Page ${n} of 3`}
          defaultChecked={n === 2}
        />
      ))}
    </div>
  ),
  play: async ({ canvas, args, userEvent }) => {
    const first = canvas.getByRole("checkbox", { name: "Page 1 of 3" });
    const second = canvas.getByRole("checkbox", { name: "Page 2 of 3" });
    // A press on the picture ticks the card, and the event is the click.
    await userEvent.click(canvas.getByTestId("page-1"));
    await expect(first).toBeChecked();
    const last = () => {
      const call = (args.onChange as ReturnType<typeof fn>).mock.lastCall as [boolean, ChangeEvent];
      return [call[0], (call[1].nativeEvent as MouseEvent).shiftKey];
    };
    await expect(last()).toEqual([true, false]);
    // Shift+click on another picture: the range selection can read Shift.
    await userEvent.keyboard("{Shift>}");
    await userEvent.click(canvas.getByTestId("page-3"));
    await userEvent.keyboard("{/Shift}");
    await expect(canvas.getByRole("checkbox", { name: "Page 3 of 3" })).toBeChecked();
    await expect(last()).toEqual([true, true]);
    // The box stays drawn, in the picture's top end corner.
    const box = (first.parentElement as HTMLElement).getBoundingClientRect();
    // The picture box: the card's media part, which holds the page.
    const picture = (canvas.getByTestId("page-1").parentElement as HTMLElement).getBoundingClientRect();
    await expect(box.width).toBeGreaterThanOrEqual(14);
    await expect(box.top).toBeGreaterThanOrEqual(picture.top - 0.5);
    await expect(box.bottom).toBeLessThan(picture.top + picture.height / 2);
    await expect(box.right).toBeLessThanOrEqual(picture.right + 0.5);
    await expect(box.left).toBeGreaterThan(picture.left + picture.width / 2);
    // A ticked card looks chosen: its border differs from an unticked one once the fade ends.
    await userEvent.click(second);
    await expect(second).not.toBeChecked();
    await settled(cardOf(first));
    await settled(cardOf(second));
    await expect(getComputedStyle(cardOf(first)).borderTopColor).not.toBe(
      getComputedStyle(cardOf(second)).borderTopColor,
    );
    // Keyboard: Tab reaches each box and Space ticks it.
    first.focus();
    await userEvent.tab();
    await expect(second).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(second).toBeChecked();
  },
});

/** A card without a picture keeps its box beside nothing: it sits above the label, in the flow. */
export const CardWithoutPicture = meta.story({
  args: { variant: "card", label: "Include the cover" },
  render: (args) => (
    <div style={{ inlineSize: "10rem" }}>
      <Checkbox {...args} />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("checkbox", { name: "Include the cover" });
    const box = (input.parentElement as HTMLElement).getBoundingClientRect();
    const label = canvas.getByText("Include the cover").getBoundingClientRect();
    await expect(box.bottom).toBeLessThanOrEqual(label.top + 0.5);
    await userEvent.click(canvas.getByText("Include the cover"));
    await expect(input).toBeChecked();
  },
});

export const CardTapOnTouch = meta.story({
  tags: ["touch", "!dev"],
  render: (args) => (
    <div style={{ inlineSize: "10rem" }}>
      <Checkbox {...args} variant="card" media={page(1)} label="Page 1" />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("checkbox", { name: "Page 1" });
    await userEvent.pointer({ keys: "[TouchA]", target: canvas.getByTestId("page-1") });
    await expect(input).toBeChecked();
    await expect(cardOf(input).getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
});
