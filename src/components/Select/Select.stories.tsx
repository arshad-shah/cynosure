import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import preview from "../../../.storybook/preview";
import { flag, settings, tag } from "../../icons/index.js";
import { backdrop, contrast, rgb } from "../../test/color.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { shownFully } from "../../test/settle.js";
import { Button } from "../Button/Button.js";
import { Popover } from "../Popover/Popover.js";
import { Select, type SelectOption } from "./Select.js";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana", description: "Ripe" },
  { value: "blueberry", label: "Blueberry", disabled: true },
  { value: "cherry", label: "Cherry" },
  { value: "date", label: "Date" },
];

const meta = preview.meta({
  title: "Components/Controls/Select",
  component: Select,
  args: {
    label: "Fruit",
    options: fruits,
    placeholder: "Pick one",
    onChange: fn(),
    size: "md",
    variant: "outline",
  },
  argTypes: {
    size: { control: "inline-radio", options: ["xs", "sm", "md", "lg"] },
    variant: { control: "inline-radio", options: ["outline", "soft"] },
    label: { control: "text" },
    placeholder: { control: "text" },
    description: { control: "text" },
    error: { control: "text" },
    disabled: { control: "boolean" },
    required: { control: "boolean" },
  },
});

const list = (root: HTMLElement) => root.querySelector('[role="listbox"]') as HTMLElement;
const isOpen = (el: HTMLElement) => el.matches(":popover-open");
const active = (root: HTMLElement) => {
  const id = (root.querySelector('[role="combobox"]') as HTMLElement).getAttribute("aria-activedescendant");
  return id ? (root.querySelector(`[id="${id}"]`) as HTMLElement).textContent : null;
};

export const ClickToOpenAndSelect = meta.story({
  tags: ["visual"],
  play: async ({ canvas, canvasElement, args, userEvent }) => {
    const trigger = canvas.getByRole("combobox", { name: "Fruit" });
    await expect(trigger).toHaveTextContent("Pick one");
    await userEvent.click(trigger);
    await waitFor(() => expect(isOpen(list(canvasElement))).toBe(true));
    await shownFully(list(canvasElement));
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(canvas.getByRole("option", { name: /Banana/ }));
    await expect(trigger).toHaveTextContent("Banana");
    await expect(args.onChange).toHaveBeenCalledWith("banana");
    await expect(isOpen(list(canvasElement))).toBe(false);
    await expect(trigger).toHaveFocus();
  },
});

export const KeyboardNavigatesSkipsDisabledAndEscapeCancels = meta.story({
  args: { defaultValue: "apple" },
  play: async ({ canvas, canvasElement, args, userEvent }) => {
    const trigger = canvas.getByRole("combobox");
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(isOpen(list(canvasElement))).toBe(true));
    await expect(active(canvasElement)).toBe("Apple");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect(active(canvasElement)).toMatch(/^Cherry/);
    await userEvent.keyboard("{Escape}");
    await expect(isOpen(list(canvasElement))).toBe(false);
    await expect(trigger).toHaveTextContent("Apple");
    await userEvent.keyboard("{Enter}{End}{Enter}");
    await expect(trigger).toHaveTextContent("Date");
    await expect(args.onChange).toHaveBeenCalledWith("date");
  },
});

export const TypeaheadIgnoresComposition = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = canvas.getByRole("combobox");
    await userEvent.click(trigger);
    await userEvent.keyboard("ch");
    await expect(active(canvasElement)).toBe("Cherry");
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "d", bubbles: true, isComposing: true }));
    await expect(active(canvasElement)).toBe("Cherry");
    await userEvent.keyboard("{Tab}");
    await expect(trigger).toHaveTextContent("Cherry");
  },
});

const many = Array.from({ length: 200 }, (_, i) => ({
  value: `item-${i}`,
  label: `Item ${String(i + 1).padStart(3, "0")} with a rather long descriptive label`,
}));

export const ManyOptionsScrollAndTruncate = meta.story({
  args: { options: many, defaultValue: "item-0" },
  render: (args) => (
    <div style={{ width: 220 }}>
      <Select {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = canvas.getByRole("combobox");
    const value = trigger.querySelector(".cy-select-value") as HTMLElement;
    await expect(getComputedStyle(value).textOverflow).toBe("ellipsis");
    await userEvent.click(trigger);
    await userEvent.keyboard("{End}");
    const listbox = list(canvasElement);
    const last = canvas.getByRole("option", { name: /Item 200/ });
    await waitFor(() => {
      const l = listbox.getBoundingClientRect();
      const o = last.getBoundingClientRect();
      expect(o.bottom).toBeLessThanOrEqual(l.bottom + 1);
      expect(o.top).toBeGreaterThanOrEqual(l.top - 1);
    });
  },
});

export const FormValueRequiredAndReset = meta.story({
  render: (args) => (
    <form data-testid="form">
      <Select {...args} name="fruit" required defaultValue="" />
    </form>
  ),
  play: async ({ canvas, userEvent }) => {
    const form = canvas.getByTestId("form") as HTMLFormElement;
    await expect(form.checkValidity()).toBe(false);
    await userEvent.click(canvas.getByRole("combobox"));
    await userEvent.click(canvas.getByRole("option", { name: "Date" }));
    await expect(form.checkValidity()).toBe(true);
    await expect(new FormData(form).get("fruit")).toBe("date");
    form.reset();
    await waitFor(() => expect(canvas.getByRole("combobox")).toHaveTextContent("Pick one"));
    await expect(new FormData(form).get("fruit")).toBe("");
  },
});

/**
 * `emptyOption` is a first option for no value ("Any"): choosing it sets "" with no sentinel, the trigger shows its
 * label, and the form submits "". It is reached by the keys and type-ahead like any option, and works with groups.
 */
export const EmptyOptionForNoValue = meta.story({
  render: (args) => (
    <form data-testid="form">
      <Select
        {...args}
        label="Level"
        name="level"
        emptyOption="Any level"
        defaultValue="warn"
        options={[
          { value: "error", label: "Error", group: "Problems" },
          { value: "warn", label: "Warning", group: "Problems" },
          { value: "info", label: "Info", group: "Other" },
        ]}
      />
    </form>
  ),
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const form = canvas.getByTestId("form") as HTMLFormElement;
    const trigger = canvas.getByRole("combobox", { name: "Level" });
    await expect(trigger).toHaveTextContent("Warning");
    // The empty option is first, outside the groups, and chosen with a click.
    await userEvent.click(trigger);
    await waitFor(() => expect(isOpen(list(canvasElement))).toBe(true));
    const options = canvas.getAllByRole("option");
    await expect(options[0]).toHaveAccessibleName("Any level");
    await expect(options[0]?.closest('[role="group"]')).toBeNull();
    await userEvent.click(canvas.getByRole("option", { name: "Any level" }));
    await expect(args.onChange).toHaveBeenLastCalledWith("");
    await expect(trigger).toHaveTextContent("Any level");
    await expect(trigger.querySelector("[data-placeholder]")).toBeNull();
    await expect(new FormData(form).get("level")).toBe("");
    // Keyboard: it opens on the empty option (the current value), Down picks the next, Home goes back to it.
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(active(canvasElement)).toBe("Any level"));
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith("error");
    await userEvent.keyboard("{ArrowDown}{Home}");
    await expect(active(canvasElement)).toBe("Any level");
    await userEvent.keyboard("{Enter}");
    await expect(args.onChange).toHaveBeenLastCalledWith("");
    // Type-ahead finds it by its label.
    await userEvent.keyboard("i");
    await waitFor(() => expect(active(canvasElement)).toBe("Info"));
    await new Promise((r) => setTimeout(r, 600));
    await userEvent.keyboard("a");
    await expect(active(canvasElement)).toBe("Any level");
    await userEvent.keyboard("{Escape}");
    // Reset goes back to the default value.
    form.reset();
    await waitFor(() => expect(trigger).toHaveTextContent("Warning"));
  },
});

function Controlled() {
  const [value, setValue] = useState("cherry");
  return (
    <div>
      <Select label="Fruit" options={fruits} value={value} onChange={setValue} />
      <output data-testid="out">{value}</output>
    </div>
  );
}

export const ControlledValue = meta.story({
  render: () => <Controlled />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("combobox")).toHaveTextContent("Cherry");
    await userEvent.click(canvas.getByRole("combobox"));
    await userEvent.click(canvas.getByRole("option", { name: "Apple" }));
    await expect(canvas.getByTestId("out")).toHaveTextContent("apple");
  },
});

export const InsideAPopover = meta.story({
  render: (args) => (
    <Popover label="Filters" trigger={(p) => <Button {...p}>Filters</Button>}>
      <Select {...args} />
      <p>Choose a fruit to filter by.</p>
    </Popover>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
    const popover = await canvas.findByRole("dialog", { name: "Filters" });
    await userEvent.click(canvas.getByRole("combobox", { name: "Fruit" }));
    await canvas.findByRole("listbox");
    // A press elsewhere in the popover closes only the list; Escape closes the list first, then the popover.
    await userEvent.click(canvas.getByText("Choose a fruit to filter by."));
    await waitFor(() => expect(canvas.queryByRole("listbox")).toBeNull());
    // Waited for: the popover is still fading in when a fast run gets here, and reads as invisible until it has.
    await waitFor(() => expect(popover).toBeVisible());
    await userEvent.click(canvas.getByRole("combobox", { name: "Fruit" }));
    await canvas.findByRole("listbox");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(canvas.queryByRole("listbox")).toBeNull());
    await expect(popover).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(canvas.queryByRole("dialog", { name: "Filters" })).toBeNull());
  },
});

export const GroupedOptions = meta.story({
  args: {
    label: "Format",
    options: [
      { value: "png", label: "PNG", group: "Image" },
      { value: "jpg", label: "JPEG", group: "Image" },
      { value: "pdf", label: "PDF", group: "Document" },
      { value: "docx", label: "Word", group: "Document" },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Format" }));
    const doc = await canvas.findByRole("group", { name: "Document" });
    await expect(doc).toContainElement(canvas.getByRole("option", { name: "PDF" }));
    // Arrow keys move over the headings, from one group into the next.
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await expect(canvas.getByRole("combobox", { name: "Format" })).toHaveTextContent("PDF");
  },
});

export const OutsideClickCloses = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await waitFor(() => expect(isOpen(list(canvasElement))).toBe(true));
    await userEvent.click(canvasElement);
    await expect(isOpen(list(canvasElement))).toBe(false);
  },
});

export const FlipsAboveNearTheBottom = meta.story({
  render: (args) => (
    <div style={{ position: "fixed", insetInline: 16, bottom: 4 }}>
      <Select {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = canvas.getByRole("combobox");
    await userEvent.click(trigger);
    await waitFor(() => expect(isOpen(list(canvasElement))).toBe(true));
    await expect(list(canvasElement).getBoundingClientRect().bottom).toBeLessThanOrEqual(
      trigger.getBoundingClientRect().top,
    );
  },
});

export const CoarsePointerRows = meta.story({
  tags: ["touch", "!dev"],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    for (const option of canvas.getAllByRole("option"))
      await expect(option.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
});

const hitArea = (el: Element) => Number.parseFloat(getComputedStyle(el, "::before").height);

export const ExtraSmallForDenseChrome = meta.story({
  args: { size: "xs", defaultValue: "apple", label: "Dense" },
  render: (args) => (
    <div style={{ display: "flex", gap: 12, alignItems: "end", inlineSize: 360 }}>
      <Select {...args} />
      <Select {...args} size="sm" label="Small" />
    </div>
  ),
  play: async ({ canvas, canvasElement, args, userEvent }) => {
    const xs = canvas.getByRole("combobox", { name: "Dense" });
    const sm = canvas.getByRole("combobox", { name: "Small" });
    // A 20px trigger with smaller text and chevron than sm's.
    const box = xs.getBoundingClientRect();
    await expect(box.height).toBe(20);
    const size = (el: Element) => Number.parseFloat(getComputedStyle(el).fontSize);
    await expect(size(xs)).toBeLessThan(size(sm));
    await expect(size(xs)).toBeGreaterThanOrEqual(11);
    const chevron = (el: Element) =>
      (el.querySelector(".cy-select-chevron") as Element).getBoundingClientRect();
    await expect(chevron(xs).height).toBeLessThan(chevron(sm).height);
    await expect(chevron(xs).bottom).toBeLessThanOrEqual(box.bottom);
    // The chosen value is whole inside the trigger.
    const value = xs.querySelector(".cy-select-value") as HTMLElement;
    await expect(value.scrollHeight).toBeLessThanOrEqual(value.clientHeight + 1);
    // Still 24px to press: a click just below the visible edge opens it.
    await expect(hitArea(xs)).toBeGreaterThanOrEqual(24);
    await expect(document.elementFromPoint(box.left + 8, box.bottom + 1)).toBe(xs);
    // The keyboard works as at any size.
    xs.focus();
    await userEvent.keyboard("{ArrowDown}");
    const lists = canvasElement.querySelectorAll('[role="listbox"]');
    await waitFor(() => expect(isOpen(lists[0] as HTMLElement)).toBe(true));
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(xs).toHaveTextContent("Banana");
    await expect(args.onChange).toHaveBeenCalledWith("banana");
  },
});

export const ExtraSmallCoarsePointer = meta.story({
  tags: ["touch", "!dev"],
  args: { size: "xs" },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = canvas.getByRole("combobox");
    // The trigger stays dense; its invisible hit area grows to 44px.
    await expect(trigger.getBoundingClientRect().height).toBe(20);
    await expect(hitArea(trigger)).toBeGreaterThanOrEqual(44);
    await userEvent.pointer({ keys: "[TouchA]", target: trigger });
    await waitFor(() => expect(isOpen(list(canvasElement))).toBe(true));
  },
});

export const StableUnderHostileHost = meta.story({
  play: async ({ canvasElement }) => {
    const { clean, hostile } = computeUnderHostileHost(canvasElement, '[role="combobox"]', [
      "height",
      "border-radius",
      "background-color",
      "font-size",
      "padding-inline-start",
    ]);
    await expect(hostile).toEqual(clean);
  },
});

export const ArrowUpOpensAtLastAndTypingWhileClosedJumps = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = canvas.getByRole("combobox");
    trigger.focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(active(canvasElement)).toBe("Date");
    await userEvent.keyboard("{ArrowUp}{Home}{PageDown}");
    await expect(active(canvasElement)).toBe("Date");
    await userEvent.keyboard("{PageUp}{Escape}");
    await userEvent.keyboard("c");
    await waitFor(() => expect(isOpen(list(canvasElement))).toBe(true));
    await expect(active(canvasElement)).toBe("Cherry");
  },
});

export const PageKeysStopAtTheLastUsableOption = meta.story({
  args: {
    options: [
      { value: "first", label: "First", disabled: true },
      { value: "a", label: "Alpha" },
      { value: "b", label: "Bravo" },
      { value: "c", label: "Charlie" },
      { value: "last", label: "Last", disabled: true },
    ],
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    canvas.getByRole("combobox").focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(active(canvasElement)).toBe("Alpha");
    await userEvent.keyboard("{PageDown}");
    await expect(active(canvasElement)).toBe("Charlie");
    await userEvent.keyboard("{PageUp}");
    await expect(active(canvasElement)).toBe("Alpha");
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByRole("combobox")).toHaveTextContent("Alpha");
  },
});

const manageConnections = fn();
const connections: SelectOption[] = [
  { value: "prod", label: "Production", trailing: "3 tabs" },
  { value: "staging", label: "Staging", dimmed: true },
  { value: "local", label: "Local", trailing: "Ctrl+3" },
];

export const TrailingDimmedAndAFooterAction = meta.story({
  tags: ["visual"],
  args: {
    label: "Connection",
    options: connections,
    defaultValue: "prod",
    footer: { label: "Manage connections…", icon: settings, onSelect: manageConnections },
  },
  play: async ({ canvas, canvasElement, args, userEvent }) => {
    const trigger = canvas.getByRole("combobox");
    await userEvent.click(trigger);
    await waitFor(() => expect(isOpen(list(canvasElement))).toBe(true));
    // Trailing text is in the row (the trigger shows the label only); a dimmed option is still choosable.
    await expect(canvas.getByRole("option", { name: /Production/ })).toHaveTextContent("3 tabs");
    await expect(trigger).not.toHaveTextContent("3 tabs");
    const staging = canvas.getByRole("option", { name: /Staging/ });
    await expect(staging).toHaveAttribute("data-dimmed");
    await expect(staging).not.toHaveAttribute("aria-disabled");
    // The footer is the last option: End, ArrowDown and PageDown reach it, and it never goes past it.
    await userEvent.keyboard("{End}");
    await expect(active(canvasElement)).toBe("Manage connections…");
    // The list draws the action with its icon.
    await expect(
      canvas.getByRole("option", { name: "Manage connections…" }).querySelector("svg"),
    ).not.toBeNull();
    await userEvent.keyboard("{ArrowDown}");
    await expect(active(canvasElement)).toBe("Manage connections…");
    await userEvent.keyboard("{ArrowUp}");
    await expect(active(canvasElement)).toMatch(/^Local/);
    await userEvent.keyboard("{Home}{PageDown}");
    await expect(active(canvasElement)).toBe("Manage connections…");
    // Tab on the footer leaves without running it or changing the value.
    await userEvent.keyboard("{Tab}");
    await expect(manageConnections).not.toHaveBeenCalled();
    await expect(isOpen(list(canvasElement))).toBe(false);
    // Enter runs it: the list closes, the value stays and focus returns to the trigger.
    trigger.focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(active(canvasElement)).toBe("Manage connections…");
    await userEvent.keyboard("{Enter}");
    await expect(manageConnections).toHaveBeenCalledTimes(1);
    await expect(isOpen(list(canvasElement))).toBe(false);
    await expect(trigger).toHaveTextContent("Production");
    await expect(trigger).toHaveFocus();
    // So does a press; choosing the dimmed option works.
    await userEvent.click(trigger);
    await userEvent.click(canvas.getByRole("option", { name: "Manage connections…" }));
    await expect(manageConnections).toHaveBeenCalledTimes(2);
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.click(trigger);
    await userEvent.click(canvas.getByRole("option", { name: /Staging/ }));
    await expect(args.onChange).toHaveBeenLastCalledWith("staging");
  },
});

export const AllDisabledHasNoActiveOption = meta.story({
  args: { options: [{ value: "x", label: "Only", disabled: true }], labels: { empty: "Nothing" } },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await expect(active(canvasElement)).toBeNull();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(canvas.getByRole("combobox")).toHaveTextContent("Pick one");
  },
});

export const EmptyOptionsShowsEmptyLabel = meta.story({
  args: { options: [], labels: { empty: "Nothing to pick" } },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox"));
    await expect(list(canvasElement)).toHaveTextContent("Nothing to pick");
  },
});

export const DisabledNeitherSubmitsNorBlocks = meta.story({
  render: (args) => (
    <form data-testid="form">
      <Select {...args} name="fruit" required disabled defaultValue="" />
      <Select {...args} label="Kept" name="kept" disabled defaultValue="apple" />
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByTestId("form") as HTMLFormElement;
    await expect(form.checkValidity()).toBe(true);
    await expect(new FormData(form).has("kept")).toBe(false);
  },
});

export const InvalidSubmitFocusesTheTriggerAndExplains = meta.story({
  render: (args) => (
    <form data-testid="form" onSubmit={(e) => e.preventDefault()}>
      <Select {...args} name="fruit" required defaultValue="" labels={{ required: "Choose a fruit." }} />
    </form>
  ),
  play: async ({ canvas }) => {
    (canvas.getByTestId("form") as HTMLFormElement).requestSubmit();
    const trigger = canvas.getByRole("combobox", { name: "Fruit" });
    await waitFor(() => expect(trigger).toHaveFocus());
    await expect(canvas.getByRole("alert")).toHaveTextContent("Choose a fruit.");
    await expect(trigger).toHaveAttribute("aria-invalid", "true");
  },
});

export const NarrowTriggerLongLabels = meta.story({
  args: {
    options: Array.from({ length: 5 }, (_, i) => ({
      value: `long-${i}`,
      label: `Option ${i + 1}: a deliberately long label that keeps going well past any sensible list width`,
    })),
    defaultValue: "long-0",
  },
  render: (args) => (
    <div style={{ width: 220, marginInlineStart: 200 }}>
      <Select {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = canvas.getByRole("combobox");
    await userEvent.click(trigger);
    await waitFor(() => expect(isOpen(list(canvasElement))).toBe(true));
    const l = list(canvasElement).getBoundingClientRect();
    const t = trigger.getBoundingClientRect();
    await expect(Math.abs(l.left - t.left)).toBeLessThan(1);
    await expect(l.width).toBeLessThanOrEqual(Math.max(t.width, 320) + 1);
    const label = canvasElement.querySelector(".cy-option-list-label") as HTMLElement;
    await expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
  },
});

export const SpaceOpensAndStaysOpen = meta.story({
  args: { defaultValue: "apple" },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = canvas.getByRole("combobox");
    trigger.focus();
    await userEvent.keyboard(" ");
    await new Promise((r) => setTimeout(r, 150));
    await expect(isOpen(list(canvasElement))).toBe(true);
    await userEvent.keyboard("{ArrowDown} ");
    await expect(trigger).toHaveTextContent("Banana");
    await new Promise((r) => setTimeout(r, 150));
    await expect(isOpen(list(canvasElement))).toBe(false);
  },
});

export const HiddenLabelStillNamesTheTrigger = meta.story({
  args: { labelHidden: true },
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole("combobox", { name: "Fruit" });
    const field = canvasElement.querySelector(".cy-field") as HTMLElement;
    await expect(
      Math.abs(trigger.getBoundingClientRect().top - field.getBoundingClientRect().top),
    ).toBeLessThan(1);
  },
});

/** A colour token as painted sRGB, resolved next to `near` (so it follows that element's theme). */
function token(near: Element, name: string) {
  const probe = document.createElement("i");
  probe.style.color = `var(${name})`;
  near.after(probe);
  const value = rgb(getComputedStyle(probe).color);
  probe.remove();
  return value;
}
const VIOLET = "rgb(124, 58, 237)";

const priorities: SelectOption[] = [
  { value: "low", label: "Low", icon: flag, iconTone: "info" },
  { value: "high", label: "High", icon: flag, iconTone: "danger" },
  { value: "garden", label: "Garden", icon: tag, iconColor: VIOLET },
  { value: "blocked", label: "Blocked", icon: flag, iconTone: "danger", iconColor: VIOLET, disabled: true },
  { value: "none", label: "No priority", icon: flag },
  { value: "text", label: "Text only" },
];
const optionIcon = (option: HTMLElement) => option.querySelector(".cy-icon") as SVGElement;
const colourOf = (el: Element) => rgb(getComputedStyle(el).color);

export const OptionIconsKeepTheirColourInTheListAndTheTrigger = meta.story({
  args: { label: "Priority", options: priorities },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = canvas.getByRole("combobox", { name: "Priority" });
    const danger = token(trigger, "--cy-color-danger");
    await userEvent.click(trigger);
    await shownFully(list(canvasElement));
    const option = (name: string) => canvas.getByRole("option", { name });
    await expect(colourOf(optionIcon(option("Low")))).toEqual(token(trigger, "--cy-color-info"));
    await expect(colourOf(optionIcon(option("High")))).toEqual(danger);
    await expect(colourOf(optionIcon(option("Garden")))).toEqual(rgb(VIOLET));
    // Without the props an icon is the option's text colour, as before; a disabled option's icon is muted with its row.
    await expect(colourOf(optionIcon(option("No priority")))).toEqual(colourOf(option("No priority")));
    await expect(colourOf(optionIcon(option("Blocked")))).toEqual(colourOf(option("Blocked")));
    await expect(getComputedStyle(option("Blocked")).opacity).toBe("0.45");
    await expect(option("Text only").querySelector(".cy-icon")).toBeNull();
    // The highlighted option keeps the icon's colour, readable on the highlight (3:1 for graphics).
    await userEvent.hover(option("High"));
    await expect(option("High")).toHaveAttribute("data-active");
    await expect(colourOf(optionIcon(option("High")))).toEqual(danger);
    for (const name of ["Low", "High"]) {
      await userEvent.hover(option(name));
      const ratio = contrast(getComputedStyle(optionIcon(option(name))).color, backdrop(option(name)));
      await expect({ name, visible: ratio >= 3 }).toEqual({ name, visible: true });
    }
    // A disabled option cannot be chosen, so its icon never reaches the trigger.
    await userEvent.click(option("Blocked"));
    await expect(isOpen(list(canvasElement))).toBe(true);
    await expect(trigger.querySelector(".cy-select-icon")).toBeNull();
    // Chosen: the trigger shows the icon in the same colour, and so does the now selected option.
    await userEvent.click(option("High"));
    await expect(trigger).toHaveTextContent("High");
    await expect(colourOf(optionIcon(trigger))).toEqual(danger);
    // (The list has closed, so the option is looked up in the DOM, not among what is on screen.)
    await expect(colourOf(optionIcon(canvas.getByRole("option", { name: "High", hidden: true })))).toEqual(
      danger,
    );
    await userEvent.click(trigger);
    await shownFully(list(canvasElement));
    await userEvent.click(option("Garden"));
    await expect(colourOf(optionIcon(trigger))).toEqual(rgb(VIOLET));
    await userEvent.click(trigger);
    await shownFully(list(canvasElement));
    await userEvent.click(option("No priority"));
    await expect(colourOf(optionIcon(trigger))).toEqual(colourOf(trigger));
    // Opening and closing again from the trigger leaves the chosen icon as it is.
    await userEvent.click(trigger);
    await waitFor(() => expect(isOpen(list(canvasElement))).toBe(true));
    await userEvent.click(trigger);
    await waitFor(() => expect(isOpen(list(canvasElement))).toBe(false));
    await expect(colourOf(optionIcon(trigger))).toEqual(colourOf(trigger));
  },
});

export const DisabledSelectMutesTheChosenIcon = meta.story({
  args: { label: "Priority", options: priorities, defaultValue: "high", disabled: true },
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("combobox", { name: "Priority" });
    await expect(trigger).toBeDisabled();
    await expect(colourOf(optionIcon(trigger))).toEqual(colourOf(trigger));
    await expect(optionIcon(trigger)).not.toHaveAttribute("data-tone");
  },
});

export const OptionIconColourIsStableUnderHostileHost = meta.story({
  args: { label: "Priority", options: priorities, defaultValue: "high" },
  play: async ({ canvasElement }) => {
    for (const selector of [
      ".cy-select-trigger .cy-select-icon",
      '[role="option"] .cy-select-icon[data-tone="info"]',
      '[role="option"] .cy-select-icon[style*="color"]',
      '[role="option"][aria-disabled="true"] .cy-select-icon',
    ]) {
      const icon = computeUnderHostileHost(canvasElement, selector, ["color", "stroke", "width"]);
      await expect({ selector, ...icon.hostile }).toEqual({ selector, ...icon.clean });
    }
    const chosen = computeUnderHostileHost(canvasElement, ".cy-select-trigger .cy-select-icon", ["color"]);
    await expect(rgb(chosen.hostile.color as string)).toEqual(
      token(canvasElement.querySelector(".cy-select") as Element, "--cy-color-danger"),
    );
  },
});

export const SplitSettingsRow = meta.story({
  render: (args) => (
    <div style={{ display: "grid", gap: 12, inlineSize: 560 }}>
      <Select {...args} label="Theme" description="Light, dark or the system's." layout="split" width="md" />
      <Select {...args} label="Language" layout="split" width="md" />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const theme = canvas.getByRole("combobox", { name: "Theme" });
    const language = canvas.getByRole("combobox", { name: "Language" });
    await expect(theme).toHaveAccessibleDescription("Light, dark or the system's.");
    // At the end of the row, after the text, and lined up with the next row's control.
    const label = canvas.getByText("Theme").getBoundingClientRect();
    const box = theme.getBoundingClientRect();
    const field = (canvasElement.querySelector(".cy-field") as Element).getBoundingClientRect();
    await expect(box.left).toBeGreaterThan(label.right);
    await expect(box.left).toBe(language.getBoundingClientRect().left);
    await expect(box.width).toBe(language.getBoundingClientRect().width);
    await expect(Math.round(box.right)).toBe(Math.round(field.right));
    // It still opens from the keyboard.
    theme.focus();
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(theme).toHaveAttribute("aria-expanded", "true"));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(theme).toHaveAttribute("aria-expanded", "false"));
  },
});

export const IdAndNamedAndDescribedFromOutside = meta.story({
  render: (args) => (
    <div>
      <span id="sel-heading">Favourite fruit</span>
      <span id="sel-hint">For the menu</span>
      <Select
        {...args}
        id="sel-fruit"
        labelHidden
        description="Pick one"
        aria-labelledby="sel-heading"
        aria-describedby="sel-hint"
      />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = canvas.getByRole("combobox", { name: "Favourite fruit" });
    await expect(trigger).toHaveAttribute("id", "sel-fruit");
    await expect(trigger).toHaveAccessibleDescription("For the menu Pick one");
    await userEvent.click(trigger);
    await expect(list(canvasElement)).toHaveAccessibleName("Favourite fruit");
    await userEvent.keyboard("{Escape}");
  },
});
