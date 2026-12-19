import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { expect, fn, waitFor } from "storybook/test";
import preview from "../../../.storybook/preview";
import type { FrameBox } from "../../foundations/frame.js";
import { close as closeIcon } from "../../icons/close.js";
import { createStyleSheet } from "../../styles/inline.js";
import { drag } from "../../test/drag.js";
import { computeUnderHostileHost } from "../../test/hostile.js";
import { Button } from "../Button/Button.js";
import { IconButton } from "../IconButton/IconButton.js";
import { FloatingPanel, type FloatingPanelDock, type FloatingPanelProps } from "./FloatingPanel.js";

/** The Close action's handler: a press on it must reach it, never start a drag. */
const closed = fn();
const START: FrameBox = { x: 20, y: 20, width: 280, height: 220 };

/** A product's wiring: the panel's place and dock kept in state and printed, so a test reads what the product saw. */
function Workbench({ start = START, ...props }: Partial<FloatingPanelProps> & { start?: FrameBox }) {
  const [rect, setRect] = useState(start);
  const [dock, setDock] = useState<FloatingPanelDock | null>(props.defaultDock ?? null);
  return (
    <>
      <Button>On the page</Button>
      <output data-testid="state">{JSON.stringify({ ...rect, dock })}</output>
      <FloatingPanel
        title="Inspector"
        actions={<IconButton icon={closeIcon} label="Close" variant="ghost" size="sm" onClick={closed} />}
        {...props}
        rect={rect}
        onRectChange={(next) => {
          setRect(next);
          props.onRectChange?.(next);
        }}
        dock={dock}
        onDockChange={(next) => {
          setDock(next);
          props.onDockChange?.(next);
        }}
      >
        <Button>In the panel</Button>
      </FloatingPanel>
    </>
  );
}

const meta = preview.meta({
  title: "Components/Overlays/FloatingPanel",
  component: FloatingPanel,
  args: { title: "Inspector", onRectCommit: fn(), onDockChange: fn() },
  render: (args) => <Workbench {...args} />,
});

const panel = (el: HTMLElement = document.body) => el.querySelector(".cy-floating-panel") as HTMLElement;
const bar = (el?: HTMLElement) => panel(el).querySelector(".cy-floating-panel-bar") as HTMLElement;
const edge = (name: string, el?: HTMLElement) =>
  panel(el).querySelector(`[data-edge="${name}"]`) as HTMLElement;
const state = (el: HTMLElement) =>
  JSON.parse((el.querySelector('[data-testid="state"]') as HTMLElement).textContent as string) as FrameBox & {
    dock: FloatingPanelDock | null;
  };
const announced = (el?: HTMLElement) => panel(el).querySelector('[role="status"]')?.textContent ?? "";
/** A press on the title bar beside the title, clear of the grip and the actions. */
const onBar = (el?: HTMLElement) => {
  const r = (panel(el).querySelector(".cy-floating-panel-title") as HTMLElement).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

export const ANonModalWindow = meta.story({
  tags: ["visual"],
  play: async ({ canvas, canvasElement, userEvent }) => {
    const dialog = canvas.getByRole("dialog", { name: "Inspector" });
    // In the top layer, where it is placed, at its size; nothing about it is modal.
    await expect(dialog.matches(":popover-open")).toBe(true);
    await expect(dialog).not.toHaveAttribute("aria-modal");
    const r = dialog.getBoundingClientRect();
    await expect([r.left, r.top, r.width, r.height]).toEqual([20, 20, 280, 220]);
    // Opening it took no focus, and the page stays usable while it is open.
    await expect(dialog.contains(canvasElement.ownerDocument.activeElement)).toBe(false);
    await userEvent.click(canvas.getByRole("button", { name: "On the page" }));
    await expect(canvas.getByRole("button", { name: "On the page" })).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Move panel" })).toHaveFocus();
  },
});

export const DragTheTitleBarToMove = meta.story({
  play: async ({ args, canvasElement }) => {
    await drag(bar(), 40, 30, "mouse", 0, true, onBar());
    await waitFor(() =>
      expect(state(canvasElement)).toMatchObject({ x: 60, y: 50, width: 280, height: 220 }),
    );
    await expect(args.onRectCommit).toHaveBeenCalledTimes(1);
    await expect(args.onRectCommit).toHaveBeenLastCalledWith({ x: 60, y: 50, width: 280, height: 220 });
    await waitFor(() => expect(announced()).toBe("Moved to 60, 50"));
    // The last step may still be sliding into place once the pointer is up.
    await waitFor(() => expect(panel().getBoundingClientRect().left).toBe(60));
  },
});

export const TheWholeHeaderDrags = meta.story({
  play: async ({ canvasElement }) => {
    // Its empty end, beside the actions: any part of the header that is not a control.
    const actions = (
      panel().querySelector(".cy-floating-panel-actions") as HTMLElement
    ).getBoundingClientRect();
    await drag(bar(), 30, 40, "mouse", 0, true, { x: actions.left - 4, y: actions.top + actions.height / 2 });
    await waitFor(() => expect(state(canvasElement)).toMatchObject({ x: 50, y: 60 }));
  },
});

export const ThePenAndTheGripDragToo = meta.story({
  play: async ({ canvas, canvasElement }) => {
    await drag(canvas.getByRole("button", { name: "Move panel" }), 30, 0, "pen");
    await waitFor(() => expect(state(canvasElement).x).toBe(50));
  },
});

export const ActionsNeverDrag = meta.story({
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    closed.mockClear();
    const close = canvas.getByRole("button", { name: "Close" });
    await drag(close, 60, 40);
    await expect(state(canvasElement)).toMatchObject({ x: 20, y: 20 });
    await expect(args.onRectCommit).not.toHaveBeenCalled();
    // A click on an action is still a click.
    await userEvent.click(close);
    await expect(closed).toHaveBeenCalledTimes(1);
  },
});

export const EscapeCancelsADrag = meta.story({
  play: async ({ args, canvasElement, userEvent }) => {
    await drag(bar(), 80, 60, "mouse", 0, false, onBar());
    await waitFor(() => expect(state(canvasElement).x).toBe(100));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(state(canvasElement)).toMatchObject({ x: 20, y: 20 }));
    await expect(args.onRectCommit).not.toHaveBeenCalled();
    // The pointer let go after a cancel moves nothing.
    bar().dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 7 }));
    await expect(state(canvasElement)).toMatchObject({ x: 20, y: 20 });
  },
});

export const ResizeFromAnyEdgeOrCorner = meta.story({
  play: async ({ canvasElement }) => {
    await drag(edge("se"), 30, 20);
    await waitFor(() =>
      expect(state(canvasElement)).toMatchObject({ x: 20, y: 20, width: 310, height: 240 }),
    );
    // The west edge moves the left side; the right side stays.
    await drag(edge("w"), 40, 0);
    await waitFor(() => expect(state(canvasElement)).toMatchObject({ x: 60, width: 270 }));
    await waitFor(() => expect(announced()).toBe("Resized to 270 by 240"));
  },
});

export const KeptInsideTheViewportAndAboveItsMinimum = meta.story({
  args: { minSize: { width: 200, height: 150 } },
  play: async ({ canvasElement }) => {
    await drag(bar(), -500, -500, "mouse", 0, true, onBar());
    await waitFor(() => expect(state(canvasElement)).toMatchObject({ x: 0, y: 0 }));
    await drag(edge("se"), -400, -400);
    await waitFor(() => expect(state(canvasElement)).toMatchObject({ width: 200, height: 150 }));
    const view = canvasElement.ownerDocument.documentElement;
    await drag(bar(), 5000, 5000, "mouse", 0, true, onBar());
    await waitFor(() =>
      expect(state(canvasElement)).toMatchObject({ x: view.clientWidth - 200, y: view.clientHeight - 150 }),
    );
  },
});

export const KeysMoveAndResize = meta.story({
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    canvas.getByRole("button", { name: "Move panel" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(state(canvasElement)).toMatchObject({ x: 30, y: 20 });
    await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}");
    await expect(state(canvasElement)).toMatchObject({ x: 30, y: 70 });
    // Each key let go commits and is announced.
    await expect(args.onRectCommit).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(announced()).toBe("Moved to 30, 70"));
    canvas.getByRole("button", { name: "Resize panel" }).focus();
    await userEvent.keyboard("{ArrowRight}{ArrowUp}");
    await expect(state(canvasElement)).toMatchObject({ x: 30, y: 70, width: 290, height: 210 });
    await waitFor(() => expect(announced()).toBe("Resized to 290 by 210"));
  },
});

export const HeldKeyCancelledWithEscape = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    canvas.getByRole("button", { name: "Move panel" }).focus();
    // Held: no key up yet, so the move is a preview Escape can take back.
    await userEvent.keyboard("{ArrowRight>3}");
    await expect(state(canvasElement).x).toBe(50);
    await userEvent.keyboard("{Escape}");
    await expect(state(canvasElement).x).toBe(20);
    await userEvent.keyboard("{/ArrowRight}");
  },
});

export const DockByDraggingToAnEdge = meta.story({
  args: { dockEdges: ["left", "right", "bottom"] },
  play: async ({ args, canvasElement }) => {
    const view = canvasElement.ownerDocument.documentElement;
    // Near the left edge the panel shows where it will go, and docks there on release.
    const from = onBar();
    await drag(bar(), 8 - from.x, 0, "mouse", 0, false, from);
    await waitFor(() => expect(panel()).toHaveAttribute("data-snap", "left"));
    bar().dispatchEvent(
      new PointerEvent("pointerup", {
        bubbles: true,
        pointerId: 7,
        pointerType: "mouse",
        clientX: 8,
        clientY: from.y,
      }),
    );
    await waitFor(() => expect(args.onDockChange).toHaveBeenLastCalledWith("left"));
    await expect(panel()).toHaveAttribute("data-dock", "left");
    await waitFor(() => expect(panel().getBoundingClientRect().height).toBe(view.clientHeight));
    await expect(panel().getBoundingClientRect().left).toBe(0);
    await waitFor(() => expect(announced()).toBe("Docked to the left edge"));
    // Docked, only the inner edge resizes.
    await expect(panel().querySelectorAll("[data-edge]")).toHaveLength(1);
    await drag(edge("e"), 40, 0);
    await waitFor(() => expect(state(canvasElement).width).toBe(320));
    // Dragging the bar away floats it again, at its floating size.
    await drag(bar(), 200, 0, "mouse", 0, true, onBar());
    await waitFor(() => expect(args.onDockChange).toHaveBeenLastCalledWith(null));
    await expect(panel()).not.toHaveAttribute("data-dock");
    await waitFor(() => expect(panel().getBoundingClientRect().height).toBe(220));
  },
});

export const DockAndUndockFromTheKeyboard = meta.story({
  args: { dockEdges: ["left"] },
  play: async ({ args, canvas, userEvent }) => {
    canvas.getByRole("button", { name: "Move panel" }).focus();
    // Two steps reach the edge; one more push against it docks.
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    await expect(args.onDockChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(args.onDockChange).toHaveBeenLastCalledWith("left");
    await waitFor(() => expect(announced()).toBe("Docked to the left edge"));
    // An edge that is not dockable never docks.
    await userEvent.keyboard("{ArrowRight}");
    await expect(args.onDockChange).toHaveBeenLastCalledWith(null);
    await waitFor(() => expect(announced()).toBe("Floating"));
    await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}");
    await expect(args.onDockChange).toHaveBeenCalledTimes(2);
  },
});

export const DockedKeysResizeOnlyTheInnerEdge = meta.story({
  args: { dockEdges: ["right", "bottom"], defaultDock: "right" },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const view = canvasElement.ownerDocument.documentElement;
    // Docked right, the panel hugs the right edge at full height.
    await waitFor(() => expect(panel().getBoundingClientRect().right).toBe(view.clientWidth));
    await expect(panel().getBoundingClientRect().height).toBe(view.clientHeight);
    // Its inner edge is the left one: left arrow widens it, up and down change nothing.
    canvas.getByRole("button", { name: "Resize panel" }).focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(state(canvasElement)).toMatchObject({ width: 290, height: 220, dock: "right" });
    await userEvent.keyboard("{ArrowUp}");
    await expect(state(canvasElement)).toMatchObject({ width: 290, height: 220 });
    await waitFor(() => expect(panel().getBoundingClientRect().width).toBe(290));
  },
});

export const DockedToTheBottomKeysChangeItsHeight = meta.story({
  args: { dockEdges: ["bottom"], defaultDock: "bottom" },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const view = canvasElement.ownerDocument.documentElement;
    await waitFor(() => expect(panel().getBoundingClientRect().bottom).toBe(view.clientHeight));
    await expect(panel().getBoundingClientRect().width).toBe(view.clientWidth);
    // Its inner edge is the top one: up arrow makes it taller, left and right change nothing.
    canvas.getByRole("button", { name: "Resize panel" }).focus();
    await userEvent.keyboard("{ArrowUp}{ArrowLeft}");
    await expect(state(canvasElement)).toMatchObject({ width: 280, height: 230, dock: "bottom" });
  },
});

function Growing(props: Partial<FloatingPanelProps>) {
  const [rows, setRows] = useState(1);
  return (
    <FloatingPanel title="Inspector" defaultRect={START} {...props}>
      <Button onClick={() => setRows((n) => n + 12)}>More</Button>
      {Array.from({ length: rows }, (_, i) => (
        <p key={i} style={{ margin: 0, blockSize: 20 }}>
          Row {i + 1}
        </p>
      ))}
    </FloatingPanel>
  );
}

export const FitsItsContentUpToItsHeight = meta.story({
  args: { fitContent: true },
  render: (args) => <Growing {...args} />,
  play: async ({ canvas, userEvent }) => {
    // Short content: the panel is as tall as what it holds, not the 220 its rect says.
    const short = panel().getBoundingClientRect().height;
    await expect(short).toBeLessThan(START.height - 40);
    // Long content: it grows to the rect's height and no further; the body scrolls.
    await userEvent.click(canvas.getByRole("button", { name: "More" }));
    await waitFor(() => expect(Math.round(panel().getBoundingClientRect().height)).toBe(START.height));
    const body = panel().querySelector(".cy-floating-panel-body") as HTMLElement;
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
  },
});

/** A product's layout inside a fitted panel: a middle that scrolls and a footer that stays. */
function WithFooter() {
  const [rows, setRows] = useState(1);
  return (
    <FloatingPanel title="Inspector" defaultRect={START} fitContent>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minBlockSize: 0 }}>
        <section
          data-testid="middle"
          aria-label="Rows"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard
          tabIndex={0}
          style={{ flex: 1, minBlockSize: 0, overflow: "auto" }}
        >
          {Array.from({ length: rows }, (_, i) => (
            <p key={i} style={{ margin: 0, blockSize: 20 }}>
              Row {i + 1}
            </p>
          ))}
        </section>
        <Button onClick={() => setRows((n) => n + 12)}>More</Button>
      </div>
    </FloatingPanel>
  );
}

export const AFittedPanelKeepsItsFooter = meta.story({
  render: () => <WithFooter />,
  play: async ({ canvas, userEvent }) => {
    const more = canvas.getByRole("button", { name: "More" });
    await userEvent.click(more);
    await waitFor(() => expect(Math.round(panel().getBoundingClientRect().height)).toBe(START.height));
    // The content's own middle scrolls; its footer is still inside the panel, not scrolled out of it.
    const middle = canvas.getByTestId("middle");
    await expect(middle.scrollHeight).toBeGreaterThan(middle.clientHeight);
    await expect(more.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      panel().getBoundingClientRect().bottom,
    );
  },
});

export const WithoutFitContentTheRectIsTheHeight = meta.story({
  render: () => <Growing />,
  play: async () => {
    await expect(Math.round(panel().getBoundingClientRect().height)).toBe(START.height);
  },
});

export const UncontrolledKeepsItsOwnPlace = meta.story({
  render: () => (
    <FloatingPanel title="Layers" defaultRect={{ x: 40, y: 30, width: 260, height: 180 }}>
      <Button>In the panel</Button>
    </FloatingPanel>
  ),
  play: async () => {
    await drag(bar(), 20, 10, "mouse", 0, true, onBar());
    await waitFor(() => expect(panel().getBoundingClientRect().left).toBe(60));
    await expect(panel().getBoundingClientRect().top).toBe(40);
  },
});

export const BackInsideWhenTheWindowShrinks = meta.story({
  render: (args) => <Workbench {...args} start={{ x: 5000, y: 5000, width: 280, height: 220 }} />,
  play: async ({ args, canvasElement }) => {
    const view = canvasElement.ownerDocument.documentElement;
    window.dispatchEvent(new Event("resize"));
    await waitFor(() =>
      expect(args.onRectCommit).toHaveBeenLastCalledWith({
        x: view.clientWidth - 280,
        y: view.clientHeight - 220,
        width: 280,
        height: 220,
      }),
    );
  },
});

export const HiddenAndPageLayer = meta.story({
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button onClick={() => setOpen((o) => !o)}>Toggle</Button>
        <FloatingPanel title="Top" open={open} defaultRect={START}>
          Top layer
        </FloatingPanel>
        <FloatingPanel title="Page" layer="page" open={open} defaultRect={{ ...START, x: 320 }}>
          Page layer
        </FloatingPanel>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const top = canvas.getByRole("dialog", { name: "Top" });
    const page = canvas.getByRole("dialog", { name: "Page" });
    await expect(top.matches(":popover-open")).toBe(true);
    await expect(page).not.toHaveAttribute("popover");
    await expect(getComputedStyle(page).position).toBe("fixed");
    await userEvent.click(canvas.getByRole("button", { name: "Toggle" }));
    await expect(top.matches(":popover-open")).toBe(false);
    await expect(canvas.queryByRole("dialog", { name: "Page" })).toBeNull();
  },
});

export const RightToLeft = meta.story({
  render: (args) => (
    <div dir="rtl">
      <Workbench {...args} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    // The resize button sits in the bottom-left corner, and Left grows the panel from that side.
    const resize = canvas.getByRole("button", { name: "Resize panel" });
    await expect(resize.getBoundingClientRect().left - panel().getBoundingClientRect().left).toBeLessThan(40);
    resize.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(state(canvasElement)).toMatchObject({ x: 10, width: 290 });
  },
});

export const LabelsOverride = meta.story({
  args: {
    labels: { move: "Déplacer", resize: "Redimensionner", moved: (r) => `Déplacé à ${r.x}, ${r.y}` },
  },
  play: async ({ canvas, userEvent }) => {
    const grip = canvas.getByRole("button", { name: "Déplacer" });
    await expect(canvas.getByRole("button", { name: "Redimensionner" })).toBeVisible();
    grip.focus();
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(announced()).toBe("Déplacé à 20, 30"));
  },
});

export const TouchDragsAndHitAreas = meta.story({
  tags: ["touch", "!dev"],
  play: async ({ canvasElement }) => {
    for (const name of ["n", "e", "se"]) {
      const r = edge(name).getBoundingClientRect();
      await expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44);
    }
    await drag(bar(), 30, 20, "touch", 0, true, onBar());
    await waitFor(() => expect(state(canvasElement)).toMatchObject({ x: 50, y: 40 }));
  },
});

/** The panel as an extension renders it: inside a shadow root, styles adopted there. */
function ShadowPanel() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el || el.shadowRoot) return;
    const root = el.attachShadow({ mode: "open" });
    root.adoptedStyleSheets = [createStyleSheet()];
    const mount = document.createElement("div");
    root.append(mount);
    createRoot(mount).render(
      <FloatingPanel title="Shadow" defaultRect={START} dockEdges={["left"]}>
        <Button>In the shadow</Button>
      </FloatingPanel>,
    );
  }, []);
  return <div data-testid="host" ref={host} />;
}

export const WorksInsideAShadowRoot = meta.story({
  render: () => <ShadowPanel />,
  play: async ({ canvas }) => {
    const host = await canvas.findByTestId("host");
    await waitFor(() => expect(host.shadowRoot?.querySelector(".cy-floating-panel")).toBeTruthy());
    const root = host.shadowRoot as unknown as HTMLElement;
    await expect(panel(root).matches(":popover-open")).toBe(true);
    await drag(bar(root), 25, 15, "mouse", 0, true, onBar(root));
    await waitFor(() => expect(panel(root).getBoundingClientRect().left).toBe(45));
    await expect(panel(root).getBoundingClientRect().top).toBe(35);
  },
});

export const StableUnderHostileHost = meta.story({
  play: async ({ canvasElement }) => {
    const props = ["position", "width", "height", "box-sizing", "border-top-width", "padding-top", "display"];
    for (const selector of [".cy-floating-panel", ".cy-floating-panel-bar", ".cy-floating-panel-title"]) {
      const { clean, hostile } = computeUnderHostileHost(canvasElement.ownerDocument, selector, props);
      await expect({ selector, ...hostile }).toEqual({ selector, ...clean });
    }
  },
});
