import type { DragSession } from "@arshad-shah/detent";
import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../foundations/controllable.js";
import { isRtl } from "../../foundations/dir.js";
import { useDrag } from "../../foundations/drag.js";
import {
  contain,
  type FrameBox,
  type FrameHandle,
  type FrameLimits,
  type FrameSize,
  moveBy,
  resizeBy,
} from "../../foundations/frame.js";
import { LiveRegion, useLiveMessage } from "../../foundations/LiveRegion/LiveRegion.js";
import { grip as gripIcon } from "../../icons/grip.js";
import { resizeCorner } from "../../icons/resize-corner.js";
import { type PopoverEl, usePopover } from "../../overlay/floating.js";
import { IconButton } from "../IconButton/IconButton.js";

export interface FloatingPanelTokens {
  /** Panel fill. */
  background: string;
  /** Corner radius of the floating panel (a docked panel is square). */
  radius: string;
  /** Shadow under the floating panel. */
  shadow: string;
  /** The edge a dragged panel will dock to is marked in this colour. */
  snapColor: string;
  /** Stacking order with `layer="page"` (the top layer needs none). */
  zIndex: string;
}

declare module "../../tokens/schema.js" {
  interface ComponentTokens {
    floatingPanel: FloatingPanelTokens;
  }
}

/** Where the panel is, in viewport pixels: `x` and `y` are its left and top. */
export type FloatingPanelRect = FrameBox;
/** A viewport edge the panel can dock to. */
export type FloatingPanelDock = "left" | "right" | "bottom";

export interface FloatingPanelLabels {
  /** The title bar's grip, which arrows move. Default "Move panel". */
  move: string;
  /** The corner button, which arrows resize. Default "Resize panel". */
  resize: string;
  /** Announced after a move. Default "Moved to x, y". */
  moved: (rect: FloatingPanelRect) => string;
  /** Announced after a resize. Default "Resized to width by height". */
  resized: (rect: FloatingPanelRect) => string;
  /** Announced on docking. Default "Docked to the left edge". */
  docked: (edge: FloatingPanelDock) => string;
  /** Announced on leaving a dock. Default "Floating". */
  undocked: string;
}

export interface FloatingPanelProps {
  /** The title bar's heading, and the panel's accessible name. */
  title: string;
  /** Buttons at the end of the title bar (close, collapse, a menu). A press on them never drags. */
  actions?: ReactNode;
  /** Shown while true (default). Hidden, it keeps its place for the next time. */
  open?: boolean;
  /** Controlled place and size of the floating panel, in viewport pixels. */
  rect?: FloatingPanelRect;
  /** Starting place and size, uncontrolled. Default 360 by 420, 16px from the top end corner. */
  defaultRect?: FloatingPanelRect;
  /** Every change while dragging or holding a key (a preview). Docked, the rect is the floating one, kept for later. */
  onRectChange?: (rect: FloatingPanelRect) => void;
  /** The end of one move or resize: pointer up, key up, or the window shrinking around it. Save it here. */
  onRectCommit?: (rect: FloatingPanelRect) => void;
  /** Smallest width and height. Default 240 by 160. */
  minSize?: FrameSize;
  /** Largest width and height. Default none (the viewport). */
  maxSize?: FrameSize;
  /** Show the resize edges and the corner button. Default true. */
  resizable?: boolean;
  /**
   * Floating, the panel is as tall as its content and the rect's height is the most it grows to (the body scrolls
   * past it); resizing sets that limit. Docked, it fills its edge as usual. Default false: the rect is the height.
   */
  fitContent?: boolean;
  /** Edges a dragged panel snaps to when it comes within 24px of them. Default none. */
  dockEdges?: readonly FloatingPanelDock[];
  /** Controlled dock: an edge, or `null` to float. */
  dock?: FloatingPanelDock | null;
  /** Starting dock, uncontrolled. Default `null`. */
  defaultDock?: FloatingPanelDock | null;
  /** Each dock and undock, by drag or key: the edge, or `null` once it floats again. */
  onDockChange?: (dock: FloatingPanelDock | null) => void;
  /**
   * `top` (default): the browser's top layer, above every z-index and outside any transformed ancestor, so it works
   * on pages that are not yours. `page`: a fixed element in the page's own stacking, ordered by
   * `--cy-floating-panel-z-index`.
   */
  layer?: "top" | "page";
  /** Pixels an arrow moves or resizes by; Shift by `largeStep`. Defaults 10 and 50. */
  step?: number;
  /** Pixels an arrow moves or resizes by with Shift held. Default 50. */
  largeStep?: number;
  /** Replace the built-in English text. */
  labels?: Partial<FloatingPanelLabels>;
  /** Added to the panel, for layout. */
  className?: string;
  /** Layout only. Restyle through --cy-floating-panel-* tokens. */
  style?: CSSProperties;
  /** The panel's content, in a body that scrolls when it is taller than the panel. */
  children?: ReactNode;
}

const DEFAULT_LABELS: FloatingPanelLabels = {
  move: "Move panel",
  resize: "Resize panel",
  moved: (r) => `Moved to ${Math.round(r.x)}, ${Math.round(r.y)}`,
  resized: (r) => `Resized to ${Math.round(r.width)} by ${Math.round(r.height)}`,
  docked: (edge) => `Docked to the ${edge} edge`,
  undocked: "Floating",
};
const MIN: FrameSize = { width: 240, height: 160 };
/** How near an edge, in pixels, a dragging pointer docks the panel. */
const SNAP = 24;
const HANDLES: FrameHandle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
/** The one side a docked panel resizes from: the edge that faces the page. */
const INNER: Record<FloatingPanelDock, FrameHandle> = { left: "e", right: "w", bottom: "n" };

const viewportSize = (): FrameSize =>
  typeof document === "undefined"
    ? { width: 1024, height: 768 }
    : { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight };

/** The box a docked panel fills: the full height of a side, or the full width of the bottom. */
function dockedBox(dock: FloatingPanelDock, rect: FrameBox, view: FrameSize): FrameBox {
  const width = Math.min(rect.width, view.width);
  const height = Math.min(rect.height, view.height);
  if (dock === "left") return { x: 0, y: 0, width, height: view.height };
  if (dock === "right") return { x: view.width - width, y: 0, width, height: view.height };
  return { x: 0, y: view.height - height, width: view.width, height };
}

/**
 * The floating rect after its docked box was resized: a side dock changes only the width it keeps, the bottom dock
 * only the height. The other side is the viewport's, not the panel's.
 */
const dockedSize = (dock: FloatingPanelDock, rect: FrameBox, grown: FrameBox): FrameBox =>
  dock === "bottom" ? { ...rect, height: grown.height } : { ...rect, width: grown.width };

/** The dockable edge a pointer at `point` is within SNAP pixels of, if any. */
function snapAt(point: { x: number; y: number }, edges: readonly FloatingPanelDock[], view: FrameSize) {
  if (edges.includes("left") && point.x <= SNAP) return "left";
  if (edges.includes("right") && point.x >= view.width - SNAP) return "right";
  if (edges.includes("bottom") && point.y >= view.height - SNAP) return "bottom";
  return null;
}

interface Live {
  /** The floating rect being previewed (also the size a docked panel keeps). */
  rect: FrameBox;
  /** Where the gesture began, for Escape. */
  start: FrameBox;
  /** The edge the panel will dock to if the drag ends here. */
  snap: FloatingPanelDock | null;
  kind: "move" | "resize";
  /** A move that began docked: the first step off the dock floats the panel. */
  leave?: boolean;
}

/**
 * A floating, non-modal window over a page: drag it by its title bar (mouse, pen or touch, through detent), resize it
 * from its edges, dock it to a side, or do all of that from the keyboard (arrows on the grip move it, arrows on the
 * corner button resize it). It never traps focus and writes nothing to the page; in the top layer it floats above
 * pages that are not yours and works from an extension's shadow root. Place and dock are yours to keep.
 */
export function FloatingPanel({
  title,
  actions,
  open = true,
  rect,
  defaultRect,
  onRectChange,
  onRectCommit,
  minSize = MIN,
  maxSize,
  resizable = true,
  fitContent = false,
  dockEdges = [],
  dock,
  defaultDock = null,
  onDockChange,
  layer = "top",
  step = 10,
  largeStep = 50,
  labels,
  className,
  style,
  children,
}: FloatingPanelProps) {
  const text = { ...DEFAULT_LABELS, ...labels };
  const panel = useRef<PopoverEl>(null);
  const bar = useRef<HTMLDivElement>(null);
  const grip = useRef<HTMLButtonElement>(null);
  const titleId = `${useId()}-title`;
  const [view, setView] = useState(viewportSize);
  const [stored, store] = useControllableState<FrameBox>(rect, () =>
    contain(defaultRect ?? { x: viewportSize().width - 376, y: 16, width: 360, height: 420 }, {
      minSize,
      bounds: viewportSize(),
    }),
  );
  const [docked, setDocked] = useControllableState(dock, defaultDock, onDockChange);
  const [live, setLiveState] = useState<Live | null>(null);
  const liveRef = useRef<Live | null>(null);
  const setLive = (next: Live | null) => {
    liveRef.current = next;
    setLiveState(next);
  };
  const [message, say] = useLiveMessage();
  // Handlers bound once by useDrag read the latest values through this ref.
  const latest = useRef({ stored, docked, view, dockEdges });
  latest.current = { stored, docked, view, dockEdges };
  const limits = (): FrameLimits => ({ minSize, maxSize, bounds: latest.current.view });

  usePopover(panel, layer === "top" && open);

  // The window shrinking (or a rotated phone) can leave the panel outside it: bring it back in and say so.
  useEffect(() => {
    const onResize = () => {
      const next = viewportSize();
      setView(next);
      const current = latest.current.stored;
      const kept = contain(
        {
          ...current,
          width: Math.min(current.width, next.width),
          height: Math.min(current.height, next.height),
        },
        { minSize: 0, bounds: next },
      );
      if (
        kept.x !== current.x ||
        kept.y !== current.y ||
        kept.width !== current.width ||
        kept.height !== current.height
      ) {
        store(kept);
        onRectCommit?.(kept);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  });

  const preview = (next: Live) => {
    setLive(next);
    onRectChange?.(next.rect);
  };
  const commit = (announce: boolean) => {
    const current = liveRef.current;
    if (!current) return;
    setLive(null);
    if (current.snap) {
      store(current.rect);
      if (latest.current.docked !== current.snap) {
        setDocked(current.snap);
        say(text.docked(current.snap));
      }
      return;
    }
    store(current.rect);
    onRectCommit?.(current.rect);
    if (announce) say(current.kind === "move" ? text.moved(current.rect) : text.resized(current.rect));
  };
  const cancel = () => {
    const current = liveRef.current;
    if (!current) return;
    setLive(null);
    onRectChange?.(current.start);
  };
  const undock = () => {
    setDocked(null);
    say(text.undocked);
  };

  // Moving by the title bar. From a dock, the panel comes off under the pointer, keeping its floating size.
  useDrag(bar, {
    distance: 3,
    onStart: ({ path }) => {
      // The whole header drags, as a window's title bar does; a control in it (an action) stays a control. The grip
      // is the one button that drags.
      const control = path.find(
        (t) =>
          t instanceof Element &&
          t !== grip.current &&
          t.matches("button, a, input, select, textarea, [contenteditable]"),
      );
      if (control && bar.current?.contains(control as Node)) return false;
      const from = latest.current.stored;
      setLive({ rect: from, start: from, snap: null, kind: "move", leave: Boolean(latest.current.docked) });
    },
    onMove: ({ origin, point, delta }) => {
      let current = liveRef.current as Live;
      const { view: v, dockEdges: edges } = latest.current;
      if (current.leave) {
        // Off the dock: centred under the pointer along the title bar, as a window leaves a tiled edge.
        undock();
        const start = { ...current.start, x: origin.x - current.start.width / 2, y: origin.y - 16 };
        current = { ...current, start, leave: false };
      }
      const moved = moveBy(current.start, delta.x, delta.y, limits());
      preview({ ...current, rect: moved, snap: snapAt(point, edges, v) });
    },
    onEnd: (_, cancelled) => (cancelled ? cancel() : commit(true)),
  });

  // Resizing from an edge or corner (floating), or from the inner edge (docked).
  const onHandleStart = () => {
    const from = latest.current.stored;
    setLive({ rect: from, start: from, snap: null, kind: "resize" });
  };
  const onHandleMove = (handle: FrameHandle, { delta }: DragSession) => {
    const current = liveRef.current as Live;
    const { docked: d, view: v } = latest.current;
    if (d) {
      const box = dockedBox(d, current.start, v);
      const grown = resizeBy(box, handle, delta.x, delta.y, 0, false, limits());
      preview({ ...current, rect: dockedSize(d, current.start, grown) });
      return;
    }
    preview({ ...current, rect: resizeBy(current.start, handle, delta.x, delta.y, 0, false, limits()) });
  };
  const onHandleEnd = (_: DragSession, cancelled: boolean) => (cancelled ? cancel() : commit(true));

  // Keys: arrows on the grip move (pushing against a dockable edge docks; away from the dock floats), arrows on the
  // corner button resize. A held key previews; letting go commits and announces once.
  const onMoveKey = (event: KeyboardEvent<HTMLElement>) => {
    const dir = ARROWS[event.key];
    if (!dir) return;
    event.preventDefault();
    const by = event.shiftKey ? largeStep : step;
    const d = latest.current.docked;
    if (d) {
      const away =
        (d === "left" && dir[0] > 0) || (d === "right" && dir[0] < 0) || (d === "bottom" && dir[1] < 0);
      if (away) undock();
      return;
    }
    const current = liveRef.current ?? { rect: stored, start: stored, snap: null, kind: "move" as const };
    const moved = moveBy(current.rect, dir[0] * by, dir[1] * by, limits());
    const stuck = moved.x === current.rect.x && moved.y === current.rect.y;
    const pushed: FloatingPanelDock | null =
      dir[0] < 0 ? "left" : dir[0] > 0 ? "right" : dir[1] > 0 ? "bottom" : null;
    const snap = stuck && pushed && dockEdges.includes(pushed) ? pushed : null;
    preview({ ...current, kind: "move", rect: moved, snap });
  };
  const onResizeKey = (event: KeyboardEvent<HTMLElement>) => {
    const dir = ARROWS[event.key];
    if (!dir) return;
    event.preventDefault();
    const by = event.shiftKey ? largeStep : step;
    const current = liveRef.current ?? { rect: stored, start: stored, snap: null, kind: "resize" as const };
    const d = latest.current.docked;
    if (d) {
      // Docked: the inner edge follows the arrows along its own axis.
      const box = dockedBox(d, current.rect, view);
      const handle = INNER[d];
      const dx = handle === "n" ? 0 : dir[0] * by;
      const dy = handle === "n" ? dir[1] * by : 0;
      const grown = resizeBy(box, handle, dx, dy, 0, false, limits());
      preview({
        ...current,
        kind: "resize",
        rect: dockedSize(d, current.rect, grown),
      });
      return;
    }
    // The corner button sits at the bottom end corner: arrows move that corner (left one in right-to-left).
    const handle: FrameHandle = isRtl(panel.current as HTMLElement) ? "sw" : "se";
    preview({
      ...current,
      kind: "resize",
      rect: resizeBy(current.rect, handle, dir[0] * by, dir[1] * by, 0, false, limits()),
    });
  };
  const onKeyUp = (event: KeyboardEvent<HTMLElement>) => {
    if (ARROWS[event.key]) commit(true);
  };
  const onEscape = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || !liveRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    cancel();
  };

  const floating = live?.rect ?? stored;
  const shownDock = docked;
  const box = shownDock ? dockedBox(shownDock, floating, view) : floating;
  if (layer === "page" && !open) return null;
  return (
    <div
      ref={panel}
      role="dialog"
      aria-labelledby={titleId}
      className={className ? `cy-floating-panel ${className}` : "cy-floating-panel"}
      data-layer={layer}
      data-dock={shownDock ?? undefined}
      data-fit={fitContent ? "" : undefined}
      data-snap={live?.snap ?? undefined}
      data-moving={live ? "" : undefined}
      {...(layer === "top" ? { popover: "manual" } : {})}
      style={
        {
          "--_x": `${box.x}px`,
          "--_y": `${box.y}px`,
          "--_w": `${box.width}px`,
          "--_h": `${box.height}px`,
          ...style,
        } as CSSProperties
      }
      onKeyDown={onEscape}
    >
      <div ref={bar} className="cy-floating-panel-bar cy-reset">
        <IconButton
          ref={grip}
          icon={gripIcon}
          label={text.move}
          variant="ghost"
          size="sm"
          onKeyDown={onMoveKey}
          onKeyUp={onKeyUp}
        />
        <h2 id={titleId} className="cy-floating-panel-title cy-reset">
          {title}
        </h2>
        {actions != null && <div className="cy-floating-panel-actions cy-reset">{actions}</div>}
      </div>
      <div className="cy-floating-panel-body cy-reset">{children}</div>
      {resizable &&
        (shownDock ? [INNER[shownDock]] : HANDLES).map((name) => (
          <Edge key={name} name={name} onStart={onHandleStart} onMove={onHandleMove} onEnd={onHandleEnd} />
        ))}
      {resizable && (
        <IconButton
          icon={resizeCorner}
          flipRtl
          label={text.resize}
          variant="ghost"
          size="sm"
          wrapperClassName="cy-floating-panel-resize"
          onKeyDown={onResizeKey}
          onKeyUp={onKeyUp}
        />
      )}
      <LiveRegion {...message} className="cy-reset" />
    </div>
  );
}

/** One resize edge or corner: an invisible strip along the panel's border, dragged through `useDrag`. */
function Edge({
  name,
  onStart,
  onMove,
  onEnd,
}: {
  name: FrameHandle;
  onStart: () => void;
  onMove: (name: FrameHandle, session: DragSession) => void;
  onEnd: (session: DragSession, cancelled: boolean) => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useDrag(ref, { onStart, onMove: (session) => onMove(name, session), onEnd });
  return <span ref={ref} data-edge={name} className="cy-floating-panel-edge cy-reset" aria-hidden="true" />;
}
