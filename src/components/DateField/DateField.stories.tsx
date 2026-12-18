import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { expect, fn, waitFor } from "storybook/test";
import { createStyleSheet } from "../../styles/inline.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { shownFully } from "../../test/settle.js";
import { Button } from "../Button/Button.js";
import { DateField } from "./DateField.js";

const meta = {
  title: "Components/Controls/DateField",
  component: DateField,
  args: { label: "Due date", today: "2026-11-10", weekStartsOn: 1, locale: "en-GB", onChange: fn() },
  argTypes: { size: { control: "inline-radio", options: ["sm", "md", "lg"] } },
  decorators: [(Story) => <div style={{ maxInlineSize: 320 }}>{Story()}</div>],
} satisfies Meta<typeof DateField>;
export default meta;
type Story = StoryObj<typeof meta>;

const focusedDate = () => (document.activeElement as HTMLElement | null)?.dataset.date;

export const TypeADate: Story = {
  tags: ["visual"],
  play: async ({ args, canvas, userEvent }) => {
    const field = canvas.getByRole("textbox", { name: "Due date" });
    await expect(field).toHaveAttribute("placeholder", "YYYY-MM-DD");
    await expect(field).toHaveAttribute("inputmode", "numeric");
    // Loose separators and single digits are read as a date when typing is finished.
    await userEvent.type(field, "2026/1/5");
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-01-05");
    await expect(field).toHaveValue("2026-01-05");
    // Enter finishes too; clearing the field reports no date.
    await userEvent.clear(field);
    await userEvent.type(field, "2026-12-24{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-12-24");
    await userEvent.clear(field);
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
  },
};

export const ExplainsWhatItCannotTake: Story = {
  args: { min: "2026-11-01", isDateDisabled: (d: string) => d === "2026-11-15" },
  play: async ({ args, canvas, userEvent }) => {
    const field = canvas.getByRole("textbox", { name: "Due date" });
    // Not a real date: explained, kept for correcting, not reported.
    await userEvent.type(field, "2026-02-30");
    await userEvent.tab();
    await expect(field).toHaveAccessibleDescription("Enter a date as YYYY-MM-DD");
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveValue("2026-02-30");
    await expect(args.onChange).not.toHaveBeenCalled();
    // Before `min`, or an unavailable day.
    await userEvent.clear(field);
    await userEvent.type(field, "2026-10-31");
    await userEvent.tab();
    await expect(field).toHaveAccessibleDescription("This date is not available");
    await userEvent.clear(field);
    await userEvent.type(field, "2026-11-15");
    await userEvent.tab();
    await expect(field).toHaveAccessibleDescription("This date is not available");
    // Corrected: the message goes.
    await userEvent.clear(field);
    await userEvent.type(field, "2026-11-16");
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-11-16");
    await expect(field).not.toHaveAttribute("aria-invalid", "true");
  },
};

export const PickFromTheCalendar: Story = {
  args: { defaultValue: "2026-11-20" },
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Choose a date" });
    await userEvent.click(button);
    const dialog = await canvas.findByRole("dialog", { name: "Choose a date" });
    await waitFor(() => expect(dialog).toBeVisible());
    // It opens on the chosen day, ready for the arrows.
    await waitFor(() => expect(focusedDate()).toBe("2026-11-20"));
    await userEvent.keyboard("{ArrowRight}{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-11-21");
    // Choosing closes it and puts focus back in the field.
    await waitFor(() => expect(canvas.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByRole("textbox", { name: "Due date" })).toHaveFocus();
    await expect(canvas.getByRole("textbox", { name: "Due date" })).toHaveValue("2026-11-21");
    // Escape closes without choosing.
    await userEvent.click(button);
    await canvas.findByRole("dialog");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(canvas.queryByRole("dialog")).toBeNull());
    await expect(args.onChange).toHaveBeenCalledTimes(1);
  },
};

/** Given a value that is not a real date, the calendar still opens on a day and its keys still work. */
export const TheCalendarOpensOnANotRealValue: Story = {
  args: { value: "2026-02-30" },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Choose a date" }));
    const dialog = await canvas.findByRole("dialog", { name: "Choose a date" });
    await waitFor(() => expect(dialog).toBeVisible());
    await waitFor(() => expect(focusedDate()).toBe("2026-11-10"));
    await userEvent.keyboard("{ArrowRight}{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-11-11");
  },
};

export const TheCalendarFollowsWhatIsTyped: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Due date" }), "2027-3-14");
    await userEvent.click(canvas.getByRole("button", { name: "Choose a date" }));
    await canvas.findByRole("dialog");
    await waitFor(() => expect(canvas.getByRole("grid", { name: "March 2027" })).toBeVisible());
    await waitFor(() => expect(focusedDate()).toBe("2027-03-14"));
  },
};

export const ArrowsStepTheDate: Story = {
  args: { defaultValue: "2026-11-10", max: "2026-12-01" },
  play: async ({ args, canvas, userEvent }) => {
    const field = canvas.getByRole("textbox", { name: "Due date" });
    await userEvent.click(field);
    await userEvent.keyboard("{ArrowUp}");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-11-11");
    await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-10-11");
    // The limits stop it.
    await userEvent.keyboard("{Shift>}{ArrowUp}{ArrowUp}{/Shift}");
    await expect(field).toHaveValue("2026-11-11");
    // Steps from a date being typed, not from the old one; nothing to step from does nothing.
    await userEvent.clear(field);
    await userEvent.type(field, "2026-11-30{ArrowDown}");
    await expect(field).toHaveValue("2026-11-29");
    await userEvent.clear(field);
    await userEvent.type(field, "soon{ArrowDown}");
    await expect(field).toHaveValue("soon");
  },
};

/** Weekends are unavailable: the arrows skip over them, and stop when nothing available is left before a limit. */
export const ArrowsSkipUnavailableDates: Story = {
  args: {
    defaultValue: "2026-11-13",
    max: "2026-11-15",
    isDateDisabled: (date: string) => [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay()),
  },
  play: async ({ args, canvas, userEvent }) => {
    const field = canvas.getByRole("textbox", { name: "Due date" });
    await userEvent.click(field);
    // Friday 13th: Saturday and Sunday are taken, and the max follows them, so Up does nothing.
    await userEvent.keyboard("{ArrowUp}");
    await expect(field).toHaveValue("2026-11-13");
    await expect(args.onChange).not.toHaveBeenCalled();
    // From Monday 16th typed past the max, Down skips back over the weekend to Friday.
    await userEvent.clear(field);
    await userEvent.type(field, "2026-11-16{ArrowDown}");
    await expect(field).toHaveValue("2026-11-13");
  },
};

/** Keys that belong to an input method's composition are not the field's. */
export const KeysWhileComposingAreTheInputMethods: Story = {
  args: { defaultValue: "2026-11-10" },
  play: async ({ args, canvas, userEvent }) => {
    const field = canvas.getByRole("textbox", { name: "Due date" });
    await userEvent.click(field);
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true, isComposing: true }),
    );
    await expect(field).toHaveValue("2026-11-10");
    await userEvent.clear(field);
    await userEvent.type(field, "2026-11-2");
    // Safari reports the composing Enter only as keyCode 229.
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, keyCode: 229 }));
    await expect(field).not.toHaveAttribute("aria-invalid", "true");
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const FormsAndReadOnly: Story = {
  render: (args) => (
    <form data-testid="form">
      <DateField {...args} name="due" defaultValue="2026-11-10" />
      <DateField label="Created" readOnly defaultValue="2026-01-02" />
      <DateField label="Locked" disabled defaultValue="2026-01-03" />
    </form>
  ),
  play: async ({ canvas }) => {
    const data = new FormData(canvas.getByTestId("form") as HTMLFormElement);
    await expect(data.get("due")).toBe("2026-11-10");
    // A read-only date has no picker; a disabled one has a disabled picker.
    await expect(canvas.getAllByRole("button", { name: "Choose a date" })).toHaveLength(2);
    await expect(canvas.getAllByRole("button", { name: "Choose a date" })[1]).toBeDisabled();
  },
};

export const FormsSubmitTheDateNotTheDraft: Story = {
  args: { min: "2026-11-01" },
  render: (args) => (
    <form data-testid="form" onSubmit={(event) => event.preventDefault()}>
      <DateField {...args} name="due" defaultValue="2026-11-10" />
      <Button type="reset">Reset</Button>
    </form>
  ),
  play: async ({ args, canvas, userEvent }) => {
    const form = canvas.getByTestId("form") as HTMLFormElement;
    const field = canvas.getByRole("textbox", { name: "Due date" });
    // What is being typed is not the value: the form keeps the last real date, and will not submit a wrong one.
    await userEvent.clear(field);
    await userEvent.type(field, "2026-02-30");
    await expect(new FormData(form).getAll("due")).toEqual(["2026-11-10"]);
    await expect(form.checkValidity()).toBe(false);
    await expect((field as HTMLInputElement).validationMessage).toBe("Enter a date as YYYY-MM-DD");
    await userEvent.tab();
    await expect(new FormData(form).getAll("due")).toEqual(["2026-11-10"]);
    await expect(form.checkValidity()).toBe(false);
    // A real date before `min` is not available either.
    await userEvent.clear(field);
    await userEvent.type(field, "2026-10-31");
    await expect((field as HTMLInputElement).validationMessage).toBe("This date is not available");
    // Corrected, it is submitted.
    await userEvent.clear(field);
    await userEvent.type(field, "2026-11-12");
    await userEvent.tab();
    await expect(form.checkValidity()).toBe(true);
    await expect(new FormData(form).getAll("due")).toEqual(["2026-11-12"]);
    // Resetting the form brings back the default, with no message, and reports nothing.
    await userEvent.clear(field);
    await userEvent.type(field, "nonsense");
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(field).toHaveValue("2026-11-10"));
    await expect(field).not.toHaveAttribute("aria-invalid", "true");
    await expect(form.checkValidity()).toBe(true);
    await expect(new FormData(form).getAll("due")).toEqual(["2026-11-10"]);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
  },
};

export const LabelsOverride: Story = {
  args: {
    label: "Échéance",
    labels: { open: "Choisir une date", invalid: "Date au format AAAA-MM-JJ" },
    locale: "fr-FR",
  },
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole("textbox", { name: "Échéance" });
    await userEvent.type(field, "demain");
    await userEvent.tab();
    await expect(field).toHaveAccessibleDescription("Date au format AAAA-MM-JJ");
    await userEvent.click(canvas.getByRole("button", { name: "Choisir une date" }));
    const grid = await canvas.findByRole("grid", { name: "novembre 2026" });
    await waitFor(() => expect(grid).toBeVisible());
  },
};

export const HiddenLabelDescriptionAndOwnError: Story = {
  args: {
    labelHidden: true,
    description: "Shown under the field",
    error: "Your own message",
    className: "mine",
    style: { maxInlineSize: 200 },
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const field = canvas.getByRole("textbox", { name: "Due date" });
    // The label still names it; your error replaces the field's own, even after a mistake.
    await expect(
      (canvasElement.querySelector("label") as HTMLElement).getBoundingClientRect().width,
    ).toBeLessThanOrEqual(1);
    await expect(field).toHaveAccessibleDescription(/Your own message/);
    await userEvent.type(field, "nonsense{Enter}");
    await expect(field).toHaveAccessibleDescription(/Your own message/);
    await expect(field).not.toHaveAccessibleDescription(/Enter a/);
    await expect(canvasElement.querySelector(".mine")).not.toBeNull();
  },
};

export const StableUnderHostileHost: Story = {
  play: async ({ canvasElement }) => {
    const { clean, hostile } = computeUnderHostileHost(canvasElement, ".cy-text-field-input", [
      "height",
      "font-size",
      "padding-left",
      "font-variant-numeric",
    ]);
    await expect(hostile).toEqual(clean);
    // Digits line up as they are typed (TextField's --cy-text-field-numeric, set by this field).
    await expect(clean["font-variant-numeric"]).toBe("tabular-nums");
  },
};

function ShadowDateField() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el || el.shadowRoot) return;
    const root = el.attachShadow({ mode: "open" });
    root.adoptedStyleSheets = [createStyleSheet()];
    const mount = document.createElement("div");
    root.append(mount);
    createRoot(mount).render(
      <DateField label="Shadow date" defaultValue="2026-11-20" today="2026-11-10" locale="en-GB" />,
    );
  }, []);
  return <div data-testid="host" ref={host} style={{ paddingBlockEnd: 360 }} />;
}

export const OpensOnTheChosenDayInsideAShadowRoot: Story = {
  render: () => <ShadowDateField />,
  play: async ({ canvas, userEvent }) => {
    const host = await canvas.findByTestId("host");
    await waitFor(() => expect(host.shadowRoot?.querySelector("button")).toBeTruthy());
    const root = host.shadowRoot as ShadowRoot;
    await userEvent.click(root.querySelector("button") as HTMLElement);
    // The calendar is found inside the shadow root too, so focus lands on the chosen day.
    await waitFor(() => expect((root.activeElement as HTMLElement | null)?.dataset.date).toBe("2026-11-20"));
    // Let the panel finish fading in before the page is checked for contrast.
    await shownFully(root.querySelector('[role="dialog"]') as HTMLElement);
  },
};
