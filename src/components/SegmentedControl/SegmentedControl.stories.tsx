import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { expect, fn, waitFor, within } from "storybook/test";
import { code, moon, sun, tree } from "../../icons/index.js";
import { contrast, textContrast } from "../../test/color.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { CynosureTheme } from "../../theme/index.js";
import { createTheme } from "../../tokens/index.js";
import { Button } from "../Button/Button.js";
import { SegmentedControl } from "./SegmentedControl.js";

const meta = {
  title: "Components/Controls/SegmentedControl",
  component: SegmentedControl,
  args: {
    label: "View",
    name: "view",
    defaultValue: "tree",
    options: [
      { value: "tree", label: "Tree", icon: tree },
      { value: "raw", label: "Raw", icon: code },
      { value: "table", label: "Table", disabled: true },
    ],
    onChange: fn(),
    size: "md",
    tone: "neutral",
  },
  argTypes: {
    size: { control: "inline-radio", options: ["xs", "sm", "md", "lg"] },
    tone: { control: "select", options: ["accent", "neutral", "danger", "success", "warning", "info"] },
    iconOnly: { control: "boolean" },
    fullWidth: { control: "boolean" },
    disabled: { control: "boolean" },
    label: { control: "text" },
  },
} satisfies Meta<typeof SegmentedControl>;
export default meta;
type Story = StoryObj<typeof meta>;

export const ArrowKeysSelect: Story = {
  tags: ["visual"],
  play: async ({ canvas, args, userEvent }) => {
    await expect(canvas.getByRole("radiogroup", { name: "View" })).toBeInTheDocument();
    await userEvent.tab();
    await expect(canvas.getByRole("radio", { name: "Tree" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByRole("radio", { name: "Raw" })).toBeChecked();
    await expect(args.onChange).toHaveBeenLastCalledWith("raw");
  },
};

export const HomeAndEndJumpToTheEnds: Story = {
  args: {
    defaultValue: "b",
    options: [
      { value: "a", label: "Day", disabled: true },
      { value: "b", label: "Week" },
      { value: "c", label: "Month" },
      { value: "d", label: "Year" },
      { value: "e", label: "Decade", disabled: true },
    ],
  },
  play: async ({ canvas, args, userEvent }) => {
    canvas.getByRole("radio", { name: "Week" }).focus();
    // End: the last segment that can be chosen (disabled ones are skipped), checked and focused.
    await userEvent.keyboard("{End}");
    await expect(canvas.getByRole("radio", { name: "Year" })).toBeChecked();
    await expect(canvas.getByRole("radio", { name: "Year" })).toHaveFocus();
    await expect(args.onChange).toHaveBeenLastCalledWith("d");
    await userEvent.keyboard("{Home}");
    await expect(canvas.getByRole("radio", { name: "Week" })).toBeChecked();
    await expect(canvas.getByRole("radio", { name: "Week" })).toHaveFocus();
    await expect(args.onChange).toHaveBeenLastCalledWith("b");
    // Already there: no change is reported.
    await userEvent.keyboard("{Home}");
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

/** Any text is a value: quotes, spaces and brackets in values still label their segment and work with Home and End. */
export const AnyTextIsAValue: Story = {
  args: {
    defaultValue: 'say "hi"',
    options: [
      { value: 'say "hi"', label: "Quoted" },
      { value: "a b", label: "Spaced" },
      { value: "a_b", label: "Underscored" },
      { value: "x]'\\", label: "Brackets" },
    ],
  },
  play: async ({ canvas, args, userEvent }) => {
    // Every segment is named by its label (the label's `for` finds its radio).
    await userEvent.click(canvas.getByText("Spaced"));
    await expect(canvas.getByRole("radio", { name: "Spaced" })).toBeChecked();
    await userEvent.click(canvas.getByText("Underscored"));
    await expect(canvas.getByRole("radio", { name: "Underscored" })).toBeChecked();
    await expect(canvas.getByRole("radio", { name: "Spaced" })).not.toBeChecked();
    await userEvent.keyboard("{End}");
    await expect(canvas.getByRole("radio", { name: "Brackets" })).toHaveFocus();
    await expect(args.onChange).toHaveBeenLastCalledWith("x]'\\");
    await userEvent.keyboard("{Home}");
    await expect(canvas.getByRole("radio", { name: "Quoted" })).toHaveFocus();
    await expect(args.onChange).toHaveBeenLastCalledWith('say "hi"');
  },
};

export const IconOnlySegmentsAreNamed: Story = {
  tags: ["visual"],
  args: {
    iconOnly: true,
    label: "Theme",
    defaultValue: "light",
    options: [
      { value: "light", label: "Light", icon: sun },
      { value: "dark", label: "Dark", icon: moon },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("radio", { name: "Light" })).toBeChecked();
    await expect(canvas.getByRole("radio", { name: "Dark" })).toBeInTheDocument();
  },
};

export const DoubleActivationChangesOnce: Story = {
  play: async ({ canvas, args, userEvent }) => {
    await userEvent.dblClick(canvas.getByText("Raw"));
    await expect(args.onChange).toHaveBeenCalledTimes(1);
  },
};

export const IndicatorFollowsSelectionAndResets: Story = {
  render: (args) => (
    <form data-testid="form">
      <SegmentedControl {...args} />
    </form>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const segment = (text: string) =>
      canvas.getByText(text).closest(".cy-segmented-control-segment") as Element;
    const bg = (text: string) => getComputedStyle(segment(text)).backgroundColor;
    const inactive = bg("Raw");
    await expect(bg("Tree")).not.toBe(inactive);
    await userEvent.click(canvas.getByText("Raw"));
    await expect(bg("Raw")).not.toBe(bg("Tree"));
    (canvas.getByTestId("form") as HTMLFormElement).reset();
    await waitFor(() => expect(canvas.getByRole("radio", { name: "Tree" })).toBeChecked());
    await expect(canvasElement.querySelectorAll(".cy-segmented-control-segment")).toHaveLength(3);
  },
};

export const ActiveSegmentStandsOutInLightAndDark: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: 12, justifyItems: "start" }}>
      {(["light", "dark"] as const).map((mode) => (
        <CynosureTheme key={mode} mode={mode} style={{ padding: 12, background: "var(--cy-color-bg)" }}>
          <SegmentedControl {...args} label={`View on ${mode}`} />
        </CynosureTheme>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    // The active segment is a filled pill on the track. It has to be seen as one in every mode, not only read from
    // the text colour: in dark the raised surface is as dark as the track, which made the pill vanish.
    for (const mode of ["light", "dark"]) {
      const group = canvas.getByRole("radiogroup", { name: `View on ${mode}` });
      const active = within(group).getByText("Tree").closest(".cy-segmented-control-segment") as Element;
      const track = getComputedStyle(group).backgroundColor;
      await expect(contrast(getComputedStyle(active).backgroundColor, track)).toBeGreaterThanOrEqual(1.2);
      await expect(textContrast(within(group).getByText("Tree"))).toBeGreaterThanOrEqual(4.5);
      await expect(textContrast(within(group).getByText("Raw"))).toBeGreaterThanOrEqual(4.5);
    }
  },
};

export const SameNameTwiceKeepsEachSelection: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: 12, justifyItems: "start" }}>
      <SegmentedControl {...args} label="First view" defaultValue="tree" />
      <SegmentedControl {...args} label="Second view" defaultValue="raw" />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    // Two controls given the same `name` (two rows of a list, two panels) are still two groups: each keeps its
    // own selection, and a click in one never moves the other.
    const first = within(canvas.getByRole("radiogroup", { name: "First view" }));
    const second = within(canvas.getByRole("radiogroup", { name: "Second view" }));
    await expect(first.getByRole("radio", { name: "Tree" })).toBeChecked();
    await expect(second.getByRole("radio", { name: "Raw" })).toBeChecked();
    await userEvent.click(second.getByText("Tree"));
    await expect(second.getByRole("radio", { name: "Tree" })).toBeChecked();
    await expect(first.getByRole("radio", { name: "Tree" })).toBeChecked();
    await userEvent.click(first.getByText("Raw"));
    await expect(first.getByRole("radio", { name: "Raw" })).toBeChecked();
    await expect(second.getByRole("radio", { name: "Tree" })).toBeChecked();
    const ids = [...canvasElement.querySelectorAll("input[type=radio]")].map((input) => input.id);
    await expect(new Set(ids).size).toBe(ids.length);
  },
};

export const NameSubmitsTheValueWithItsForm: Story = {
  render: (args) => (
    <form data-testid="form">
      <SegmentedControl {...args} />
    </form>
  ),
  play: async ({ canvas, userEvent }) => {
    const form = canvas.getByTestId("form") as HTMLFormElement;
    const sent = () => new FormData(form).getAll("view");
    await expect(sent()).toEqual(["tree"]);
    // Only the given name is submitted, not the control's own grouping.
    await expect([...new FormData(form).keys()]).toEqual(["view"]);
    await userEvent.click(canvas.getByText("Raw"));
    await expect(sent()).toEqual(["raw"]);
    form.reset();
    await waitFor(() => expect(sent()).toEqual(["tree"]));
  },
};

export const SelectedSegmentCornersFollowTheTrack: Story = {
  tags: ["visual"],
  args: { defaultValue: "raw" },
  render: (args) => (
    <div style={{ display: "grid", gap: 12, justifyItems: "start" }}>
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <SegmentedControl
          key={size}
          {...args}
          name={`view-${size}`}
          label={`View ${size}`}
          size={size}
          defaultValue={size === "md" ? "tree" : "raw"}
        />
      ))}
      <div style={{ "--cy-segmented-control-radius": "16px" } as CSSProperties}>
        <SegmentedControl {...args} name="view-custom" label="View custom" />
      </div>
      <CynosureTheme theme={createTheme({ radius: 2 })}>
        <SegmentedControl {...args} name="view-round" label="View round" />
      </CynosureTheme>
    </div>
  ),
  play: async ({ canvasElement }) => {
    // The selected pill sits inside the track's padding, so its corners must be the track's minus that padding: the
    // two curves stay parallel at the first and the last segment, at every size, theme roundness and radius override.
    const px = (value: string) => Number.parseFloat(value);
    for (const group of canvasElement.querySelectorAll<HTMLElement>(".cy-segmented-control")) {
      const track = getComputedStyle(group);
      const segments = group.querySelectorAll<HTMLElement>(".cy-segmented-control-segment");
      const expected = Math.max(0, px(track.borderTopLeftRadius) - px(track.paddingTop));
      for (const segment of [segments[0], segments[segments.length - 1]] as HTMLElement[]) {
        const style = getComputedStyle(segment);
        await expect(px(style.borderTopLeftRadius)).toBeCloseTo(expected, 1);
        await expect(px(style.borderBottomRightRadius)).toBeCloseTo(expected, 1);
      }
    }
  },
};

export const SmallLinesUpWithOtherSmallControls: Story = {
  args: { size: "sm" },
  render: (args) => (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <SegmentedControl {...args} />
      <Button size="sm">Beside it</Button>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    // A small control is as tall as every other small control, so a row of them lines up.
    const group = canvas.getByRole("radiogroup", { name: "View" });
    const button = canvas.getByRole("button", { name: "Beside it" });
    await expect(group.getBoundingClientRect().height).toBe(button.getBoundingClientRect().height);
    // The segment looks smaller than 24px there, so its hit area reaches past it.
    const segment = canvasElement.querySelector(".cy-segmented-control-segment") as Element;
    await expect(Number.parseFloat(getComputedStyle(segment, "::before").height)).toBeGreaterThanOrEqual(24);
  },
};

export const CoarsePointerSegments: Story = {
  tags: ["touch", "!dev"],
  play: async ({ canvasElement }) => {
    for (const s of canvasElement.querySelectorAll(".cy-segmented-control-segment"))
      await expect(s.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
};

export const ExtraSmallLinesUpWithOtherDenseControls: Story = {
  args: { size: "xs" },
  render: (args) => (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <SegmentedControl {...args} />
      <Button size="xs">Beside it</Button>
      <SegmentedControl {...args} label="Small" size="sm" />
    </div>
  ),
  play: async ({ canvas, args, userEvent }) => {
    const group = canvas.getByRole("radiogroup", { name: "View" });
    const small = canvas.getByRole("radiogroup", { name: "Small" });
    // As tall as an xs button (20px), with smaller text and icons than sm's.
    await expect(group.getBoundingClientRect().height).toBe(20);
    await expect(group.getBoundingClientRect().height).toBe(
      canvas.getByRole("button", { name: "Beside it" }).getBoundingClientRect().height,
    );
    const size = (el: Element) => Number.parseFloat(getComputedStyle(el).fontSize);
    await expect(size(group)).toBeLessThan(size(small));
    await expect(size(group)).toBeGreaterThanOrEqual(11);
    const icon = (el: Element) => (el.querySelector(".cy-icon") as Element).getBoundingClientRect().height;
    await expect(icon(group)).toBeLessThan(icon(small));
    // Each segment is still 24px to press.
    const segment = group.querySelector(".cy-segmented-control-segment") as Element;
    await expect(Number.parseFloat(getComputedStyle(segment, "::before").height)).toBeGreaterThanOrEqual(24);
    // Arrow keys still choose.
    const tree = within(group).getByRole("radio", { name: "Tree" });
    tree.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(within(group).getByRole("radio", { name: "Raw" })).toBeChecked();
    await expect(args.onChange).toHaveBeenLastCalledWith("raw");
  },
};

export const ExtraSmallCoarsePointer: Story = {
  tags: ["touch", "!dev"],
  args: { size: "xs" },
  play: async ({ canvas, args, userEvent }) => {
    const group = canvas.getByRole("radiogroup", { name: "View" });
    // A dense control stays dense on touch; each segment's invisible hit area reaches 44px.
    await expect(group.getBoundingClientRect().height).toBe(20);
    for (const s of group.querySelectorAll(".cy-segmented-control-segment"))
      await expect(Number.parseFloat(getComputedStyle(s, "::before").height)).toBeGreaterThanOrEqual(44);
    await userEvent.pointer({ keys: "[TouchA]", target: canvas.getByText("Raw") });
    await expect(args.onChange).toHaveBeenLastCalledWith("raw");
  },
};

export const StableUnderHostileHost: Story = {
  play: async ({ canvasElement }) => {
    const { clean, hostile } = computeUnderHostileHost(canvasElement, ".cy-segmented-control", [
      "height",
      "border-radius",
      "background-color",
      "padding-top",
    ]);
    await expect(hostile).toEqual(clean);
  },
};
