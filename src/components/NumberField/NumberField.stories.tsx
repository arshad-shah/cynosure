import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import preview from "../../../.storybook/preview";
import { chevronDown, chevronUp } from "../../icons/index.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { Button } from "../Button/Button.js";
import { Stack } from "../Stack/Stack.js";
import { NumberField } from "./NumberField.js";

const meta = preview.meta({
  title: "Components/Controls/NumberField",
  component: NumberField,
  args: { label: "Seats", defaultValue: 5, min: 1, max: 20, step: 1, onChange: fn(), locale: "en-US" },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    variant: { control: "inline-radio", options: ["outline", "soft"] },
    hideSteppers: { control: "boolean" },
  },
  decorators: [(Story) => <div style={{ maxWidth: 280 }}>{Story()}</div>],
});

export const SpinButtonWithItsValue = meta.story({
  tags: ["visual"],
  play: async ({ canvas }) => {
    const input = canvas.getByRole("spinbutton", { name: "Seats" });
    await expect(input).toHaveValue("5");
    await expect(input).toHaveAttribute("aria-valuenow", "5");
    await expect(input).toHaveAttribute("aria-valuemin", "1");
    await expect(input).toHaveAttribute("aria-valuemax", "20");
    await expect(input).toHaveAttribute("inputmode", "numeric");
  },
});

export const KeyboardSteps = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Seats" });
    input.focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(input).toHaveValue("6");
    await expect(args.onChange).toHaveBeenLastCalledWith(6);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect(input).toHaveValue("4");
    await userEvent.keyboard("{PageUp}");
    await expect(input).toHaveValue("14");
    await userEvent.keyboard("{PageUp}");
    // Never past max.
    await expect(input).toHaveValue("20");
    await userEvent.keyboard("{Home}");
    await expect(input).toHaveValue("1");
    await userEvent.keyboard("{ArrowDown}");
    await expect(input).toHaveValue("1");
    await userEvent.keyboard("{End}");
    await expect(input).toHaveAttribute("aria-valuenow", "20");
  },
});

/** Keys that belong to an input method's composition are not the field's: no step, no commit. */
export const KeysWhileComposingAreTheInputMethods = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Seats" });
    await userEvent.click(input);
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true, isComposing: true }),
    );
    await expect(input).toHaveValue("5");
    await userEvent.clear(input);
    await userEvent.type(input, "12");
    // Safari reports the composing Enter only as keyCode 229.
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, keyCode: 229 }));
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(input).toHaveAttribute("aria-valuenow", "5");
  },
});

export const SteppersWithThePointer = meta.story({
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Seats" });
    const plusButton = canvas.getByRole("button", { name: "Increase" });
    const minusButton = canvas.getByRole("button", { name: "Decrease" });
    await userEvent.click(plusButton);
    await expect(input).toHaveValue("6");
    // Focus goes to the input, so the keyboard carries on from there.
    await expect(input).toHaveFocus();
    await userEvent.click(minusButton);
    await expect(input).toHaveValue("5");
    // The steppers are not tab stops (APG spinbutton): Tab leaves the field.
    await expect(plusButton).toHaveAttribute("tabindex", "-1");
    // Hit areas are at least 24px.
    const hit = getComputedStyle(plusButton, "::before");
    await expect(Number.parseFloat(hit.height)).toBeGreaterThanOrEqual(24);
  },
});

export const SteppersStopAtTheLimits = meta.story({
  args: { defaultValue: 20 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Increase" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Decrease" })).toBeEnabled();
  },
});

export const TypingInYourOwnFormat = meta.story({
  args: { label: "Amount", locale: "de-DE", min: undefined, max: undefined, step: 0.5, defaultValue: 1234.5 },
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Amount" });
    // German: dot groups, comma decimals.
    await expect(input).toHaveValue("1.234,5");
    await userEvent.clear(input);
    await userEvent.type(input, "2.500,25");
    // Nothing is committed while typing…
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.tab();
    // …but on leaving the field it is read, kept and written back in the same format.
    await expect(args.onChange).toHaveBeenLastCalledWith(2500.25);
    await expect(input).toHaveValue("2.500,25");
    // Unreadable text goes back to the last good value.
    await userEvent.clear(input);
    await userEvent.type(input, "abc{Enter}");
    await expect(input).toHaveValue("2.500,25");
    // Empty means no value.
    await userEvent.clear(input);
    await userEvent.keyboard("{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(input).not.toHaveAttribute("aria-valuenow");
  },
});

export const ReadsItsOwnOutputInEveryLocale = meta.story({
  render: (args) => (
    <Stack gap="4">
      <NumberField {...args} label="Arabic" locale="ar-EG" defaultValue={1234.5} />
      <NumberField
        {...args}
        label="Kroner"
        locale="da-DK"
        defaultValue={1234.5}
        formatOptions={{ style: "currency", currency: "DKK" }}
      />
    </Stack>
  ),
  args: { min: undefined, max: undefined, step: 1 },
  play: async ({ args, canvas, userEvent }) => {
    // Arabic-Indic digits: an edit that leaves the written number as it was is read back, not undone.
    const arabic = canvas.getByRole("spinbutton", { name: "Arabic" });
    await expect(arabic).toHaveValue("١٬٢٣٤٫٥");
    await userEvent.click(arabic);
    await userEvent.keyboard("{End}٥{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith(1234.55);
    await expect(arabic).toHaveAttribute("aria-valuenow", "1234.55");
    // Danish kroner: the dot in "kr." is not a group separator.
    const kroner = canvas.getByRole("spinbutton", { name: "Kroner" });
    // "1.234,50 kr." with a no-break space.
    const written = new Intl.NumberFormat("da-DK", { style: "currency", currency: "DKK" }).format(1234.5);
    await expect(kroner).toHaveValue(written);
    await userEvent.click(kroner);
    await userEvent.keyboard("{End}{Backspace}.");
    await userEvent.tab();
    await expect(kroner).toHaveAttribute("aria-valuenow", "1234.5");
    await expect(kroner).toHaveValue(written);
  },
});

export const TypedValuesAreClamped = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Seats" });
    await userEvent.clear(input);
    await userEvent.type(input, "99{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith(20);
    await expect(input).toHaveValue("20");
    // Typing then stepping continues from what was typed.
    await userEvent.clear(input);
    await userEvent.type(input, "7");
    await userEvent.keyboard("{ArrowUp}");
    await expect(input).toHaveValue("8");
  },
});

export const DecimalStepsStayExact = meta.story({
  args: { label: "Opacity", min: 0, max: 1, step: 0.1, defaultValue: 0.1 },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Opacity" });
    await expect(input).toHaveAttribute("inputmode", "decimal");
    input.focus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    // 0.1 + 0.1 + 0.1 is 0.3 here, not 0.30000000000000004.
    await expect(input).toHaveValue("0.3");
    await expect(input).toHaveAttribute("aria-valuenow", "0.3");
  },
});

export const ExponentSteps = meta.story({
  args: { label: "Tolerance", defaultValue: 0, min: 0, max: 5e-7, step: 1e-7 },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Tolerance" });
    input.focus();
    // A step written in exponent notation keeps its decimals instead of rounding to 0.
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    await expect(input).toHaveAttribute("aria-valuenow", "0.0000002");
    // The limits are written out too, as ARIA expects.
    await expect(input).toHaveAttribute("aria-valuemax", "0.0000005");
  },
});

export const CurrencyAndPercent = meta.story({
  render: () => (
    <Stack gap="6">
      <NumberField
        label="Price"
        locale="en-US"
        defaultValue={1234.5}
        formatOptions={{ style: "currency", currency: "EUR" }}
        step={0.01}
      />
      <NumberField
        label="Discount"
        locale="en-US"
        defaultValue={0.15}
        min={0}
        max={1}
        step={0.05}
        formatOptions={{ style: "percent" }}
      />
    </Stack>
  ),
  play: async ({ canvas, userEvent }) => {
    const price = canvas.getByRole("spinbutton", { name: "Price" });
    await expect(price).toHaveValue("€1,234.50");
    await expect(price).toHaveAttribute("aria-valuetext", "€1,234.50");
    const discount = canvas.getByRole("spinbutton", { name: "Discount" });
    await expect(discount).toHaveValue("15%");
    // A percent is typed as people say it: 20 means 20%.
    await userEvent.clear(discount);
    await userEvent.type(discount, "20{Enter}");
    await expect(discount).toHaveAttribute("aria-valuenow", "0.2");
    await expect(discount).toHaveValue("20%");
  },
});

export const ControlledValue = meta.story({
  render: (args) => {
    function Controlled() {
      const [seats, setSeats] = useState<number | null>(3);
      return (
        <Stack gap="4">
          <NumberField {...args} value={seats} onChange={setSeats} />
          <Button onClick={() => setSeats(10)}>Ten seats</Button>
          <output data-testid="out">{String(seats)}</output>
        </Stack>
      );
    }
    return <Controlled />;
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Seats" });
    await expect(input).toHaveValue("3");
    await userEvent.click(canvas.getByRole("button", { name: "Increase" }));
    await expect(canvas.getByTestId("out")).toHaveTextContent("4");
    await userEvent.click(canvas.getByRole("button", { name: "Ten seats" }));
    await expect(input).toHaveValue("10");
  },
});

export const FormsGetThePlainNumber = meta.story({
  args: { name: "amount", label: "Amount", min: undefined, max: undefined, defaultValue: 1234.5, step: 0.5 },
  render: (args) => (
    <form data-testid="form">
      <Stack gap="4">
        <NumberField {...args} />
        <NumberField label="Disabled" name="off" defaultValue={2} disabled />
        <Button type="reset">Reset</Button>
      </Stack>
    </form>
  ),
  play: async ({ canvas, userEvent }) => {
    const form = canvas.getByTestId("form") as HTMLFormElement;
    // The visible text is formatted; the submitted value is the plain number. Disabled fields are not submitted.
    await expect(canvas.getByRole("spinbutton", { name: "Amount" })).toHaveValue("1,234.5");
    await expect(Object.fromEntries(new FormData(form))).toEqual({ amount: "1234.5" });
    const input = canvas.getByRole("spinbutton", { name: "Amount" });
    input.focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(new FormData(form).get("amount")).toBe("1235");
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(input).toHaveValue("1,234.5"));
    await expect(new FormData(form).get("amount")).toBe("1234.5");
  },
});

export const RequiredAndReadOnly = meta.story({
  render: () => (
    <form data-testid="form">
      <Stack gap="4">
        <NumberField label="Quantity" name="qty" required />
        <NumberField label="Total" defaultValue={42} readOnly />
      </Stack>
    </form>
  ),
  play: async ({ canvas, userEvent }) => {
    const form = canvas.getByTestId("form") as HTMLFormElement;
    // Empty and required: the form does not validate.
    await expect(form.checkValidity()).toBe(false);
    await expect(canvas.getByRole("spinbutton", { name: "Quantity" })).toBeRequired();
    // Read-only: no stepping by keyboard or buttons.
    const total = canvas.getByRole("spinbutton", { name: "Total" });
    total.focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(total).toHaveValue("42");
    for (const b of canvas.getAllByRole("button", { name: /Increase|Decrease/ }).slice(2))
      await expect(b).toBeDisabled();
  },
});

export const StartingFromEmpty = meta.story({
  render: () => (
    <Stack gap="6">
      <NumberField label="Free" locale="en-US" hideSteppers />
      <NumberField label="From ten" locale="en-US" min={10} max={30} step={5} />
    </Stack>
  ),
  play: async ({ canvas, userEvent }) => {
    const free = canvas.getByRole("spinbutton", { name: "Free" });
    // hideSteppers: keyboard only.
    await expect(canvas.getAllByRole("button")).toHaveLength(2);
    free.focus();
    // Without limits, Home and End leave the caret alone and the value unchanged.
    await userEvent.keyboard("{Home}{End}");
    await expect(free).toHaveValue("");
    // Stepping an empty field starts from zero, in either direction.
    await userEvent.keyboard("{ArrowDown}");
    await expect(free).toHaveValue("0");
    await userEvent.keyboard("{ArrowUp}");
    await expect(free).toHaveValue("1");
    // Unreadable text then a step: it steps from the last good value.
    await userEvent.type(free, "x");
    await userEvent.keyboard("{ArrowUp}");
    await expect(free).toHaveValue("2");
    // With a minimum, an empty field steps up to it first, then along the grid from it.
    const ten = canvas.getByRole("spinbutton", { name: "From ten" });
    ten.focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(ten).toHaveValue("10");
    await userEvent.keyboard("{ArrowUp}");
    await expect(ten).toHaveValue("15");
    await expect(canvas.getByRole("button", { name: "Decrease" })).toBeEnabled();
  },
});

export const TouchSteppers = meta.story({
  tags: ["touch", "!dev"],
  play: async ({ canvas, userEvent }) => {
    const plusButton = canvas.getByRole("button", { name: "Increase" });
    const hit = getComputedStyle(plusButton, "::before");
    await expect(Number.parseFloat(hit.height)).toBeGreaterThanOrEqual(44);
    await userEvent.pointer({ keys: "[TouchA]", target: plusButton });
    await expect(canvas.getByRole("spinbutton", { name: "Seats" })).toHaveValue("6");
  },
});

export const ScrubTheLabel = meta.story({
  args: { label: "Width", defaultValue: 100, min: 0, max: 500, step: 1, scrub: true },
  play: async ({ canvas, canvasElement }) => {
    const field = canvas.getByRole("spinbutton", { name: "Width" });
    const label = canvasElement.querySelector("label[data-scrub]") as HTMLElement;
    await expect(getComputedStyle(label).cursor).toBe("ew-resize");
    const r = label.getBoundingClientRect();
    const init = {
      bubbles: true,
      cancelable: true,
      pointerId: 9,
      pointerType: "mouse",
      isPrimary: true,
      button: 0,
      buttons: 1,
    };
    const at = (x: number, extra: object = {}) => ({
      ...init,
      clientX: r.left + x,
      clientY: r.top + 4,
      ...extra,
    });
    // Forty pixels right is ten steps.
    label.dispatchEvent(new PointerEvent("pointerdown", at(5)));
    window.dispatchEvent(new PointerEvent("pointermove", at(25)));
    window.dispatchEvent(new PointerEvent("pointermove", at(45)));
    window.dispatchEvent(new PointerEvent("pointerup", at(45, { buttons: 0 })));
    await waitFor(() => expect(field).toHaveAttribute("aria-valuenow", "110"));
    await expect(field).toHaveFocus();
    // Shift moves ten times as far; Escape puts it back.
    label.dispatchEvent(new PointerEvent("pointerdown", at(5)));
    window.dispatchEvent(new PointerEvent("pointermove", at(25, { shiftKey: true })));
    await waitFor(() => expect(field).toHaveAttribute("aria-valuenow", "160"));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await waitFor(() => expect(field).toHaveAttribute("aria-valuenow", "110"));
  },
});

/** Pointer events a scrub needs, at `x` pixels into `el`. */
const pressAt = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  return (x: number, extra: object = {}) => ({
    bubbles: true,
    cancelable: true,
    pointerId: 9,
    pointerType: "mouse",
    isPrimary: true,
    button: 0,
    buttons: 1,
    clientX: r.left + x,
    clientY: r.top + 4,
    ...extra,
  });
};

export const ScrubPreviewsThenCommitsOnce = meta.story({
  args: { label: "Width", defaultValue: 100, min: 0, max: 500, step: 1, scrub: true, onCommit: fn() },
  play: async ({ args, canvas, canvasElement }) => {
    const field = canvas.getByRole("spinbutton", { name: "Width" });
    const label = canvasElement.querySelector("label[data-scrub]") as HTMLElement;
    const at = pressAt(label);
    label.dispatchEvent(new PointerEvent("pointerdown", at(5)));
    window.dispatchEvent(new PointerEvent("pointermove", at(25)));
    window.dispatchEvent(new PointerEvent("pointermove", at(45)));
    // Every move is a change (a live preview); nothing is settled yet.
    await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(110));
    await expect(args.onCommit).not.toHaveBeenCalled();
    window.dispatchEvent(new PointerEvent("pointerup", at(45, { buttons: 0 })));
    await waitFor(() => expect(args.onCommit).toHaveBeenCalledTimes(1));
    await expect(args.onCommit).toHaveBeenCalledWith(110);
    // A cancelled scrub puts the value back and settles nothing.
    label.dispatchEvent(new PointerEvent("pointerdown", at(5)));
    window.dispatchEvent(new PointerEvent("pointermove", at(45)));
    await waitFor(() => expect(field).toHaveAttribute("aria-valuenow", "120"));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await waitFor(() => expect(field).toHaveAttribute("aria-valuenow", "110"));
    await expect(args.onCommit).toHaveBeenCalledTimes(1);
  },
});

export const CommitSettlesStepsAndTyping = meta.story({
  args: { onCommit: fn() },
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Seats" });
    await userEvent.click(input);
    await userEvent.keyboard("{ArrowUp}");
    await expect(args.onCommit).toHaveBeenLastCalledWith(6);
    await userEvent.clear(input);
    await userEvent.type(input, "9");
    await expect(args.onCommit).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{Enter}");
    await expect(args.onCommit).toHaveBeenLastCalledWith(9);
    // Text that changes nothing settles nothing.
    await userEvent.keyboard("{Enter}");
    await expect(args.onCommit).toHaveBeenCalledTimes(2);
  },
});

export const ScrubTheNumberWhenTheLabelIsHidden = meta.story({
  args: {
    label: "Top",
    labelHidden: true,
    defaultValue: 4,
    min: 0,
    step: 1,
    scrub: true,
    hideSteppers: true,
    addonStart: "T",
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const field = canvas.getByRole("spinbutton", { name: "Top" });
    // The letter is inside the box, before the number, and not read out: the label names the field.
    const mark = canvasElement.querySelector(".cy-text-field .cy-number-field-start") as HTMLElement;
    await expect(mark).toHaveTextContent("T");
    await expect(mark).toHaveAttribute("aria-hidden", "true");
    await expect(mark.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The box is the handle: a drag from the letter moves the number.
    const box = canvasElement.querySelector(".cy-text-field[data-scrub]") as HTMLElement;
    await expect(box).toContainElement(mark);
    const at = pressAt(mark);
    mark.dispatchEvent(new PointerEvent("pointerdown", at(2)));
    window.dispatchEvent(new PointerEvent("pointermove", at(22)));
    window.dispatchEvent(new PointerEvent("pointerup", at(22, { buttons: 0 })));
    await waitFor(() => expect(field).toHaveAttribute("aria-valuenow", "9"));
    // A press that does not travel is still a click: it puts the caret in the number.
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.click(field);
    await expect(field).toHaveFocus();
    await expect(field).toHaveAttribute("aria-valuenow", "9");
  },
});

export const ScrubFromAnotherHandle = meta.story({
  render: (args) => {
    const Demo = () => {
      const [handle, setHandle] = useState<HTMLElement | null>(null);
      return (
        <Stack gap="2">
          <span ref={setHandle} data-testid="handle">
            margin-top
          </span>
          <NumberField {...args} label="margin-top" labelHidden scrub={{ current: handle }} />
        </Stack>
      );
    };
    return <Demo />;
  },
  args: { defaultValue: 0, min: undefined, max: undefined, step: 1 },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("spinbutton", { name: "margin-top" });
    const handle = canvas.getByTestId("handle");
    await waitFor(() => expect(handle).toHaveAttribute("data-scrub"));
    await expect(field).not.toHaveAttribute("data-scrub");
    const at = pressAt(handle);
    handle.dispatchEvent(new PointerEvent("pointerdown", at(30)));
    window.dispatchEvent(new PointerEvent("pointermove", at(10)));
    window.dispatchEvent(new PointerEvent("pointerup", at(10, { buttons: 0 })));
    await waitFor(() => expect(field).toHaveAttribute("aria-valuenow", "-5"));
  },
});

export const StableUnderHostileHost = meta.story({
  play: async ({ canvasElement }) => {
    const props = ["height", "font-size", "font-variant-numeric", "color", "padding-left", "box-sizing"];
    for (const selector of [".cy-text-field", ".cy-text-field-input", ".cy-number-field-steppers"]) {
      const { clean, hostile } = computeUnderHostileHost(canvasElement, selector, props);
      await expect({ selector, ...hostile }).toEqual({ selector, ...clean });
    }
    // Digits line up as they are typed (TextField's --cy-text-field-numeric, set by this field).
    const input = canvasElement.querySelector(".cy-text-field-input") as HTMLElement;
    await expect(getComputedStyle(input).fontVariantNumeric).toBe("tabular-nums");
  },
});

export const IdAndNamedAndDescribedFromOutside = meta.story({
  render: (args) => (
    <div>
      <span id="nf-heading">Guests</span>
      <span id="nf-hint">Adults only</span>
      <NumberField
        {...args}
        id="nf-guests"
        labelHidden
        description="Up to 20"
        aria-labelledby="nf-heading"
        aria-describedby="nf-hint"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole("spinbutton", { name: "Guests" });
    await expect(input).toHaveAttribute("id", "nf-guests");
    await expect(input).toHaveAccessibleDescription("Adults only Up to 20");
  },
});

export const CommitWhileTyping = meta.story({
  args: { label: "Opacity", min: 0, max: 100, defaultValue: 50, commit: "input" },
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Opacity" });
    await userEvent.clear(input);
    // The field may be empty (not required): emptying it applies "no value" at once.
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(input).not.toHaveAttribute("aria-valuenow");
    await userEvent.type(input, "7");
    await expect(args.onChange).toHaveBeenLastCalledWith(7);
    await userEvent.type(input, "5");
    await expect(args.onChange).toHaveBeenLastCalledWith(75);
    await expect(input).toHaveAttribute("aria-valuenow", "75");
    // Out of range or unreadable: not applied until it is again; the text is left as typed.
    await userEvent.type(input, "0");
    await expect(args.onChange).toHaveBeenCalledTimes(3);
    await expect(input).toHaveValue("750");
    // Leaving the field settles it as before: clamped and written back.
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith(100);
    await expect(input).toHaveValue("100");
  },
});

export const CommitWhileTypingKeepsARequiredValue = meta.story({
  args: { label: "Opacity", min: 0, max: 100, defaultValue: 50, commit: "input", required: true },
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Opacity" });
    await userEvent.clear(input);
    // Required: emptying is a step on the way to a new number, so the value stays until one is typed.
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(input).toHaveAttribute("aria-valuenow", "50");
    await userEvent.type(input, "8");
    await expect(args.onChange).toHaveBeenLastCalledWith(8);
  },
});

export const UnitStepperIconsAndFocusableSteppers = meta.story({
  args: {
    label: "Width",
    defaultValue: 12,
    unit: "px",
    incrementIcon: chevronUp,
    decrementIcon: chevronDown,
    steppersFocusable: true,
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Width" });
    // The unit is shown after the number and read with the value; it is not part of the typed text.
    await expect(input).toHaveValue("12");
    await expect(input).toHaveAttribute("aria-valuetext", "12 px");
    await expect(canvasElement.querySelector(".cy-number-field-unit")).toHaveTextContent("px");
    // Your own stepper icons.
    const plusButton = canvas.getByRole("button", { name: "Increase" });
    const path = (icon: typeof chevronUp) => (icon.body[0] as [string, { d: string }])[1].d;
    await expect(plusButton.querySelector("path")).toHaveAttribute("d", path(chevronUp));
    await expect(canvas.getByRole("button", { name: "Decrease" }).querySelector("path")).toHaveAttribute(
      "d",
      path(chevronDown),
    );
    // Steppers are Tab stops: Tab from the input reaches −, then +; pressing keeps focus on the stepper.
    input.focus();
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Decrease" })).toHaveFocus();
    await userEvent.tab();
    await expect(plusButton).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(input).toHaveValue("13");
    await expect(plusButton).toHaveFocus();
    // Its name shows as a tooltip (no native title) while it has keyboard focus.
    const tip = plusButton.closest(".cy-tooltip-anchor")?.querySelector(".cy-tooltip") as HTMLElement;
    await waitFor(() => expect(tip.matches(":popover-open")).toBe(true));
    await expect(tip).toHaveTextContent("Increase");
  },
});

/** A fixed `unit` may be typed after the number, as people paste it ("900px"); the number is what is kept. */
export const FixedUnitTypedAfterTheNumber = meta.story({
  args: { label: "Width", min: undefined, max: undefined, defaultValue: 768, unit: "px" },
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Width" });
    await userEvent.clear(input);
    await userEvent.type(input, "900PX{Enter}");
    await expect(input).toHaveValue("900");
    await expect(args.onChange).toHaveBeenLastCalledWith(900);
    await expect(input).toHaveAttribute("aria-valuetext", "900 px");
    // Another unit is not this field's: unreadable, so the last good value comes back.
    await userEvent.clear(input);
    await userEvent.type(input, "3rem{Enter}");
    await expect(input).toHaveValue("900");
  },
});

export const FocusableStepperAtItsLimitHandsFocusBack = meta.story({
  args: { defaultValue: 19, steppersFocusable: true },
  play: async ({ canvas, userEvent }) => {
    const plusButton = canvas.getByRole("button", { name: "Increase" });
    plusButton.focus();
    await userEvent.keyboard("{Enter}");
    // At max the button is disabled, so focus goes to the input instead of being lost.
    await expect(plusButton).toBeDisabled();
    await expect(canvas.getByRole("spinbutton", { name: "Seats" })).toHaveFocus();
  },
});

/** CSS lengths: a unit picked from `units` (typed after the number, or chosen in the list), read with the value. */
export const UnitsTypedOrChosen = meta.story({
  args: {
    label: "Width",
    min: undefined,
    max: undefined,
    defaultValue: 12,
    step: 0.5,
    units: ["px", "rem", "%"],
    onUnitChange: fn(),
  },
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Width" });
    const unit = canvas.getByRole("combobox", { name: "Unit" });
    // The first unit by default; the number stays a plain number and the unit is read with it.
    await expect(unit).toHaveTextContent("px");
    await expect(input).toHaveAttribute("aria-valuetext", "12 px");
    // Typing a unit after the number switches it (any case), and the number keeps only the number.
    await userEvent.clear(input);
    await userEvent.type(input, "1.5REM{Enter}");
    await expect(input).toHaveValue("1.5");
    await expect(args.onChange).toHaveBeenLastCalledWith(1.5);
    await expect(args.onUnitChange).toHaveBeenLastCalledWith("rem");
    await expect(unit).toHaveTextContent("rem");
    await expect(input).toHaveAttribute("aria-valuetext", "1.5 rem");
    // Or choose it in the list: the number stays.
    await userEvent.click(unit);
    await userEvent.click(canvas.getByRole("option", { name: "%" }));
    await expect(args.onUnitChange).toHaveBeenLastCalledWith("%");
    await expect(input).toHaveValue("1.5");
    // An unknown unit is unreadable text: the last good value comes back.
    await userEvent.clear(input);
    await userEvent.type(input, "3vmax{Enter}");
    await expect(input).toHaveValue("1.5");
    await expect(unit).toHaveTextContent("%");
    // Stepping keeps the unit.
    await userEvent.keyboard("{ArrowUp}");
    await expect(input).toHaveAttribute("aria-valuetext", "2 %");
  },
});

/** CSS keywords (`auto`, `none`) in place of a number; a step or a typed number goes back to numbers. */
export const KeywordsInsteadOfANumber = meta.story({
  args: {
    label: "Height",
    min: 0,
    max: undefined,
    defaultValue: 12,
    units: ["px", "%"],
    keywords: ["auto", "fit-content"],
    onKeywordChange: fn(),
  },
  play: async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole("spinbutton", { name: "Height" });
    await userEvent.clear(input);
    await userEvent.type(input, "Auto{Enter}");
    await expect(input).toHaveValue("auto");
    await expect(args.onKeywordChange).toHaveBeenLastCalledWith("auto");
    // A keyword is not a number: no aria-valuenow, and it is read as itself.
    await expect(input).not.toHaveAttribute("aria-valuenow");
    await expect(input).toHaveAttribute("aria-valuetext", "auto");
    // The number is kept: a step resumes from it and leaves the keyword.
    await userEvent.keyboard("{ArrowUp}");
    await expect(input).toHaveValue("13");
    await expect(args.onKeywordChange).toHaveBeenLastCalledWith(null);
    await expect(args.onChange).toHaveBeenLastCalledWith(13);
    // A keyword with its own hyphen is read whole, and typing a number leaves it.
    await userEvent.clear(input);
    await userEvent.type(input, "fit-content{Enter}");
    await expect(input).toHaveValue("fit-content");
    await userEvent.clear(input);
    await userEvent.type(input, "40%{Enter}");
    await expect(input).toHaveValue("40");
    await expect(input).toHaveAttribute("aria-valuetext", "40 %");
    await expect(args.onKeywordChange).toHaveBeenLastCalledWith(null);
  },
});

/** With `units` or `keywords`, a form gets the CSS value ("12px", "auto"); reset brings back the defaults. */
export const FormsGetTheCssValue = meta.story({
  render: () => (
    <form data-testid="form">
      <Stack gap="4">
        <NumberField
          label="Width"
          name="width"
          defaultValue={12}
          units={["px", "rem"]}
          keywords={["auto"]}
          locale="en-US"
        />
        <Button type="reset">Reset</Button>
      </Stack>
    </form>
  ),
  play: async ({ canvas, userEvent }) => {
    const form = canvas.getByTestId("form") as HTMLFormElement;
    const input = canvas.getByRole("spinbutton", { name: "Width" });
    await expect(new FormData(form).get("width")).toBe("12px");
    await userEvent.clear(input);
    await userEvent.type(input, "2rem{Enter}");
    await expect(new FormData(form).get("width")).toBe("2rem");
    await userEvent.clear(input);
    await userEvent.type(input, "auto{Enter}");
    await expect(new FormData(form).get("width")).toBe("auto");
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(input).toHaveValue("12"));
    await expect(canvas.getByRole("combobox", { name: "Unit" })).toHaveTextContent("px");
    await expect(new FormData(form).get("width")).toBe("12px");
  },
});

/** The unit list is disabled with the field, and a read-only field keeps its unit. */
export const UnitsFollowDisabledAndReadOnly = meta.story({
  render: () => (
    <Stack gap="4">
      <NumberField label="Gap" defaultValue={4} units={["px", "rem"]} disabled />
      <NumberField label="Inset" defaultValue={2} units={["px", "rem"]} defaultUnit="rem" readOnly />
    </Stack>
  ),
  play: async ({ canvas }) => {
    const [gapUnit, insetUnit] = canvas.getAllByRole("combobox", { name: "Unit" });
    await expect(gapUnit).toBeDisabled();
    await expect(insetUnit).toBeDisabled();
    await expect(insetUnit).toHaveTextContent("rem");
  },
});
