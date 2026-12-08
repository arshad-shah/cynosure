import { useState } from "react";
import { expect, waitFor, within } from "storybook/test";
import preview from "../../../.storybook/preview";
import { contrast, textContrast } from "../../test/color.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { CynosureTheme } from "../../theme/CynosureTheme.js";
import { createTheme } from "../../tokens/index.js";
import { Button } from "../Button/Button.js";
import { Stack } from "../Stack/Stack.js";
import { ProgressBar } from "./ProgressBar.js";

const TONES = ["accent", "success", "warning", "danger", "info", "neutral"] as const;

const meta = preview.meta({
  title: "Components/Feedback and display/ProgressBar",
  component: ProgressBar,
  args: { label: "Uploading 3 files", value: 40, max: 100, size: "md", tone: "accent", showValue: true },
  argTypes: {
    value: { control: { type: "range", min: 0, max: 100 } },
    size: { control: "inline-radio", options: ["xs", "sm", "md", "lg"] },
    tone: { control: "select", options: TONES },
    indeterminate: { control: "boolean" },
    meter: { control: "boolean" },
    steps: { control: { type: "number", min: 0, max: 10 } },
    valueText: { control: "text" },
    showValue: { control: "boolean" },
    labelHidden: { control: "boolean" },
  },
  decorators: [(Story) => <div style={{ maxWidth: 420 }}>{Story()}</div>],
});

const bar = (canvasElement: HTMLElement) =>
  canvasElement.querySelector(".cy-progress-bar-track") as HTMLElement;
const fillRatio = (canvasElement: HTMLElement) => {
  const track = bar(canvasElement).getBoundingClientRect();
  const fill = (canvasElement.querySelector(".cy-progress-bar-fill") as HTMLElement).getBoundingClientRect();
  return fill.width / track.width;
};

export const ReportsItsValue = meta.story({
  play: async ({ canvas, canvasElement }) => {
    const progress = canvas.getByRole("progressbar", { name: "Uploading 3 files" });
    await expect(progress).toHaveAttribute("aria-valuenow", "40");
    await expect(progress).toHaveAttribute("aria-valuemin", "0");
    await expect(progress).toHaveAttribute("aria-valuemax", "100");
    await expect(progress).toHaveAttribute("aria-valuetext", "40%");
    await expect(canvas.getByText("40%")).toBeVisible();
    await waitFor(() => expect(fillRatio(canvasElement)).toBeCloseTo(0.4, 2));
  },
});

export const UpdatesAndClamps = meta.story({
  render: (args) => {
    function Uploader() {
      const [value, setValue] = useState(20);
      return (
        <Stack gap="4">
          <ProgressBar {...args} value={value} max={50} />
          <Button onClick={() => setValue(35)}>Halfway-ish</Button>
          <Button onClick={() => setValue(80)}>Too far</Button>
          <Button onClick={() => setValue(-5)}>Below zero</Button>
        </Stack>
      );
    }
    return <Uploader />;
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const progress = canvas.getByRole("progressbar");
    await expect(progress).toHaveAttribute("aria-valuetext", "40%");
    await userEvent.click(canvas.getByRole("button", { name: "Halfway-ish" }));
    await expect(progress).toHaveAttribute("aria-valuenow", "35");
    await waitFor(() => expect(fillRatio(canvasElement)).toBeCloseTo(0.7, 2));
    // Out-of-range values are clamped, never drawn past the track.
    await userEvent.click(canvas.getByRole("button", { name: "Too far" }));
    await expect(progress).toHaveAttribute("aria-valuenow", "50");
    await waitFor(() => expect(fillRatio(canvasElement)).toBeCloseTo(1, 2));
    await userEvent.click(canvas.getByRole("button", { name: "Below zero" }));
    await expect(progress).toHaveAttribute("aria-valuenow", "0");
    await waitFor(() => expect(fillRatio(canvasElement)).toBeCloseTo(0, 2));
  },
});

export const Indeterminate = meta.story({
  args: { value: undefined, label: "Preparing export" },
  play: async ({ canvas, canvasElement }) => {
    const progress = canvas.getByRole("progressbar", { name: "Preparing export" });
    // Unknown amount: no current value, and busy.
    await expect(progress).not.toHaveAttribute("aria-valuenow");
    await expect(progress).not.toHaveAttribute("aria-valuetext");
    await expect(progress).toHaveAttribute("aria-busy", "true");
    await expect(canvas.queryByText("%", { exact: false })).toBeNull();
    const fill = canvasElement.querySelector(".cy-progress-bar-fill") as HTMLElement;
    await expect(fill.getAnimations().length).toBeGreaterThan(0);
  },
});

export const IndeterminateStaysStillUnderReducedMotion = meta.story({
  render: (args) => (
    <CynosureTheme theme={createTheme({ motion: "reduced" })}>
      <ProgressBar {...args} indeterminate label="Preparing export" />
    </CynosureTheme>
  ),
  play: async ({ canvasElement }) => {
    const fill = canvasElement.querySelector(".cy-progress-bar-fill") as HTMLElement;
    await expect(Number.parseFloat(getComputedStyle(fill).animationDuration)).toBe(0);
    // Still visible: a segment in the middle of the track.
    const track = bar(canvasElement).getBoundingClientRect();
    const box = fill.getBoundingClientRect();
    await expect(box.width).toBeGreaterThan(0);
    await expect(box.left).toBeGreaterThan(track.left);
    await expect(box.right).toBeLessThan(track.right);
  },
});

export const LabelsAndHiddenLabel = meta.story({
  args: {
    value: 3,
    max: 12,
    labelHidden: true,
    label: "Steps completed",
    labels: { value: (value, max) => `${value} of ${max} steps` },
  },
  play: async ({ canvas }) => {
    const progress = canvas.getByRole("progressbar", { name: "Steps completed" });
    await expect(progress).toHaveAttribute("aria-valuetext", "3 of 12 steps");
    await expect(canvas.getByText("3 of 12 steps")).toBeVisible();
    // The label is not shown, only announced.
    await expect(canvas.queryByText("Steps completed")).toBeNull();
  },
});

export const VisibleInEveryToneAndMode = meta.story({
  render: (args) => (
    <Stack gap="6">
      {(["light", "dark"] as const).map((mode) => (
        <CynosureTheme key={mode} mode={mode}>
          <div style={{ background: "var(--cy-color-surface)", padding: 8 }}>
            <Stack gap="3">
              {TONES.map((tone) => (
                <ProgressBar key={tone} {...args} tone={tone} label={`${mode} ${tone}`} value={60} />
              ))}
            </Stack>
          </div>
        </CynosureTheme>
      ))}
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    // The fill stands out from its track (non-text contrast, 3:1).
    for (const root of canvasElement.querySelectorAll(".cy-progress-bar")) {
      const name = root.querySelector(".cy-progress-bar-label")?.textContent;
      const fill = getComputedStyle(root.querySelector(".cy-progress-bar-fill") as Element).backgroundColor;
      const track = getComputedStyle(root.querySelector(".cy-progress-bar-track") as Element).backgroundColor;
      await expect({ name, visible: contrast(fill, track) >= 3 }).toEqual({ name, visible: true });
    }
  },
});

function CostRow({ dir }: { dir: "ltr" | "rtl" }) {
  return (
    <div
      dir={dir}
      data-testid={dir}
      style={{ display: "flex", alignItems: "center", gap: 8, inlineSize: 360, fontSize: 12 }}
    >
      <span>Seq Scan</span>
      <ProgressBar label="Cost 1234.5" labelHidden value={45} size="sm" tone="warning" style={{ flex: 1 }} />
      <span>cost: 1234.5</span>
    </div>
  );
}

export const SlimInlineBarInARow = meta.story({
  tags: ["visual"],
  render: () => (
    <Stack gap="4">
      <CostRow dir="ltr" />
      <CostRow dir="rtl" />
    </Stack>
  ),
  play: async ({ canvas }) => {
    for (const dir of ["ltr", "rtl"] as const) {
      const row = canvas.getByTestId(dir);
      const [first, last] = [...row.querySelectorAll(":scope > span")].map((el) =>
        el.getBoundingClientRect(),
      ) as [DOMRect, DOMRect];
      const root = row.querySelector(".cy-progress-bar") as HTMLElement;
      const track = bar(row).getBoundingClientRect();
      // No visible text: the label only names the bar, and the bar is as tall as its track.
      await expect(root.textContent).toBe("");
      await expect(Math.abs(root.getBoundingClientRect().height - track.height)).toBeLessThan(1);
      await expect(track.height).toBeLessThan(first.height);
      await expect(within(row).getByRole("progressbar", { name: "Cost 1234.5" })).toHaveAttribute(
        "aria-valuenow",
        "45",
      );
      // It takes the space left between the texts, on their line, and the row does not overflow.
      const [start, end] = dir === "ltr" ? [first, last] : [last, first];
      await expect(track.left).toBeGreaterThan(start.right);
      await expect(track.right).toBeLessThan(end.left);
      await expect(track.width).toBeGreaterThan(100);
      await expect(Math.abs(track.top + track.height / 2 - (first.top + first.height / 2))).toBeLessThan(1);
      await expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
      // The fill grows from the reading start.
      const fill = (row.querySelector(".cy-progress-bar-fill") as HTMLElement).getBoundingClientRect();
      await waitFor(() => expect(Math.abs(fill.width / track.width - 0.45)).toBeLessThan(0.01));
      if (dir === "ltr") await expect(Math.round(fill.left)).toBe(Math.round(track.left));
      else await expect(Math.round(fill.right)).toBe(Math.round(track.right));
    }
    // Host CSS cannot give the bar a label row or another height.
    const { clean, hostile } = computeUnderHostileHost(canvas.getByTestId("ltr"), ".cy-progress-bar", [
      "display",
      "height",
      "box-sizing",
    ]);
    await expect(hostile).toEqual(clean);
  },
});

export const FillsFromTheStartInRightToLeft = meta.story({
  render: (args) => (
    <div dir="rtl">
      <ProgressBar {...args} value={25} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const track = bar(canvasElement).getBoundingClientRect();
    const fill = (
      canvasElement.querySelector(".cy-progress-bar-fill") as HTMLElement
    ).getBoundingClientRect();
    await waitFor(() => expect(Math.round(fill.right)).toBe(Math.round(track.right)));
  },
});

export const SizesChangeThickness = meta.story({
  render: (args) => (
    <Stack gap="4">
      {(["sm", "md", "lg"] as const).map((size) => (
        <ProgressBar key={size} {...args} size={size} label={size} />
      ))}
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    const heights = [...canvasElement.querySelectorAll(".cy-progress-bar-track")].map(
      (t) => t.getBoundingClientRect().height,
    );
    await expect(heights[0]).toBeLessThan(heights[1] as number);
    await expect(heights[1]).toBeLessThan(heights[2] as number);
  },
});

export const ExtraSmallForDenseChrome = meta.story({
  args: { label: "Indexing", value: 60 },
  render: (args) => (
    <Stack gap="4">
      <ProgressBar {...args} size="xs" />
      <ProgressBar {...args} size="sm" label="Small" />
    </Stack>
  ),
  play: async ({ canvas, canvasElement }) => {
    const [xs, sm] = [...canvasElement.querySelectorAll(".cy-progress-bar")] as HTMLElement[];
    const track = (el: HTMLElement) =>
      (el.querySelector(".cy-progress-bar-track") as Element).getBoundingClientRect();
    // A thinner track than sm's, still visible.
    await expect(track(xs as HTMLElement).height).toBeLessThan(track(sm as HTMLElement).height);
    await expect(track(xs as HTMLElement).height).toBeGreaterThanOrEqual(2);
    // Smaller, still readable label and value, closer to the track.
    const size = (el: Element) => Number.parseFloat(getComputedStyle(el).fontSize);
    const label = canvas.getByText("Indexing");
    await expect(size(label)).toBeLessThan(size(canvas.getByText("Small")));
    await expect(size(label)).toBeGreaterThanOrEqual(11);
    await expect(textContrast(label)).toBeGreaterThanOrEqual(4.5);
    const gap = (el: HTMLElement) => Number.parseFloat(getComputedStyle(el).rowGap);
    await expect(gap(xs as HTMLElement)).toBeLessThan(gap(sm as HTMLElement));
    // It reports its value as at any size.
    await expect(canvas.getByRole("progressbar", { name: "Indexing" })).toHaveAttribute(
      "aria-valuenow",
      "60",
    );
  },
});

export const SegmentsForTimings = meta.story({
  args: {
    label: "Request timing",
    labelHidden: true,
    max: 200,
    offset: 20,
    marker: 150,
    markerLabel: "budget 150 ms",
    segments: [
      { value: 12, label: "DNS", tone: "info" },
      { value: 30, label: "Connect", color: "rgb(194 65 12)" },
      { value: 80, label: "Wait", tone: "warning" },
      { value: 18, label: "Download", tone: "success" },
    ],
  },
  play: async ({ canvas, canvasElement }) => {
    const bar = canvas.getByRole("progressbar", { name: "Request timing" });
    // Read as its parts, with the marker; the value is where the last part ends.
    await expect(bar).toHaveAttribute(
      "aria-valuetext",
      "DNS 12, Connect 30, Wait 80, Download 18, budget 150 ms",
    );
    await expect(bar).toHaveAttribute("aria-valuenow", "160");
    const parts = [...canvasElement.querySelectorAll<HTMLElement>(".cy-progress-bar-segment")];
    await expect(parts).toHaveLength(4);
    const track = bar.getBoundingClientRect();
    // The first part starts at the offset (20 of 200), and each starts where the last ended.
    await expect((parts[0] as HTMLElement).getBoundingClientRect().left - track.left).toBeCloseTo(
      track.width * 0.1,
      0,
    );
    await expect((parts[1] as HTMLElement).getBoundingClientRect().left).toBeCloseTo(
      (parts[0] as HTMLElement).getBoundingClientRect().right,
      0,
    );
    await expect(getComputedStyle(parts[1] as HTMLElement).backgroundColor).toBe("rgb(194, 65, 12)");
    const marker = canvasElement.querySelector(".cy-progress-bar-marker") as HTMLElement;
    await expect(
      marker.getBoundingClientRect().left + marker.getBoundingClientRect().width / 2 - track.left,
    ).toBeCloseTo(track.width * 0.75, 0);
  },
});

export const AMarkerOnAPlainBar = meta.story({
  args: { label: "Upload", value: 40, marker: 75 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "40%, marker at 75%");
  },
});

export const SegmentsTakeTheBarsTone = meta.story({
  args: { label: "Steps", tone: "success", max: 10, segments: [{ value: 4, label: "Done" }] },
  play: async ({ canvas, canvasElement }) => {
    const part = canvasElement.querySelector(".cy-progress-bar-segment") as HTMLElement;
    await expect(part).toHaveAttribute("data-tone", "success");
    await expect(canvas.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Done 4");
  },
});

const pills = (canvasElement: HTMLElement) => [
  ...canvasElement.querySelectorAll<HTMLElement>(".cy-progress-bar-step"),
];
const lit = (canvasElement: HTMLElement) => pills(canvasElement).filter((p) => p.hasAttribute("data-on"));

/** `meter`: a measurement (password strength, entropy), read as what it means, not a task's progress. */
export const MeterIsAMeasurement = meta.story({
  args: { label: "Password strength", meter: true, value: 3, max: 4, valueText: "Good", tone: "success" },
  play: async ({ canvas }) => {
    const meter = canvas.getByRole("meter", { name: "Password strength" });
    await expect(canvas.queryByRole("progressbar")).toBeNull();
    await expect(meter).toHaveAttribute("aria-valuenow", "3");
    await expect(meter).toHaveAttribute("aria-valuemin", "0");
    await expect(meter).toHaveAttribute("aria-valuemax", "4");
    await expect(meter).toHaveAttribute("aria-valuetext", "Good");
    // The words, not a percentage, are what shows.
    await expect(canvas.getByText("Good")).toBeVisible();
    await expect(canvas.queryByText("75%")).toBeNull();
  },
});

/** A meter always has a value: without one it reads 0 and never sweeps. */
export const MeterIsNeverIndeterminate = meta.story({
  args: { label: "Strength", meter: true, value: undefined, indeterminate: true, showValue: false },
  play: async ({ canvas, canvasElement }) => {
    const meter = canvas.getByRole("meter", { name: "Strength" });
    await expect(meter).toHaveAttribute("aria-valuenow", "0");
    await expect(meter).not.toHaveAttribute("aria-busy");
    await expect(canvasElement.querySelector("[data-indeterminate]")).toBeNull();
  },
});

/** `steps`: separate pills, lit up to round(value / max × steps), in the tone; the rest in the track colour. */
export const StepsLightUpToTheValue = meta.story({
  args: {
    label: "Password strength",
    meter: true,
    value: 2,
    max: 4,
    steps: 4,
    valueText: "Fair",
    tone: "warning",
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value ?? 0);
    // As a product would: the words and the tone follow the score.
    const strong = value >= 3.5;
    return (
      <Stack gap="4">
        <ProgressBar
          {...args}
          value={value}
          valueText={strong ? "Strong" : "Fair"}
          tone={strong ? "success" : "warning"}
        />
        <Button onClick={() => setValue(2.4)}>2.4 of 4</Button>
        <Button onClick={() => setValue(4)}>Full</Button>
      </Stack>
    );
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(pills(canvasElement)).toHaveLength(4);
    await expect(lit(canvasElement)).toHaveLength(2);
    const on = lit(canvasElement)[0] as HTMLElement;
    const off = pills(canvasElement)[3] as HTMLElement;
    // Lit and unlit differ visibly (3:1, as a fill against its track).
    await expect(
      contrast(getComputedStyle(on).backgroundColor, getComputedStyle(off).backgroundColor),
    ).toBeGreaterThanOrEqual(3);
    // The pills sit apart, in a row across the track.
    const a = (pills(canvasElement)[0] as HTMLElement).getBoundingClientRect();
    const b = (pills(canvasElement)[1] as HTMLElement).getBoundingClientRect();
    await expect(b.left - a.right).toBeGreaterThan(0);
    await expect(Math.round(a.top)).toBe(Math.round(b.top));
    await userEvent.click(canvas.getByRole("button", { name: "2.4 of 4" }));
    await waitFor(() => expect(lit(canvasElement)).toHaveLength(2));
    await userEvent.click(canvas.getByRole("button", { name: "Full" }));
    await waitFor(() => expect(lit(canvasElement)).toHaveLength(4));
    await expect(canvas.getByRole("meter")).toHaveAttribute("aria-valuenow", "4");
    await expect(canvas.getByRole("meter")).toHaveAttribute("aria-valuetext", "Strong");
  },
});

/** Steps also work on a progress bar (step 2 of 5), which keeps role="progressbar" and its own value text. */
export const StepsOnAProgressBar = meta.story({
  args: { label: "Setting up", value: 2, max: 5, steps: 5, valueText: "Step 2 of 5" },
  play: async ({ canvas, canvasElement }) => {
    const bar = canvas.getByRole("progressbar", { name: "Setting up" });
    await expect(bar).toHaveAttribute("aria-valuetext", "Step 2 of 5");
    await expect(canvas.getByText("Step 2 of 5")).toBeVisible();
    await expect(pills(canvasElement)).toHaveLength(5);
    await expect(lit(canvasElement)).toHaveLength(2);
    await expect(canvasElement.querySelector(".cy-progress-bar-fill")).toBeNull();
  },
});

/** Lit steps start at the inline start: the right-hand end in right-to-left text. */
export const StepsFillFromTheStartInRightToLeft = meta.story({
  args: { label: "Strength", meter: true, value: 1, max: 4, steps: 4, valueText: "Weak", tone: "danger" },
  render: (args) => (
    <div dir="rtl">
      <ProgressBar {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const first = lit(canvasElement)[0] as HTMLElement;
    const right = Math.max(...pills(canvasElement).map((p) => p.getBoundingClientRect().right));
    await expect(Math.round(first.getBoundingClientRect().right)).toBe(Math.round(right));
  },
});

export const StableUnderHostileHost = meta.story({
  play: async ({ canvasElement }) => {
    for (const selector of [".cy-progress-bar", ".cy-progress-bar-label", ".cy-progress-bar-track"]) {
      const { clean, hostile } = computeUnderHostileHost(canvasElement, selector, [
        "display",
        "height",
        "font-size",
        "box-sizing",
        "color",
        "text-transform",
        "letter-spacing",
      ]);
      await expect(hostile).toEqual(clean);
    }
  },
});

export const DefaultsAndBadInput = meta.story({
  render: () => (
    <Stack gap="4">
      <ProgressBar label="Plain" value={30} className="host-progress" />
      <ProgressBar label="Zero max" value={50} max={0} />
      <ProgressBar label="Not a number" value={Number.NaN} labelHidden />
    </Stack>
  ),
  play: async ({ canvas, canvasElement }) => {
    // Defaults: accent tone, md size, no value text; className is for layout.
    const plain = canvasElement.querySelector(".host-progress") as HTMLElement;
    await expect(plain).toHaveAttribute("data-tone", "accent");
    await expect(plain).toHaveAttribute("data-size", "md");
    await expect(canvas.queryByText("30%")).toBeNull();
    // A max of 0 falls back to 100 instead of dividing by zero.
    await expect(canvas.getByRole("progressbar", { name: "Zero max" })).toHaveAttribute(
      "aria-valuemax",
      "100",
    );
    // NaN is treated as unknown (indeterminate), and a hidden label leaves no empty header behind.
    const nan = canvas.getByRole("progressbar", { name: "Not a number" });
    await expect(nan).not.toHaveAttribute("aria-valuenow");
    await expect(nan.closest(".cy-progress-bar")?.querySelector(".cy-progress-bar-head")).toBeNull();
  },
});
