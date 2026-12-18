import type { DragSession } from "@arshad-shah/detent";
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useDrag } from "../../foundations/drag.js";
import {
  angleFrom,
  contain,
  type FrameBox,
  type FrameHandle,
  type FrameLimits,
  moveBy,
  resizeBy,
  resizeByKey,
} from "../../foundations/frame.js";
import { clamp } from "../../foundations/math.js";
import { useMediaQuery } from "../../foundations/media-query.js";

export interface SelectionFrameTokens {
  /** Outline and handle colour. */
  color: string;
  /** Visible size of a handle. */
  handleSize: string;
}

declare module "../../tokens/schema.js" {
  interface ComponentTokens {
    selectionFrame: SelectionFrameTokens;
  }
}

export interface SelectionFrameLabels {
  /** How screen readers call the frame. Default: "selection". */
  roleDescription: string;
  /** With `draw` and no box: how screen readers call the empty area. Default: "drawing area". */
  drawArea: string;
}

export interface SelectionFrameProps {
  /** Accessible name, e.g. "Text box: Hello". Describe the keys nearby with `aria-describedby`. */
  label: string;
  /** Where the object is, in your units (page points, canvas pixels). `null` before one is drawn (with `draw`). */
  box: FrameBox | null;
  /**
   * Draw a new box by dragging anywhere on the layer (a region select, a crop, a grid area). A press on the frame
   * still moves it. With no box yet, the layer is focusable and Enter places one in the middle for the keyboard.
   */
  draw?: boolean;
  /** Degrees, clockwise. */
  rotate?: number;
  /** CSS pixels per unit (the zoom). Default 1. */
  scale?: number;
  /** Show the eight resize handles; Alt+arrows resize too. */
  resizable?: boolean;
  /**
   * On screen, in CSS pixels: an object narrower or shorter than this keeps its body free of handles. The handles
   * across that side are hidden and the others move just outside it, so a small object (a tick, a line of
   * highlight) can still be dragged by its body and resized by the handles left. Default: twice the hit area (48px,
   * 88px on touch screens).
   */
  compactBelow?: number | undefined;
  /** Show the rotate handle; the [ and ] keys turn it by 15 degrees. */
  rotatable?: boolean;
  /** Keep the width-to-height ratio while resizing (Shift does it for one drag). */
  keepAspect?: boolean;
  /** Smallest width and height, in units. Default 1. */
  minSize?: number;
  /** Keep the object inside this area (units). */
  bounds?: { width: number; height: number } | undefined;
  /** Arrow keys move (and Alt+arrows resize) by this many units; Shift by `largeStep`. Defaults 1 and 10. */
  step?: number;
  /** Units the arrow keys move (and Alt+arrows resize) by with Shift held. Default 10. */
  largeStep?: number;
  /** Adjust every proposed box, e.g. snap to a grid or to other objects. */
  snap?: ((box: FrameBox) => FrameBox) | undefined;
  /** Every change while dragging or holding a key (a preview). */
  onChange?: ((box: FrameBox, rotate: number) => void) | undefined;
  /** The end of one change: pointer up, key up or Enter. One undo step. */
  onCommit: (box: FrameBox, rotate: number) => void;
  /** Ids of text that describes the frame, such as its keys. */
  "aria-describedby"?: string | undefined;
  /** Replace the built-in English text: how screen readers call the frame and the drawing area. */
  labels?: Partial<SelectionFrameLabels>;
  /** Added to the frame element, for layout. */
  className?: string;
  /** Layout only. Restyle through --cy-selection-frame-* tokens. */
  style?: CSSProperties;
}

const HANDLES: FrameHandle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

interface Live {
  box: FrameBox;
  rotate: number;
  /** Where the change began; `box` is null while the first box is being drawn. */
  start: { box: FrameBox | null; rotate: number };
}

/**
 * Move, resize and rotate one selected object: drag it or its handles (mouse, pen or touch, through detent), or focus
 * it and use the keys. You own the geometry: `onChange` previews, `onCommit` ends each change (one undo step), and
 * Escape cancels back to where it started. Place it in a positioned layer over your canvas or page.
 */
export function SelectionFrame({
  label,
  box,
  rotate = 0,
  scale = 1,
  draw = false,
  resizable = false,
  compactBelow,
  rotatable = false,
  keepAspect = false,
  minSize = 1,
  bounds,
  step = 1,
  largeStep = 10,
  snap,
  onChange,
  onCommit,
  "aria-describedby": describedBy,
  labels,
  className,
  style,
}: SelectionFrameProps) {
  const frame = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<Live | null>(null);
  const liveRef = useRef<Live | null>(null);
  // Pointer handlers are bound once; they read the latest props through this ref.
  const props = useRef({ box, rotate, scale, keepAspect, snap, onChange, onCommit });
  props.current = { box, rotate, scale, keepAspect, snap, onChange, onCommit };
  const limits: FrameLimits = { minSize, bounds };
  const limitsRef = useRef(limits);
  limitsRef.current = limits;

  // The last committed geometry, until new props arrive: a second key press or drag can begin before the parent
  // re-renders with the first one's result.
  const seen = useRef({ box, rotate });
  const latest = useRef({ box, rotate });
  if (seen.current.box !== box || seen.current.rotate !== rotate) {
    seen.current = { box, rotate };
    latest.current = { box, rotate };
  }

  const set = (next: Live | null) => {
    liveRef.current = next;
    setLive(next);
  };
  const change = (nextBox: FrameBox, nextRotate: number) => {
    const p = props.current;
    const start = liveRef.current?.start ?? latest.current;
    const snapped = p.snap ? p.snap(nextBox) : nextBox;
    set({ box: snapped, rotate: nextRotate, start });
    p.onChange?.(snapped, nextRotate);
  };
  const commit = () => {
    const current = liveRef.current;
    if (!current) return;
    set(null);
    latest.current = { box: current.box, rotate: current.rotate };
    props.current.onCommit(current.box, current.rotate);
  };
  const cancel = () => {
    const current = liveRef.current;
    if (!current) return;
    set(null);
    if (current.start.box) props.current.onChange?.(current.start.box, current.start.rotate);
  };

  // Drawing a new box: from where the press landed to where the pointer is, in units, kept inside `bounds`.
  const units = (point: { x: number; y: number }) => {
    const r = (surface.current as HTMLDivElement).getBoundingClientRect();
    const k = props.current.scale;
    const b = limitsRef.current.bounds;
    const x = (point.x - r.left) / k;
    const y = (point.y - r.top) / k;
    return b ? { x: clamp(x, 0, b.width), y: clamp(y, 0, b.height) } : { x, y };
  };
  useDrag(surface, {
    distance: 3,
    onStart: () => {
      if (!draw) return false;
      set(null);
    },
    onMove: ({ origin, point }) => {
      const a = units(origin);
      const b = units(point);
      const drawn = {
        x: Math.min(a.x, b.x),
        y: Math.min(a.y, b.y),
        width: Math.abs(b.x - a.x),
        height: Math.abs(b.y - a.y),
      };
      const start = liveRef.current?.start ?? latest.current;
      const snapped = props.current.snap ? props.current.snap(drawn) : drawn;
      set({ box: snapped, rotate: 0, start });
      props.current.onChange?.(snapped, 0);
    },
    onEnd: (_, cancelled) => {
      const current = liveRef.current;
      // Too small to be a box (a slip of the pointer): drop it, like a cancel.
      if (cancelled || !current || current.box.width < minSize || current.box.height < minSize) cancel();
      else commit();
    },
  });
  /** The keyboard's way to draw: a box half the area's size, in its middle. */
  const place = () => {
    const el = surface.current as HTMLDivElement;
    const area = bounds ?? { width: el.clientWidth / scale, height: el.clientHeight / scale };
    const placed = contain(
      { x: area.width / 4, y: area.height / 4, width: area.width / 2, height: area.height / 2 },
      limits,
    );
    focusFrame.current = true;
    latest.current = { box: placed, rotate: 0 };
    onCommit(placed, 0);
  };
  const focusFrame = useRef(false);
  useEffect(() => {
    if (!focusFrame.current || !frame.current) return;
    focusFrame.current = false;
    frame.current.focus({ preventScroll: true });
  });

  // Pointer gestures through detent: the frame's body moves it, each handle resizes or rotates. Escape cancels a drag.
  const begin = () => {
    const from = latest.current as { box: FrameBox; rotate: number };
    set({ ...from, start: from });
    frame.current?.focus({ preventScroll: true });
  };
  const end = (_: unknown, cancelled: boolean) => (cancelled ? cancel() : commit());
  // The body: detent's distance and touch delay, so a tap focuses and a quick swipe still scrolls. A press on a handle
  // is the handle's.
  useDrag(frame, {
    distance: 4,
    delay: 200,
    onStart: ({ path }) => {
      if (path.some((t) => t instanceof Element && t.hasAttribute("data-handle"))) return false;
      begin();
    },
    onMove: ({ delta }) => {
      const { box: b0, rotate: r0 } = (liveRef.current as Live).start as { box: FrameBox; rotate: number };
      const k = props.current.scale;
      change(moveBy(b0, delta.x / k, delta.y / k, limitsRef.current), r0);
    },
    onEnd: end,
  });
  // A handle resizes (or rotates) from the first pixel: no distance or delay, since a handle is never scrolled from.
  const onHandleMove = (name: FrameHandle | "rotate", { delta, point, event }: DragSession) => {
    const { box: b0, rotate: r0 } = (liveRef.current as Live).start as { box: FrameBox; rotate: number };
    if (name === "rotate") {
      const r = (frame.current as HTMLDivElement).getBoundingClientRect();
      const deg = angleFrom(r.left + r.width / 2, r.top + r.height / 2, point.x, point.y);
      change(b0, event.shiftKey ? Math.round(deg / 15) * 15 : deg);
      return;
    }
    const k = props.current.scale;
    const aspect = props.current.keepAspect || event.shiftKey;
    change(resizeBy(b0, name, delta.x / k, delta.y / k, r0, aspect, limitsRef.current), r0);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const current = (liveRef.current ?? latest.current) as { box: FrameBox; rotate: number };
    const by = event.shiftKey ? largeStep : step;
    if (event.key === "Escape" || event.key === "Enter") {
      if (!liveRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") cancel();
      else commit();
      return;
    }
    if (rotatable && (event.key === "[" || event.key === "]")) {
      event.preventDefault();
      change(current.box, current.rotate + (event.key === "]" ? 15 : -15));
      return;
    }
    const dir = ARROWS[event.key];
    if (!dir) return;
    // Alt+Left would otherwise go back in history.
    event.preventDefault();
    if (event.altKey) {
      if (resizable)
        change(resizeByKey(current.box, event.key, by, current.rotate, keepAspect, limits), current.rotate);
      return;
    }
    change(moveBy(current.box, dir[0] * by, dir[1] * by, limits), current.rotate);
  };
  const onKeyUp = (event: KeyboardEvent<HTMLDivElement>) => {
    if (ARROWS[event.key] || event.key === "[" || event.key === "]") commit();
  };

  const coarse = useMediaQuery("(pointer: coarse)");
  const shown = live ?? (box ? { box, rotate } : null);
  const below = compactBelow ?? (coarse ? 88 : 48);
  const compact = shown
    ? `${shown.box.width * scale < below ? "x" : ""}${shown.box.height * scale < below ? "y" : ""}`
    : "";
  const area = draw && (
    <div
      ref={surface}
      className="cy-selection-frame-surface cy-reset"
      {...(shown
        ? { "aria-hidden": true }
        : {
            role: "group",
            "aria-label": label,
            "aria-roledescription": labels?.drawArea ?? "drawing area",
            "aria-describedby": describedBy,
            tabIndex: 0,
            onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              place();
            },
          })}
    />
  );
  if (!shown) return area || null;
  return (
    <>
      {area}
      {/* biome-ignore lint/a11y/useSemanticElements: an object frame, not a group of form controls (fieldset) */}
      <div
        ref={frame}
        role="group"
        aria-label={label}
        aria-roledescription={labels?.roleDescription ?? "selection"}
        aria-describedby={describedBy}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the frame is the keyboard handle for moving the object
        tabIndex={0}
        className={className ? `cy-selection-frame ${className}` : "cy-selection-frame"}
        data-moving={live ? "" : undefined}
        data-compact={compact || undefined}
        style={
          {
            "--_x": `${shown.box.x * scale}px`,
            "--_y": `${shown.box.y * scale}px`,
            "--_w": `${shown.box.width * scale}px`,
            "--_h": `${shown.box.height * scale}px`,
            "--_r": `${shown.rotate}deg`,
            ...style,
          } as CSSProperties
        }
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
      >
        {resizable &&
          HANDLES.map((name) => (
            <Handle key={name} name={name} onStart={begin} onMove={onHandleMove} onEnd={end} />
          ))}
        {rotatable && <Handle name="rotate" onStart={begin} onMove={onHandleMove} onEnd={end} />}
      </div>
    </>
  );
}

/** One resize or rotate handle, dragged through `useDrag` like the body. */
function Handle({
  name,
  onStart,
  onMove,
  onEnd,
}: {
  name: FrameHandle | "rotate";
  onStart: () => void;
  onMove: (name: FrameHandle | "rotate", session: DragSession) => void;
  onEnd: (session: DragSession, cancelled: boolean) => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useDrag(ref, { distance: 0, delay: 0, onStart, onMove: (session) => onMove(name, session), onEnd });
  return (
    <span
      ref={ref}
      data-handle={name}
      className={
        name === "rotate"
          ? "cy-selection-frame-handle cy-selection-frame-rotate cy-reset"
          : "cy-selection-frame-handle cy-reset"
      }
      aria-hidden="true"
    />
  );
}
