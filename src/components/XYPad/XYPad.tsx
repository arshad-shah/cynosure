import {
  type CSSProperties,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useControllableState } from "../../foundations/controllable.js";
import { useDrag } from "../../foundations/drag.js";
import { Icon } from "../../foundations/Icon/Icon.js";
import { stepKey } from "../../foundations/keys.js";
import { ariaNumber, clamp, roundLike } from "../../foundations/math.js";
import { mergeRefs } from "../../foundations/refs.js";
import type { IconData } from "../../icons/types.js";

export interface XYPadTokens {
  height: string;
  background: string;
  border: string;
  radius: string;
  crosshair: string;
  pointSize: string;
  pointBackground: string;
  pointBorder: string;
  pointInk: string;
}

declare module "../../tokens/schema.js" {
  interface ComponentTokens {
    xyPad: XYPadTokens;
  }
}

/** One point on the pad, in the pad's own units. */
export interface XYPadPoint {
  x: number;
  y: number;
}

export interface XYPadLabels {
  /** A point's name, before its number: "Point 1". */
  point: string;
  /** What a screen reader calls a point instead of "slider". */
  roleDescription: string;
}

const DEFAULT_LABELS: XYPadLabels = { point: "Point", roleDescription: "2D slider" };

export interface XYPadProps {
  /** The pad's accessible name. Required: a pad of points with no name is a pad nobody can find. */
  label: string;
  /** The points (controlled). One for an offset or a position; several for a curve's handles. */
  value?: readonly XYPadPoint[] | undefined;
  /** The points to start with (uncontrolled). Default one point at the middle. */
  defaultValue?: readonly XYPadPoint[] | undefined;
  /** Every step: each frame of a drag, each arrow key. */
  onChange?: ((points: XYPadPoint[]) => void) | undefined;
  /** Once a change settles: when a drag is let go, when an arrow key is released. Not after a cancelled drag. */
  onCommit?: ((points: XYPadPoint[]) => void) | undefined;
  /** The left edge's value. Default 0. */
  xMin?: number | undefined;
  /** The right edge's value. Default 1. */
  xMax?: number | undefined;
  /** The value at the bottom (`yDirection="up"`) or the top (`"down"`). Default 0. */
  yMin?: number | undefined;
  /** The value at the top (`yDirection="up"`) or the bottom (`"down"`). Default 1. */
  yMax?: number | undefined;
  /** What an arrow key moves a point by, on both axes. Default 1% of the x range. */
  step?: number | undefined;
  /** What Shift+arrow moves a point by. Default `step × 10`. */
  bigStep?: number | undefined;
  /**
   * Which way y grows. `up` (default): a chart, a curve, larger values higher. `down`: the screen's own axis, for an
   * offset or a position on a page, where a larger y is further down.
   */
  yDirection?: "up" | "down" | undefined;
  /** Hairlines through this point (an offset's zero, a curve's unit square corner), drawn under everything. */
  crosshair?: XYPadPoint | undefined;
  /** An icon in each point (a move arrow on a lone point that drags a thing). */
  pointIcon?: IconData | undefined;
  /** A point's accessible name. Default "Point 1", "Point 2"… from `labels.point`. */
  pointLabel?: ((index: number) => string) | undefined;
  /** What a screen reader reads as a point's value. Default "x, y". */
  valueText?: ((point: XYPadPoint, index: number) => string) | undefined;
  /** No focus and no press; the points stay where they are. */
  disabled?: boolean | undefined;
  /** Built-in strings, overridable for other languages. */
  labels?: Partial<XYPadLabels> | undefined;
  /** Extra classes on the pad, for layout. */
  className?: string | undefined;
  /** Layout only. Restyle through --cy-xy-pad-* tokens. */
  style?: CSSProperties | undefined;
  /** Drawn on the pad, under the points, across its whole box (a curve as SVG, a grid, a preview). */
  children?: ReactNode | undefined;
}

const CENTRE: readonly XYPadPoint[] = [{ x: 0.5, y: 0.5 }];

/**
 * A pad of one or more points dragged in two dimensions at once: an offset (x and y of a shadow), a position, a
 * curve's control points. Each point is its own focusable slider moved by the arrow keys; a press on the pad takes the
 * nearest point there, a drag follows, Escape puts it back.
 */
export const XYPad = forwardRef<HTMLDivElement, XYPadProps>(function XYPad(
  {
    label,
    value,
    defaultValue,
    onChange,
    onCommit,
    xMin = 0,
    xMax = 1,
    yMin = 0,
    yMax = 1,
    step = (xMax - xMin) / 100,
    bigStep = step * 10,
    yDirection = "up",
    crosshair,
    pointIcon,
    pointLabel,
    valueText,
    disabled = false,
    labels,
    className,
    style,
    children,
  },
  ref,
) {
  const text = { ...DEFAULT_LABELS, ...labels };
  const [points, setPoints] = useControllableState<readonly XYPadPoint[]>(
    value,
    defaultValue ?? CENTRE,
    onChange as ((next: readonly XYPadPoint[]) => void) | undefined,
  );
  const pad = useRef<HTMLDivElement>(null);
  const handles = useRef<(HTMLDivElement | null)[]>([]);
  const merged = useMemo(() => mergeRefs(pad, ref), [ref]);

  // Fractions of the pad, 0 at the left and the top.
  const fx = (x: number) => (xMax === xMin ? 0 : (x - xMin) / (xMax - xMin));
  const fy = (y: number) => {
    const f = yMax === yMin ? 0 : (y - yMin) / (yMax - yMin);
    return yDirection === "up" ? 1 - f : f;
  };
  const tidy = (p: XYPadPoint): XYPadPoint => ({
    x: roundLike(clamp(p.x, Math.min(xMin, xMax), Math.max(xMin, xMax)), step, xMin),
    y: roundLike(clamp(p.y, Math.min(yMin, yMax), Math.max(yMin, yMax)), step, yMin),
  });
  const withPoint = (index: number, p: XYPadPoint) =>
    points.map((old, i) => (i === index ? tidy(p) : { ...old }));

  // A pointer position as a value: physical left to right, like ColorField's area, in every writing direction.
  const fromPoint = (point: { x: number; y: number }): XYPadPoint => {
    const box = (pad.current as HTMLDivElement).getBoundingClientRect();
    const rx = clamp((point.x - box.left) / box.width);
    const ry = clamp((point.y - box.top) / box.height);
    return {
      x: xMin + rx * (xMax - xMin),
      y: yMin + (yDirection === "up" ? 1 - ry : ry) * (yMax - yMin),
    };
  };

  // A press on a point drags that point from where it is (no jump under the finger); a press on the pad takes the
  // nearest point to the press. Escape or a browser cancel puts every point back.
  const drag = useRef<{ index: number; from: readonly XYPadPoint[]; grab: XYPadPoint } | null>(null);
  const last = useRef<XYPadPoint[] | null>(null);
  useDrag(pad, {
    onStart: ({ point, path }) => {
      if (disabled || points.length === 0) return false;
      const at = fromPoint(point);
      const pressed = handles.current.findIndex((h) => h !== null && path.includes(h));
      let index = pressed;
      if (index < 0) {
        const box = (pad.current as HTMLDivElement).getBoundingClientRect();
        const distance = (p: XYPadPoint) =>
          Math.hypot((fx(p.x) - fx(at.x)) * box.width, (fy(p.y) - fy(at.y)) * box.height);
        index = points.reduce(
          (best, p, i) => (distance(p) < distance(points[best] as XYPadPoint) ? i : best),
          0,
        );
      }
      const own = points[index] as XYPadPoint;
      // Where in the point the press landed, so the point keeps that offset under the pointer.
      const grab = pressed < 0 ? { x: 0, y: 0 } : { x: at.x - own.x, y: at.y - own.y };
      drag.current = { index, from: points, grab };
      handles.current[index]?.focus({ preventScroll: true });
      if (pressed < 0) {
        last.current = withPoint(index, at);
        setPoints(last.current);
      } else last.current = null;
    },
    // useDrag calls onMove and onEnd only after an onStart that set drag.current.
    onMove: ({ point }) => {
      const d = drag.current as NonNullable<typeof drag.current>;
      const at = fromPoint(point);
      last.current = withPoint(d.index, { x: at.x - d.grab.x, y: at.y - d.grab.y });
      setPoints(last.current);
    },
    onEnd: (_, cancelled) => {
      const d = drag.current as NonNullable<typeof drag.current>;
      drag.current = null;
      if (cancelled) {
        setPoints(d.from.map((p) => ({ ...p })));
        return;
      }
      if (last.current) onCommit?.(last.current);
    },
  });

  // An arrow key moves a point at once and commits when it is released (or the point is left), as Slider does.
  const pending = useRef<XYPadPoint[] | null>(null);
  const commitPending = () => {
    const p = pending.current;
    pending.current = null;
    if (p) onCommit?.(p);
  };
  const commitRef = useRef(commitPending);
  commitRef.current = commitPending;
  useEffect(() => () => commitRef.current(), []);

  const onKeyDown = (index: number) => (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const own = points[index] as XYPadPoint;
    const options = { step, big: bigStep, arrowsOnly: true } as const;
    const x = stepKey(event, {
      ...options,
      value: own.x,
      min: Math.min(xMin, xMax),
      max: Math.max(xMin, xMax),
      axis: "x",
    });
    const y = stepKey(event, {
      ...options,
      value: own.y,
      min: Math.min(yMin, yMax),
      max: Math.max(yMin, yMax),
      axis: "y",
      downAdds: yDirection === "down",
    });
    if (x === undefined && y === undefined) return;
    event.preventDefault();
    const next = withPoint(index, { x: x ?? own.x, y: y ?? own.y });
    pending.current = next;
    setPoints(next);
  };

  const name = pointLabel ?? ((i: number) => `${text.point} ${i + 1}`);
  const spoken = valueText ?? ((p: XYPadPoint) => `${p.x}, ${p.y}`);

  return (
    // biome-ignore lint/a11y/useSemanticElements: a named group of sliders drawn on one surface, not a form's fieldset (native elements live only in foundations)
    <div
      ref={merged}
      role="group"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={`cy-xy-pad${className ? ` ${className}` : ""}`}
      data-disabled={disabled ? "" : undefined}
      style={style}
    >
      {crosshair ? (
        <span
          className="cy-xy-pad-crosshair cy-reset"
          aria-hidden="true"
          style={
            { "--_x": `${fx(crosshair.x) * 100}%`, "--_y": `${fy(crosshair.y) * 100}%` } as CSSProperties
          }
        />
      ) : null}
      {children != null ? <div className="cy-xy-pad-drawing cy-reset">{children}</div> : null}
      {points.map((p, i) => (
        <div
          // Points have no identity beyond their place in the list.
          // biome-ignore lint/suspicious/noArrayIndexKey: a point is its index
          key={i}
          ref={(node) => {
            handles.current[i] = node;
          }}
          role="slider"
          tabIndex={disabled ? undefined : 0}
          aria-roledescription={text.roleDescription}
          aria-label={name(i)}
          aria-disabled={disabled || undefined}
          aria-valuemin={ariaNumber(Math.min(xMin, xMax))}
          aria-valuemax={ariaNumber(Math.max(xMin, xMax))}
          aria-valuenow={ariaNumber(p.x)}
          aria-valuetext={spoken(p, i)}
          aria-orientation="horizontal"
          className="cy-xy-pad-point cy-reset"
          data-point={i}
          style={{ "--_x": `${fx(p.x) * 100}%`, "--_y": `${fy(p.y) * 100}%` } as CSSProperties}
          onKeyDown={onKeyDown(i)}
          onKeyUp={commitPending}
          onBlur={commitPending}
        >
          {pointIcon ? <Icon icon={pointIcon} size="sm" /> : null}
        </div>
      ))}
    </div>
  );
});
