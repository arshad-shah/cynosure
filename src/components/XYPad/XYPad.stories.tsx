import { useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import preview from "../../../.storybook/preview";
import { move } from "../../icons/move.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { XYPad, type XYPadPoint } from "./XYPad.js";

const meta = preview.meta({
  title: "Components/Controls/XYPad",
  component: XYPad,
  args: {
    label: "Shadow offset",
    defaultValue: [{ x: 0, y: 0 }],
    xMin: -50,
    xMax: 50,
    yMin: -50,
    yMax: 50,
    step: 1,
    yDirection: "down",
    crosshair: { x: 0, y: 0 },
    pointIcon: move,
    onChange: fn(),
    onCommit: fn(),
  },
  argTypes: {
    yDirection: { control: "inline-radio", options: ["up", "down"] },
    disabled: { control: "boolean" },
  },
  decorators: [(Story) => <div style={{ width: 200, padding: 24 }}>{Story()}</div>],
});

const padOf = (canvasElement: HTMLElement) => canvasElement.querySelector(".cy-xy-pad") as HTMLElement;

/** Presses, moves and releases a pointer at fractions of the pad (0,0 the top left; 1,1 the bottom right). */
function drag(
  target: HTMLElement,
  pad: HTMLElement,
  from: [number, number],
  to: [number, number],
  { pointerType = "mouse", release = true } = {},
) {
  const box = pad.getBoundingClientRect();
  const at = ([fx, fy]: [number, number]) => ({
    clientX: box.left + fx * box.width,
    clientY: box.top + fy * box.height,
  });
  const init = {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: 9,
    pointerType,
    button: 0,
    buttons: 1,
  };
  const mid: [number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  target.dispatchEvent(new PointerEvent("pointerdown", { ...init, isPrimary: true, ...at(from) }));
  target.dispatchEvent(new PointerEvent("pointermove", { ...init, isPrimary: true, ...at(mid) }));
  target.dispatchEvent(new PointerEvent("pointermove", { ...init, isPrimary: true, ...at(to) }));
  if (release)
    target.dispatchEvent(new PointerEvent("pointerup", { ...init, isPrimary: true, ...at(to), buttons: 0 }));
}

export const Default = meta.story({
  tags: ["visual"],
  play: async ({ canvas }) => {
    const pad = canvas.getByRole("group", { name: "Shadow offset" });
    const point = canvas.getByRole("slider", { name: "Point 1" });
    // The point sits on the crosshair at the middle of the pad.
    const p = point.getBoundingClientRect();
    const b = pad.getBoundingClientRect();
    await expect(Math.abs(p.left + p.width / 2 - (b.left + b.width / 2))).toBeLessThan(1.5);
    await expect(Math.abs(p.top + p.height / 2 - (b.top + b.height / 2))).toBeLessThan(1.5);
    await expect(point).toHaveAttribute("aria-roledescription", "2D slider");
    await expect(point).toHaveAttribute("aria-valuetext", "0, 0");
  },
});

export const ArrowKeysMoveAPointAndCommitOnRelease = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    const point = canvas.getByRole("slider", { name: "Point 1" });
    await userEvent.click(point);
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await expect(point).toHaveAttribute("aria-valuetext", "2, 0");
    await expect(args.onChange).toHaveBeenLastCalledWith([{ x: 2, y: 0 }]);
    // Screen axes: Down is a larger y.
    await userEvent.keyboard("{ArrowDown}");
    await expect(point).toHaveAttribute("aria-valuetext", "2, 1");
    // Shift moves ten steps; the edge stops it.
    await userEvent.keyboard(
      "{Shift>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Shift}",
    );
    await expect(point).toHaveAttribute("aria-valuetext", "-50, 1");
    // Each released key commits what it moved to.
    await expect(args.onCommit).toHaveBeenLastCalledWith([{ x: -50, y: 1 }]);
  },
});

export const WithoutARangeItRunsFromZeroToOne = meta.story({
  args: {
    defaultValue: [{ x: 0.5, y: 0.5 }],
    xMin: undefined,
    xMax: undefined,
    yMin: undefined,
    yMax: undefined,
    step: undefined,
    bigStep: undefined,
    yDirection: undefined,
    crosshair: undefined,
    pointIcon: undefined,
  },
  play: async ({ args, canvas, userEvent }) => {
    const point = canvas.getByRole("slider", { name: "Point 1" });
    await expect(point).toHaveAttribute("aria-valuemin", "0");
    await expect(point).toHaveAttribute("aria-valuemax", "1");
    await expect(point.querySelector("svg")).toBeNull();
    await userEvent.click(point);
    // A step is 1% of the range; Up is a larger y unless told otherwise.
    await userEvent.keyboard("{ArrowRight}{ArrowUp}");
    await expect(point).toHaveAttribute("aria-valuetext", "0.51, 0.51");
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await expect(point).toHaveAttribute("aria-valuetext", "0.41, 0.51");
    // Any other key leaves the point alone and changes nothing.
    const calls = (args.onChange as ReturnType<typeof fn>).mock.calls.length;
    await userEvent.keyboard("a{Home}");
    await expect(point).toHaveAttribute("aria-valuetext", "0.41, 0.51");
    await expect(args.onChange).toHaveBeenCalledTimes(calls);
  },
});

export const ARangeOfOneValuePinsThePointToTheStart = meta.story({
  args: { xMin: 5, xMax: 5, yMin: 5, yMax: 5, defaultValue: [{ x: 5, y: 5 }], crosshair: undefined },
  play: async ({ canvas }) => {
    const pad = canvas.getByRole("group", { name: "Shadow offset" });
    const point = canvas.getByRole("slider", { name: "Point 1" });
    // y runs down here, so the start of both axes is the top left corner.
    const p = point.getBoundingClientRect();
    const b = pad.getBoundingClientRect();
    await expect(Math.abs(p.left + p.width / 2 - b.left)).toBeLessThan(1.5);
    await expect(Math.abs(p.top + p.height / 2 - b.top)).toBeLessThan(1.5);
  },
});

export const UpIsLargerOnAChart = meta.story({
  args: {
    label: "Curve",
    defaultValue: [{ x: 0.25, y: 0.1 }],
    xMin: 0,
    xMax: 1,
    yMin: 0,
    yMax: 1,
    step: 0.01,
    yDirection: "up",
    crosshair: undefined,
    pointIcon: undefined,
  },
  play: async ({ canvas, userEvent }) => {
    const point = canvas.getByRole("slider", { name: "Point 1" });
    await userEvent.click(point);
    await userEvent.keyboard("{ArrowUp}");
    await expect(point).toHaveAttribute("aria-valuetext", "0.25, 0.11");
    // Drawn from the bottom: a larger y is higher on the pad.
    const pad = canvas.getByRole("group", { name: "Curve" }).getBoundingClientRect();
    const p = point.getBoundingClientRect();
    await expect(Math.abs(p.top + p.height / 2 - (pad.bottom - 0.11 * pad.height))).toBeLessThan(1.5);
  },
});

export const PressingThePadTakesTheNearestPointThere = meta.story({
  args: {
    label: "Handles",
    defaultValue: [
      { x: 0.2, y: 0.2 },
      { x: 0.8, y: 0.8 },
    ],
    xMin: 0,
    xMax: 1,
    yMin: 0,
    yMax: 1,
    step: 0.01,
    crosshair: undefined,
    pointIcon: undefined,
  },
  play: async ({ args, canvas, canvasElement }) => {
    const pad = padOf(canvasElement);
    // Near the second point (screen axes: 0.9 across, 0.9 down).
    drag(pad, pad, [0.9, 0.9], [0.7, 0.6]);
    const second = canvas.getByRole("slider", { name: "Point 2" });
    await waitFor(() => expect(second).toHaveAttribute("aria-valuetext", "0.7, 0.6"));
    await expect(canvas.getByRole("slider", { name: "Point 1" })).toHaveAttribute(
      "aria-valuetext",
      "0.2, 0.2",
    );
    await expect(second).toHaveFocus();
    await expect(args.onCommit).toHaveBeenCalledTimes(1);
    await expect(args.onCommit).toHaveBeenLastCalledWith([
      { x: 0.2, y: 0.2 },
      { x: 0.7, y: 0.6 },
    ]);
  },
});

export const DraggingAPointKeepsItUnderThePointer = meta.story({
  args: { label: "Offset", defaultValue: [{ x: 0, y: 0 }] },
  play: async ({ canvas, canvasElement }) => {
    const pad = padOf(canvasElement);
    const point = canvas.getByRole("slider", { name: "Point 1" });
    const b = pad.getBoundingClientRect();
    const p = point.getBoundingClientRect();
    // Grab the point a little off its centre: it moves by the drag, without jumping to the press.
    const grab: [number, number] = [
      (p.left + p.width / 2 + 4 - b.left) / b.width,
      (p.top + p.height / 2 + 4 - b.top) / b.height,
    ];
    drag(point, pad, grab, [grab[0] + 0.2, grab[1] - 0.1]);
    await waitFor(() => expect(point).toHaveAttribute("aria-valuetext", "20, -10"));
  },
});

export const EscapeCancelsADrag = meta.story({
  play: async ({ args, canvas, canvasElement }) => {
    const pad = padOf(canvasElement);
    const point = canvas.getByRole("slider", { name: "Point 1" });
    drag(pad, pad, [0.5, 0.5], [0.9, 0.1], { release: false });
    await waitFor(() => expect(point).toHaveAttribute("aria-valuetext", "40, -40"));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await waitFor(() => expect(point).toHaveAttribute("aria-valuetext", "0, 0"));
    await expect(args.onCommit).not.toHaveBeenCalled();
  },
});

function Controlled() {
  const [points, setPoints] = useState<XYPadPoint[]>([{ x: 10, y: -5 }]);
  return (
    <>
      <XYPad
        label="Offset"
        value={points}
        onChange={setPoints}
        xMin={-50}
        xMax={50}
        yMin={-50}
        yMax={50}
        step={1}
        yDirection="down"
        valueText={(p) => `${p.x}px across, ${p.y}px down`}
        pointLabel={() => "Shadow"}
      />
      <output>{`${points[0]?.x} ${points[0]?.y}`}</output>
    </>
  );
}

export const ControlledWithItsOwnWords = meta.story({
  render: () => <Controlled />,
  play: async ({ canvas, userEvent }) => {
    const point = canvas.getByRole("slider", { name: "Shadow" });
    await expect(point).toHaveAttribute("aria-valuetext", "10px across, -5px down");
    await userEvent.click(point);
    await userEvent.keyboard("{ArrowUp}");
    await expect(canvas.getByText("10 -6")).toBeVisible();
  },
});

export const DisabledTakesNoPressAndNoFocus = meta.story({
  args: { disabled: true },
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const point = canvas.getByRole("slider", { name: "Point 1" });
    await expect(point).not.toHaveAttribute("tabindex");
    await expect(point).toHaveAttribute("aria-disabled", "true");
    drag(padOf(canvasElement), padOf(canvasElement), [0.5, 0.5], [0.9, 0.9]);
    await userEvent.tab();
    await expect(point).not.toHaveFocus();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
});

export const LabelsTranslate = meta.story({
  args: { labels: { point: "Punkt", roleDescription: "2D-Regler" } },
  play: async ({ canvas }) => {
    const point = canvas.getByRole("slider", { name: "Punkt 1" });
    await expect(point).toHaveAttribute("aria-roledescription", "2D-Regler");
  },
});

export const RightToLeftKeepsXLeftToRight = meta.story({
  decorators: [(Story) => <div dir="rtl">{Story()}</div>],
  play: async ({ canvas, userEvent }) => {
    // Like a colour area, a pad's x runs left to right in every writing direction, and so do its keys.
    const point = canvas.getByRole("slider", { name: "Point 1" });
    await userEvent.click(point);
    await userEvent.keyboard("{ArrowRight}");
    await expect(point).toHaveAttribute("aria-valuetext", "1, 0");
  },
});

export const ADrawingSitsUnderThePoints = meta.story({
  args: {
    label: "Curve",
    defaultValue: [
      { x: 0.25, y: 0.1 },
      { x: 0.25, y: 1 },
    ],
    xMin: 0,
    xMax: 1,
    yMin: 0,
    yMax: 1,
    step: 0.01,
    yDirection: "up",
    crosshair: undefined,
    pointIcon: undefined,
    children: (
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M 0 100 C 25 90, 25 0, 100 0" fill="none" stroke="currentColor" />
      </svg>
    ),
  },
  play: async ({ canvasElement }) => {
    const svg = canvasElement.querySelector(".cy-xy-pad svg") as SVGElement;
    const pad = padOf(canvasElement).getBoundingClientRect();
    // The drawing fills the pad and lets presses through to it.
    await expect(Math.abs(svg.getBoundingClientRect().width - (pad.width - 2))).toBeLessThan(2);
    await expect(getComputedStyle(svg.parentElement as Element).pointerEvents).toBe("none");
  },
});

export const TouchDragsWithoutScrolling = meta.story({
  tags: ["touch", "!dev"],
  play: async ({ canvas, canvasElement }) => {
    const point = canvas.getByRole("slider", { name: "Point 1" });
    // 44px hit area on touch, invisibly: the point keeps its size.
    await expect(Number.parseFloat(getComputedStyle(point, "::before").height)).toBeGreaterThanOrEqual(44);
    await expect(point.getBoundingClientRect().height).toBeLessThan(44);
    await expect(getComputedStyle(padOf(canvasElement)).touchAction).toBe("none");
    drag(padOf(canvasElement), padOf(canvasElement), [0.5, 0.5], [0.75, 0.25], { pointerType: "touch" });
    await waitFor(() => expect(point).toHaveAttribute("aria-valuetext", "25, -25"));
  },
});

export const AHitAreaOfAtLeast24px = meta.story({
  play: async ({ canvas }) => {
    const hit = getComputedStyle(canvas.getByRole("slider", { name: "Point 1" }), "::before");
    await expect(Number.parseFloat(hit.width)).toBeGreaterThanOrEqual(24);
    await expect(Number.parseFloat(hit.height)).toBeGreaterThanOrEqual(24);
  },
});

export const StableUnderHostileHost = meta.story({
  play: async ({ canvasElement }) => {
    const { clean, hostile } = computeUnderHostileHost(canvasElement, ".cy-xy-pad-point", [
      "width",
      "height",
      "border-radius",
      "box-sizing",
      "position",
    ]);
    await expect(hostile).toEqual(clean);
  },
});
